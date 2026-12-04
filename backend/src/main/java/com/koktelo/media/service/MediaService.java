package com.koktelo.media.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.media.repository.MediaStore;
import com.koktelo.media.repository.MediaStore.Stored;
import com.koktelo.media.storage.MediaStorage;
import com.koktelo.media.storage.MediaStorageException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * 이미지 업로드 · 공개 이미지 내보내기(1-Pager 015). 저장소(드라이브)에 먼저 올리고 DB 행을 만든다. DB가 실패하면
 * 올린 파일을 지운다. 드라이브 호출이 길 수 있어 트랜잭션으로 묶지 않는다. 로그에는 ID · 크기 · 형식만 남긴다.
 */
@Service
public class MediaService {

    private static final Logger log = LoggerFactory.getLogger(MediaService.class);
    static final int MAX_BYTES = 5 * 1024 * 1024;
    static final int HOURLY_LIMIT = 20;

    private final MediaStorage storage;
    private final MediaStore store;
    private final MediaCache cache;
    private final Clock clock;

    public MediaService(MediaStorage storage, MediaStore store, MediaCache cache, Clock clock) {
        this.storage = storage;
        this.store = store;
        this.cache = cache;
        this.clock = clock;
    }

    public Long upload(Long userId, byte[] bytes) {
        if (!storage.available()) {
            throw new ApiException(ErrorCode.MEDIA_STORAGE_UNAVAILABLE);
        }
        if (bytes.length > MAX_BYTES) {
            throw new ApiException(ErrorCode.MEDIA_TOO_LARGE);
        }
        ImageType type = ImageType.sniff(bytes).orElseThrow(() -> new ApiException(ErrorCode.MEDIA_INVALID));
        Instant now = clock.instant();
        if (store.countSince(userId, now.minus(Duration.ofHours(1))) >= HOURLY_LIMIT) {
            throw new ApiException(ErrorCode.UPLOAD_LIMIT);
        }
        String key = putOrFail("koktelo-" + UUID.randomUUID() + "." + type.extension(), type, bytes);
        try {
            Long mediaId = store.insert(userId, key, type.contentType(), bytes.length, now);
            log.info("media_uploaded mediaId={} bytes={} type={}", mediaId, bytes.length, type.contentType());
            return mediaId;
        } catch (RuntimeException e) {
            deleteQuietly(key);
            throw e;
        }
    }

    /** 공개 글이 쓰는 이미지만 내보낸다. 확인을 통과한 뒤에만 캐시를 쓴다. */
    public MediaContent load(Long mediaId) {
        Stored stored = store.findPublic(mediaId).orElseThrow(() -> new ApiException(ErrorCode.MEDIA_NOT_FOUND));
        byte[] cached = cache.get(mediaId);
        if (cached != null) {
            return new MediaContent(cached, stored.contentType());
        }
        try {
            byte[] bytes = storage.get(stored.storageKey());
            cache.put(mediaId, bytes);
            return new MediaContent(bytes, stored.contentType());
        } catch (MediaStorageException e) {
            log.warn("media_read_failed mediaId={} reason={}", mediaId, e.getMessage());
            throw new ApiException(e.missing() ? ErrorCode.MEDIA_NOT_FOUND : ErrorCode.MEDIA_STORAGE_UNAVAILABLE);
        }
    }

    private String putOrFail(String fileName, ImageType type, byte[] bytes) {
        try {
            return storage.put(fileName, type.contentType(), bytes);
        } catch (MediaStorageException e) {
            log.warn("media_upload_failed bytes={} reason={}", bytes.length, e.getMessage());
            throw new ApiException(ErrorCode.MEDIA_STORAGE_UNAVAILABLE);
        }
    }

    private void deleteQuietly(String key) {
        try {
            storage.delete(key);
        } catch (MediaStorageException e) {
            log.warn("media_rollback_delete_failed reason={}", e.getMessage());
        }
    }

    public record MediaContent(byte[] bytes, String contentType) {
    }
}
