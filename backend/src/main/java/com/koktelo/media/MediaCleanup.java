package com.koktelo.media;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 미첨부 사진 정리(1-Pager 027). 24시간 지난 미첨부 사진을 선점한 뒤
 * GridFS 원본을 지우고 마지막에 PostgreSQL 행을 지운다. 실패한 선점은 1시간 뒤 다시 처리한다.
 */
@Component
public class MediaCleanup {

    static final Duration GRACE = Duration.ofHours(24);
    static final Duration STALE_CLAIM = Duration.ofHours(1);
    static final int BATCH = 50;
    private static final Logger log = LoggerFactory.getLogger(MediaCleanup.class);

    private final MediaStore store;
    private final PhotoStorage storage;
    private final Clock clock;
    private final boolean enabled;

    public MediaCleanup(MediaStore store, PhotoStorage storage, Clock clock,
            @Value("${koktelo.media.cleanup-enabled:true}") boolean enabled) {
        this.store = store;
        this.storage = storage;
        this.clock = clock;
        this.enabled = enabled;
    }

    @Scheduled(fixedDelayString = "${koktelo.media.cleanup-interval-ms:3600000}", initialDelayString = "120000")
    public void scheduledSweep() {
        sweep();
    }

    /** 한 묶음을 정리하고 삭제 완료 건수를 반환한다. */
    public int sweep() {
        return sweepRounds(1);
    }

    /** 최대 rounds 묶음을 정리한다. 선점은 원본 삭제 전에 커밋되도록 별도 트랜잭션으로 감싸지 않는다. */
    public int sweepRounds(int rounds) {
        if (!enabled) {
            return 0;
        }
        int removed = 0;
        for (int round = 0; round < rounds; round++) {
            Instant now = clock.instant();
            List<MediaStore.Claimed> claimed =
                    store.claimForCleanup(now.minus(GRACE), now.minus(STALE_CLAIM), now, BATCH);
            for (MediaStore.Claimed item : claimed) {
                if (deleteOne(item)) {
                    removed++;
                }
            }
            if (claimed.size() < BATCH) {
                break;
            }
        }
        if (removed > 0) {
            log.info("event=media.cleanup removed={}", removed);
        }
        return removed;
    }

    private boolean deleteOne(MediaStore.Claimed claimed) {
        try {
            storage.delete(claimed.storageKey());
            return store.deleteClaimed(claimed.id());
        } catch (RuntimeException exception) {
            log.warn("event=media.cleanup_failed mediaId={} type={}", claimed.id(), exception.getClass().getName());
            return false;
        }
    }
}
