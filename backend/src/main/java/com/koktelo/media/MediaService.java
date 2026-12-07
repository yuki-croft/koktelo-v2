package com.koktelo.media;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import java.io.IOException;
import java.time.Clock;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * 사진 업로드 · 조회(1-Pager 020). 바이트는 GridFS(PhotoStorage), 정보 · 소유자는 PostgreSQL(MediaStore).
 * 저장 순서: GridFS → PostgreSQL. PostgreSQL에 쓰지 못하면 GridFS 파일을 지워(보상) 고아 파일을 남기지 않는다.
 */
@Service
public class MediaService {

    /** V5 ck_media_size와 같은 5MB */
    public static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final Logger log = LoggerFactory.getLogger(MediaService.class);

    private final PhotoStorage storage;
    private final MediaStore store;
    private final Clock clock;

    public MediaService(PhotoStorage storage, MediaStore store, Clock clock) {
        this.storage = storage;
        this.store = store;
        this.clock = clock;
    }

    public Long upload(Long uploaderId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(ErrorCode.MEDIA_INVALID);
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ApiException(ErrorCode.MEDIA_TOO_LARGE);
        }
        byte[] bytes = read(file);
        ImageType type = ImageType.detect(bytes).orElseThrow(() -> new ApiException(ErrorCode.MEDIA_TYPE_UNSUPPORTED));
        String key = storage.store(bytes, type.mimeType(), uploaderId);
        try {
            Long id = store.insert(uploaderId, key, type.mimeType(), bytes.length);
            log.info("event=media.uploaded mediaId={} type={} sizeBytes={}", id, type.mimeType(), bytes.length);
            return id;
        } catch (RuntimeException exception) {
            storage.delete(key);
            throw exception;
        }
    }

    /** 공개할 수 있는 사진만 연다. 없거나 숨김 글의 사진이면 404. */
    public Opened open(Long mediaId) {
        return open(store.findVisible(mediaId));
    }

    public Opened openForAdmin(Long mediaId) {
        return open(store.findForAdmin(mediaId));
    }

    public void attachToPost(Long mediaId, Long uploaderId) {
        if (!store.attach(mediaId, uploaderId, clock.instant())) {
            throw new ApiException(ErrorCode.MEDIA_INVALID);
        }
    }

    public void detachFromPost(Long mediaId) {
        store.detach(mediaId, clock.instant());
    }

    private Opened open(Optional<MediaStore.Visible> metadata) {
        MediaStore.Visible visible = metadata.orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        Optional<PhotoStorage.StoredPhoto> photo = storage.open(visible.storageKey());
        return photo.map(found -> new Opened(found, visible.contentType()))
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private static byte[] read(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException exception) {
            throw new ApiException(ErrorCode.MEDIA_INVALID);
        }
    }

    /** 열린 사진과 형식. */
    public record Opened(PhotoStorage.StoredPhoto photo, String contentType) {
    }
}
