package com.koktelo.helpdesk.ai;

import com.koktelo.helpdesk.repository.TicketAiStore;
import com.koktelo.helpdesk.repository.TicketAiStore.Claim;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * 자동 답변 작업자(1-Pager 009 A2 · B1). 문의 저장이 커밋되면 전용 스레드에서 처리하고,
 * 주기 점검이 중단 · 실패한 문의를 다시 집는다. EXAONE 호출은 트랜잭션 밖에서 한다.
 * 로그에는 문의 ID · 시도 번호 · 소요 시간만 남긴다(본문 · 답변 · 키 제외).
 */
@Component
public class TicketReplyWorker {

    private static final Logger log = LoggerFactory.getLogger(TicketReplyWorker.class);
    static final int SWEEP_BATCH = 5;

    private final TicketAiStore store;
    private final TicketReplyWriter writer;
    private final ExaoneClient client;
    private final AiProperties properties;
    private final Clock clock;

    public TicketReplyWorker(TicketAiStore store, TicketReplyWriter writer, ExaoneClient client,
            AiProperties properties, Clock clock) {
        this.store = store;
        this.writer = writer;
        this.client = client;
        this.properties = properties;
        this.clock = clock;
    }

    @Async("aiReplyExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onTicketCreated(TicketCreatedEvent event) {
        if (properties.workerEnabled()) {
            process(event.ticketId());
        }
    }

    @Scheduled(fixedDelayString = "${koktelo.ai.sweep-interval-ms:60000}", initialDelayString = "30000")
    public void sweep() {
        if (!properties.workerEnabled()) {
            return;
        }
        Instant now = clock.instant();
        int exhausted = store.failExhausted(now, properties.lease(), properties.maxAttempts());
        if (exhausted > 0) {
            log.warn("ai_reply_exhausted count={}", exhausted);
        }
        store.retryable(now, properties.lease(), properties.maxAttempts(), SWEEP_BATCH).forEach(this::process);
    }

    /** 선점한 경우에만 호출한다. 다른 곳이 처리 중이거나 끝난 문의는 그냥 넘어간다. */
    void process(Long ticketId) {
        Optional<Claim> claimed = store.claim(ticketId, clock.instant(), properties.lease(), properties.maxAttempts());
        if (claimed.isEmpty()) {
            return;
        }
        Claim claim = claimed.get();
        long started = System.nanoTime();
        try {
            String reply = client.reply(claim.title(), claim.body());
            writer.complete(claim, reply, clock.instant());
            log.info("ai_reply_complete ticketId={} attempt={} elapsedMs={}", ticketId, claim.attempt(),
                    elapsedMs(started));
        } catch (AiReplyException e) {
            handleFailure(claim, e.retryable(), e.getMessage(), started);
        } catch (RuntimeException e) {
            handleFailure(claim, true, e.getClass().getSimpleName(), started);
        }
    }

    private void handleFailure(Claim claim, boolean retryable, String reason, long started) {
        boolean last = !retryable || claim.attempt() >= properties.maxAttempts();
        if (last) {
            writer.fail(claim.ticketId(), clock.instant());
        }
        log.warn("ai_reply_failed ticketId={} attempt={} final={} reason={} elapsedMs={}", claim.ticketId(),
                claim.attempt(), last, reason, elapsedMs(started));
    }

    private static long elapsedMs(long started) {
        return (System.nanoTime() - started) / 1_000_000;
    }
}
