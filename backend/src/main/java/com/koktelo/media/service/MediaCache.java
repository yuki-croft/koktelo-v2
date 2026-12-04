package com.koktelo.media.service;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * 내려받은 이미지의 서버 메모리 캐시(1-Pager 015 B1). 전체 크기 상한(기본 32MB)을 넘으면 오래 안 쓴 것부터 버린다.
 * 공개 여부 확인을 통과한 요청에서만 읽으므로 숨긴 글의 이미지가 캐시로 새지 않는다.
 */
@Component
public class MediaCache {

    static final long MAX_BYTES = 32L * 1024 * 1024;

    private final long maxBytes;
    private final LinkedHashMap<Long, byte[]> entries = new LinkedHashMap<>(16, 0.75f, true);
    private long totalBytes;

    public MediaCache() {
        this(MAX_BYTES);
    }

    MediaCache(long maxBytes) {
        this.maxBytes = maxBytes;
    }

    public synchronized byte[] get(Long mediaId) {
        return entries.get(mediaId);
    }

    public synchronized void put(Long mediaId, byte[] bytes) {
        if (bytes.length > maxBytes) {
            return;
        }
        byte[] previous = entries.put(mediaId, bytes);
        totalBytes += bytes.length - (previous == null ? 0 : previous.length);
        var oldest = entries.entrySet().iterator();
        while (totalBytes > maxBytes && oldest.hasNext()) {
            Map.Entry<Long, byte[]> entry = oldest.next();
            totalBytes -= entry.getValue().length;
            oldest.remove();
        }
    }

    public synchronized void evict(Long mediaId) {
        byte[] removed = entries.remove(mediaId);
        if (removed != null) {
            totalBytes -= removed.length;
        }
    }
}
