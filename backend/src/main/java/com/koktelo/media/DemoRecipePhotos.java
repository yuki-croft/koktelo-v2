package com.koktelo.media;

import com.koktelo.media.DemoPhotoStore.Candidate;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * 시연 레시피 사진 채우기(1-Pager 024). KOKTELO_DEMO_PHOTOS=true일 때만, 서버가 뜬 뒤 별도 스레드에서 한 번:
 * 사진 없는 레시피 글마다 가장 비슷한 공식 칵테일 사진을 내려받아 실제 업로드와 같은 경로(형식 판별 → GridFS → media)로
 * 저장하고 글 · 도감 행에 붙인다. 이미 사진이 있는 글은 건드리지 않으므로 다시 켜도 중복되지 않는다.
 */
@Component
public class DemoRecipePhotos {

    private static final Logger log = LoggerFactory.getLogger(DemoRecipePhotos.class);

    private final DemoPhotoStore store;
    private final ImageDownloader downloader;
    private final PhotoStorage storage;
    private final MediaStore media;
    private final boolean enabled;

    public DemoRecipePhotos(DemoPhotoStore store, ImageDownloader downloader, PhotoStorage storage, MediaStore media,
            @Value("${koktelo.demo.photos:false}") boolean enabled) {
        this.store = store;
        this.downloader = downloader;
        this.storage = storage;
        this.media = media;
        this.enabled = enabled;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        if (enabled) {
            Thread.ofVirtual().name("demo-recipe-photos").start(this::fill);
        }
    }

    /** 채운 글 수를 돌려준다. */
    public int fill() {
        int filled = 0;
        for (Candidate candidate : store.candidates()) {
            try {
                if (fillOne(candidate)) {
                    filled++;
                }
            } catch (RuntimeException exception) {
                log.warn("event=demo_photos.failed postId={} type={}", candidate.postId(),
                        exception.getClass().getSimpleName());
            }
        }
        log.info("event=demo_photos.done filled={}", filled);
        return filled;
    }

    boolean fillOne(Candidate candidate) {
        Optional<byte[]> bytes = downloader.download(candidate.imageUrl());
        Optional<ImageType> type = bytes.flatMap(ImageType::detect);
        if (type.isEmpty()) {
            log.warn("event=demo_photos.skipped postId={} reason=download", candidate.postId());
            return false;
        }
        byte[] content = bytes.get();
        String key = storage.store(content, type.get().mimeType(), candidate.authorId());
        Long mediaId = media.insert(candidate.authorId(), key, type.get().mimeType(), content.length);
        if (store.attach(candidate.postId(), mediaId)) {
            return true;
        }
        store.deleteMedia(mediaId);
        storage.delete(key);
        return false;
    }
}
