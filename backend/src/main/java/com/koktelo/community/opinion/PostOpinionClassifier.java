package com.koktelo.community.opinion;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.community.opinion.PostOpinionStore.PendingPost;
import com.koktelo.community.opinion.PostOpinionStore.TopicRef;
import com.koktelo.helpdesk.ai.AiProperties;
import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.ExaoneClient;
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
 * 게시판 여론 분류(1-Pager 023). 주기마다 미분류 글을 최대 20개 선점해 EXAONE에 한 번 보내고 화제 · 분위기를 저장한다.
 * 선점 때 시도 횟수를 먼저 올리므로 실패해도 같은 글은 최대 3번만 보낸다. 로그에 글 내용 · 화제 제목은 남기지 않는다.
 */
@Component
public class PostOpinionClassifier {

    private static final Logger log = LoggerFactory.getLogger(PostOpinionClassifier.class);
    static final int BATCH = 20;
    static final int MAX_ATTEMPTS = 3;
    static final int PROMPT_TOPICS = 50;
    static final Duration LEASE = Duration.ofMinutes(10);

    private final PostOpinionStore store;
    private final PostOpinionWriter writer;
    private final ExaoneClient client;
    private final AiProperties properties;
    private final ObjectMapper json;

    public PostOpinionClassifier(PostOpinionStore store, PostOpinionWriter writer, ExaoneClient client,
            AiProperties properties, ObjectMapper json) {
        this.store = store;
        this.writer = writer;
        this.client = client;
        this.properties = properties;
        this.json = json;
    }

    @Scheduled(fixedDelayString = "${koktelo.ai.classify-interval-ms:600000}", initialDelayString = "90000")
    public void scheduled() {
        if (properties.workerEnabled() && properties.configured()) {
            classifyBatch(Clock.systemUTC());
        }
    }

    /** 최대 batches 묶음을 돈다(Vercel Cron 호출용). 분류한 글 수를 돌려준다. */
    public int classifyBatches(int batches, Clock clock) {
        if (!properties.configured()) {
            return 0;
        }
        int total = 0;
        for (int i = 0; i < batches; i++) {
            int done = classifyBatch(clock);
            if (done == 0) {
                break;
            }
            total += done;
        }
        return total;
    }

    /** 한 묶음: 선점한 글 수를 돌려준다(실패해도 선점 수). 선점할 글이 없으면 0. */
    int classifyBatch(Clock clock) {
        List<PendingPost> posts = store.claim(clock.instant(), LEASE, MAX_ATTEMPTS, BATCH);
        if (posts.isEmpty()) {
            return 0;
        }
        long started = System.nanoTime();
        try {
            List<TopicRef> topics = store.topicsForPrompt(PROMPT_TOPICS);
            String content = client.chat(PostOpinionPrompt.messages(topics, posts, json));
            Set<Long> sent = posts.stream().map(PendingPost::id).collect(Collectors.toSet());
            Set<Long> known = topics.stream().map(TopicRef::id).collect(Collectors.toSet());
            PostOpinionResult result = PostOpinionResult.parse(content, sent, known, json);
            int newTopics = writer.apply(result, clock.instant());
            log.info("event=board_opinion.classified batch={} assigned={} newTopics={} elapsedMs={}", posts.size(),
                    result.assignments().size(), newTopics, (System.nanoTime() - started) / 1_000_000);
        } catch (RuntimeException e) {
            log.warn("event=board_opinion.failed batch={} reason={} elapsedMs={}", posts.size(),
                    e instanceof AiReplyException ? e.getMessage() : e.getClass().getSimpleName(),
                    (System.nanoTime() - started) / 1_000_000);
        }
        return posts.size();
    }
}
