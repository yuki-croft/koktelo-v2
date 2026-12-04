package com.koktelo.helpdesk.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.helpdesk.repository.OpinionStore;
import com.koktelo.helpdesk.repository.OpinionStore.GroupRef;
import com.koktelo.helpdesk.repository.OpinionStore.PendingTicket;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 민원 통계 의견 그룹화(1-Pager 013 A1). 주기마다 미분류 문의를 최대 20건 선점해 EXAONE에 한 번 보내고 결과를 저장한다.
 * 선점 때 시도 횟수를 먼저 올리므로 실패해도 같은 문의는 최대 3번만 보낸다. 로그에 문의 내용 · 그룹 제목은 남기지 않는다.
 */
@Component
public class TicketClassifier {

    private static final Logger log = LoggerFactory.getLogger(TicketClassifier.class);
    static final int BATCH = 20;
    static final int MAX_ATTEMPTS = 3;
    static final int PROMPT_GROUPS = 50;
    static final Duration LEASE = Duration.ofMinutes(10);

    private final OpinionStore store;
    private final OpinionWriter writer;
    private final ExaoneClient client;
    private final AiProperties properties;
    private final ObjectMapper json;
    private final Clock clock;

    public TicketClassifier(OpinionStore store, OpinionWriter writer, ExaoneClient client, AiProperties properties,
            ObjectMapper json, Clock clock) {
        this.store = store;
        this.writer = writer;
        this.client = client;
        this.properties = properties;
        this.json = json;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${koktelo.ai.classify-interval-ms:600000}", initialDelayString = "60000")
    public void classify() {
        if (!properties.workerEnabled() || !properties.configured()) {
            return;
        }
        List<PendingTicket> tickets = store.claim(clock.instant(), LEASE, MAX_ATTEMPTS, BATCH);
        if (tickets.isEmpty()) {
            return;
        }
        long started = System.nanoTime();
        try {
            List<GroupRef> groups = store.groupsForPrompt(PROMPT_GROUPS);
            String content = client.chat(OpinionPrompt.messages(groups, tickets, json));
            Set<Long> sent = tickets.stream().map(PendingTicket::id).collect(Collectors.toSet());
            Set<Long> known = groups.stream().map(GroupRef::id).collect(Collectors.toSet());
            OpinionResult result = OpinionResult.parse(content, sent, known, json);
            int newGroups = writer.apply(result, clock.instant());
            log.info("opinion_classify_complete batch={} assigned={} newGroups={} elapsedMs={}", tickets.size(),
                    result.assignments().size(), newGroups, (System.nanoTime() - started) / 1_000_000);
        } catch (RuntimeException e) {
            log.warn("opinion_classify_failed batch={} reason={} elapsedMs={}", tickets.size(),
                    e instanceof AiReplyException ? e.getMessage() : e.getClass().getSimpleName(),
                    (System.nanoTime() - started) / 1_000_000);
        }
    }
}
