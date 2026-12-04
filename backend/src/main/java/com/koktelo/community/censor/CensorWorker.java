package com.koktelo.community.censor;

import com.koktelo.helpdesk.ai.AiProperties;
import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.ExaoneClient;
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
 * 유저 레시피 욕설 검열(1-Pager 018). 레시피 글이 커밋되면 전용 스레드에서 EXAONE에 욕설 목록을 묻고 *로 가린다.
 * 주기 점검이 중단 · 실패한 글을 다시 집는다(최대 3번). 로그에는 글 ID · 시도 번호 · 가린 개수 · 소요 시간만 남긴다(글 내용은 남기지 않음).
 */
@Component
public class CensorWorker {

    private static final Logger log = LoggerFactory.getLogger(CensorWorker.class);
    static final int SWEEP_BATCH = 5;

    private final CensorStore store;
    private final ExaoneClient client;
    private final AiProperties properties;
    private final Clock clock;

    public CensorWorker(CensorStore store, ExaoneClient client, AiProperties properties, Clock clock) {
        this.store = store;
        this.client = client;
        this.properties = properties;
        this.clock = clock;
    }

    @Async("aiReplyExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onRequested(CensorRequested event) {
        if (properties.workerEnabled()) {
            process(event.postId());
        }
    }

    @Scheduled(fixedDelayString = "${koktelo.ai.sweep-interval-ms:60000}", initialDelayString = "50000")
    public void sweep() {
        if (!properties.workerEnabled()) {
            return;
        }
        Instant now = clock.instant();
        int exhausted = store.failExhausted(now, properties.lease(), properties.maxAttempts());
        if (exhausted > 0) {
            log.warn("censor_exhausted count={}", exhausted);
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
            Optional<CensorStore.Texts> texts = store.texts(postId);
            if (texts.isEmpty()) {
                store.fail(postId, attempt, clock.instant());
                return;
            }
            ProfanityMasker masker = new ProfanityMasker(CensorPrompt.parse(client.chat(CensorPrompt.messages(texts.get())))
                    .orElseThrow(() -> new AiReplyException("censor_unparsable", true)));
            CensorStore.Texts masked = texts.get().masked(masker);
            boolean found = masked.differsFrom(texts.get());
            boolean saved = found
                    ? store.applyMasked(postId, attempt, masked, clock.instant())
                    : store.markClean(postId, attempt, clock.instant());
            log.info("censor_complete postId={} attempt={} masked={} saved={} elapsedMs={}", postId, attempt, found,
                    saved, elapsedMs(started));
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
        log.warn("censor_failed postId={} attempt={} final={} reason={} elapsedMs={}", postId, attempt, last, reason,
                elapsedMs(started));
    }

    private static long elapsedMs(long started) {
        return (System.nanoTime() - started) / 1_000_000;
    }
}
