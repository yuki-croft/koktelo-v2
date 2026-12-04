package com.koktelo.media.service;

import com.koktelo.media.repository.MediaStore;
import com.koktelo.media.repository.MediaStore.Stored;
import com.koktelo.media.storage.MediaStorage;
import com.koktelo.media.storage.MediaStorageException;
import java.time.Clock;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 미연결 업로드 정리(계약 upload_followup, 1-Pager 015 §1). 6시간마다, 24시간 넘게 어느 글(삭제 글 제외)에도
 * 연결되지 않은 이미지를 저장소 → DB 순서로 지운다. 저장소 삭제가 실패하면 DB 행을 남겨 다음에 다시 시도한다.
 */
@Component
public class MediaCleanup {

    private static final Logger log = LoggerFactory.getLogger(MediaCleanup.class);
    static final Duration GRACE = Duration.ofHours(24);
    static final int BATCH = 50;

    private final MediaStore store;
    private final MediaStorage storage;
    private final MediaCache cache;
    private final Clock clock;
    private final boolean enabled;

    public MediaCleanup(MediaStore store, MediaStorage storage, MediaCache cache, Clock clock,
            @Value("${koktelo.media.cleanup-enabled:true}") boolean enabled) {
        this.store = store;
        this.storage = storage;
        this.cache = cache;
        this.clock = clock;
        this.enabled = enabled;
    }

    @Scheduled(fixedDelayString = "${koktelo.media.cleanup-interval-ms:21600000}", initialDelayString = "300000")
    public void run() {
        if (!enabled || !storage.available()) {
            return;
        }
        int removed = 0;
        for (Stored orphan : store.orphans(clock.instant().minus(GRACE), BATCH)) {
            try {
                storage.delete(orphan.storageKey());
                store.delete(orphan.id());
                cache.evict(orphan.id());
                removed++;
            } catch (MediaStorageException e) {
                log.warn("media_cleanup_failed mediaId={} reason={}", orphan.id(), e.getMessage());
            }
        }
        if (removed > 0) {
            log.info("media_cleanup_complete removed={}", removed);
        }
    }
}
