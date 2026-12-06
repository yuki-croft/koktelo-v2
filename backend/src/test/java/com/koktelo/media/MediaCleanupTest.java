package com.koktelo.media;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

/** 고아 사진 정리: 다시 확인해 지운 행만 GridFS에서도 지우고, 한 장이 실패해도 나머지를 계속한다. */
class MediaCleanupTest {

    private static final Instant NOW = Instant.parse("2026-12-05T03:00:00Z");
    private final MediaStore store = mock(MediaStore.class);
    private final PhotoStorage storage = mock(PhotoStorage.class);
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

    @Test
    void deletesOnlyRowsStillOrphaned() {
        when(store.orphans(NOW.minus(MediaCleanup.GRACE), MediaCleanup.BATCH)).thenReturn(List.of(
                new MediaStore.Orphan(1L, "k1"), new MediaStore.Orphan(2L, "k2"), new MediaStore.Orphan(3L, "k3")));
        when(store.deleteIfOrphan(1L)).thenReturn(true);
        when(store.deleteIfOrphan(2L)).thenReturn(false);
        when(store.deleteIfOrphan(3L)).thenReturn(true);
        doThrow(new IllegalStateException("mongo")).when(storage).delete("k1");

        new MediaCleanup(store, storage, clock, true).sweep();

        verify(storage).delete("k1");
        verify(storage, never()).delete("k2");
        verify(storage).delete("k3");
    }

    @Test
    void doesNothingWhenDisabled() {
        new MediaCleanup(store, storage, clock, false).sweep();

        verify(store, never()).orphans(any(), anyInt());
        verifyNoInteractions(storage);
    }
}
