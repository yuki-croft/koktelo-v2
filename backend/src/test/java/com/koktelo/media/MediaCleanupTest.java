package com.koktelo.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.stream.LongStream;
import org.junit.jupiter.api.Test;

/** 사진 정리의 선점·삭제 순서와 반복 조건. */
class MediaCleanupTest {

    private static final Instant NOW = Instant.parse("2026-12-05T03:00:00Z");
    private final MediaStore store = mock(MediaStore.class);
    private final PhotoStorage storage = mock(PhotoStorage.class);
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);

    @Test
    void leavesClaimedRowForRetryWhenOriginalDeletionFails() {
        when(store.claimForCleanup(NOW.minus(MediaCleanup.GRACE), NOW.minus(MediaCleanup.STALE_CLAIM),
                NOW, MediaCleanup.BATCH)).thenReturn(List.of(new MediaStore.Claimed(1L, "k1"),
                        new MediaStore.Claimed(2L, "k2"), new MediaStore.Claimed(3L, "k3")));
        when(store.deleteClaimed(3L)).thenReturn(true);
        doThrow(new IllegalStateException("mongo")).when(storage).delete("k1");

        assertThat(new MediaCleanup(store, storage, clock, true).sweep()).isEqualTo(1);

        verify(storage).delete("k1");
        verify(store, never()).deleteClaimed(1L);
        verify(storage).delete("k2");
        verify(store).deleteClaimed(2L);
        verify(storage).delete("k3");
    }

    @Test
    void sweepRoundsStopsWhenClaimIsShort() {
        var firstBatch = LongStream.rangeClosed(1, 50)
                .mapToObj(id -> new MediaStore.Claimed(id, "photo-" + id)).toList();
        var secondBatch = List.of(new MediaStore.Claimed(51L, "photo-51"),
                new MediaStore.Claimed(52L, "photo-52"), new MediaStore.Claimed(53L, "photo-53"));
        when(store.claimForCleanup(any(), any(), any(), anyInt())).thenReturn(firstBatch, secondBatch);
        when(store.deleteClaimed(any())).thenReturn(true);
        doThrow(new IllegalStateException("mongo")).when(storage).delete("photo-1");

        assertThat(new MediaCleanup(store, storage, clock, true).sweepRounds(4)).isEqualTo(52);

        verify(store, times(2)).claimForCleanup(NOW.minus(MediaCleanup.GRACE),
                NOW.minus(MediaCleanup.STALE_CLAIM), NOW, MediaCleanup.BATCH);
        verify(store, never()).deleteClaimed(1L);
    }

    @Test
    void doesNothingWhenDisabled() {
        new MediaCleanup(store, storage, clock, false).sweep();

        verify(store, never()).claimForCleanup(any(), any(), any(), anyInt());
        verifyNoInteractions(storage);
    }
}
