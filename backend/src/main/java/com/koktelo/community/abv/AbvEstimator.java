package com.koktelo.community.abv;

import com.koktelo.helpdesk.ai.AiProperties;
import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.ExaoneClient;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * 유저 레시피 도수 자동 계산(1-Pager 017). 도수를 비워 둔 레시피가 커밋되면 전용 스레드에서 EXAONE에 묻고,
 * 주기 점검이 중단 · 실패한 레시피를 다시 집는다(최대 3번). 로그에는 글 ID · 시도 번호 · 소요 시간만 남긴다.
 */
@Component
public class AbvEstimator {

    private static final Logger log = LoggerFactory.getLogger(AbvEstimator.class);
    static final int SWEEP_BATCH = 5;

    private final AbvStore store;
    private final ExaoneClient client;
    private final AiProperties properties;
    private final Clock clock;

    public AbvEstimator(AbvStore store, ExaoneClient client, AiProperties properties, Clock clock) {
        this.store = store;
        this.client = client;
        this.properties = properties;
        this.clock = clock;
    }

    @Async("aiReplyExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onRequested(AbvEstimateRequested event) {
        if (properties.workerEnabled()) {
            process(event.postId());
        }
    }

    @Scheduled(fixedDelayString = "${koktelo.ai.sweep-interval-ms:60000}", initialDelayString = "45000")
    public void sweep() {
        if (!properties.workerEnabled()) {
            return;
        }
        Instant now = clock.instant();
        int exhausted = store.failExhausted(now, properties.lease(), properties.maxAttempts());
        if (exhausted > 0) {
            log.warn("abv_estimate_exhausted count={}", exhausted);
        }
        store.retryable(now, properties.lease(), properties.maxAttempts(), SWEEP_BATCH).forEach(this::process);
    }

    void process(Long postId) {
        Optional<Integer> claimed = store.claim(postId, clock.instant(), properties.lease(), properties.maxAttempts());
        if (claimed.isEmpty()) {
            return;
        }
        int attempt = claimed.get();
        long started = System.nanoTime();
        try {
            List<AbvStore.Line> lines = store.lines(postId);
            if (lines.isEmpty()) {
                store.fail(postId, attempt, clock.instant());
                return;
            }
            BigDecimal answer = AbvPrompt.parse(client.chat(AbvPrompt.messages(lines)))
                    .orElseThrow(() -> new AiReplyException("abv_unparsable", true));
            BigDecimal abv = AbvGuard.accept(answer, lines);
            boolean saved = store.complete(postId, attempt, abv, clock.instant());
            log.info("abv_estimate_complete postId={} attempt={} saved={} outlier={} elapsedMs={}", postId, attempt,
                    saved, abv.compareTo(answer) != 0, elapsedMs(started));
        } catch (AiReplyException e) {
            handleFailure(postId, attempt, e.retryable(), e.getMessage(), started);
        } catch (RuntimeException e) {
            handleFailure(postId, attempt, true, e.getClass().getSimpleName(), started);
        }
    }

    private void handleFailure(Long postId, int attempt, boolean retryable, String reason, long started) {
        boolean last = !retryable || attempt >= properties.maxAttempts();
        if (last) {
            store.fail(postId, attempt, clock.instant());
        }
        log.warn("abv_estimate_failed postId={} attempt={} final={} reason={} elapsedMs={}", postId, attempt, last,
                reason, elapsedMs(started));
    }

    private static long elapsedMs(long started) {
        return (System.nanoTime() - started) / 1_000_000;
    }
}
