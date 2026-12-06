package com.koktelo.media;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 고아 사진 정리(1-Pager 020): 올린 지 24시간이 지났는데 어느 글에도 붙지 않은 사진
 * (올리다 만 글, 바꾸거나 뺀 사진)을 GridFS와 PostgreSQL에서 함께 지운다. 매시간 50장씩.
 * PostgreSQL 행을 먼저 지우고(그사이 글에 붙었으면 건너뜀) GridFS 파일을 지운다.
 */
@Component
public class MediaCleanup {

    static final Duration GRACE = Duration.ofHours(24);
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
    public void sweep() {
        if (!enabled) {
            return;
        }
        Instant before = clock.instant().minus(GRACE);
        int removed = 0;
        for (MediaStore.Orphan orphan : store.orphans(before, BATCH)) {
            try {
                if (store.deleteIfOrphan(orphan.id())) {
                    storage.delete(orphan.storageKey());
                    removed++;
                }
            } catch (RuntimeException exception) {
                log.warn("event=media.cleanup_failed mediaId={} type={}", orphan.id(), exception.getClass().getName());
            }
        }
        if (removed > 0) {
            log.info("event=media.cleanup removed={}", removed);
        }
    }
}
