package com.koktelo.media.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** 크기 상한을 넘으면 오래 안 쓴 것부터 버린다. 상한보다 큰 파일은 담지 않는다. */
class MediaCacheTest {

    @Test
    void evictsLeastRecentlyUsedOverLimit() {
        MediaCache cache = new MediaCache(10);
        cache.put(1L, new byte[4]);
        cache.put(2L, new byte[4]);
        cache.get(1L);
        cache.put(3L, new byte[4]);

        assertThat(cache.get(1L)).isNotNull();
        assertThat(cache.get(2L)).isNull();
        assertThat(cache.get(3L)).isNotNull();
    }

    @Test
    void skipsTooLargeAndEvictsOnRequest() {
        MediaCache cache = new MediaCache(10);
        cache.put(1L, new byte[11]);
        cache.put(2L, new byte[3]);
        cache.evict(2L);

        assertThat(cache.get(1L)).isNull();
        assertThat(cache.get(2L)).isNull();
    }
}
