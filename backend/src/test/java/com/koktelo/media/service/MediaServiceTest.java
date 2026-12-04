package com.koktelo.media.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.media.repository.MediaStore;
import com.koktelo.media.repository.MediaStore.Stored;
import com.koktelo.media.storage.MediaStorage;
import com.koktelo.media.storage.MediaStorageException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** 업로드 순서 · 실패 되돌리기 · 한도 · 형식, 공개 이미지만 내보내기와 캐시(1-Pager 015). */
@ExtendWith(MockitoExtension.class)
class MediaServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2};

    @Mock
    private MediaStorage storage;

    @Mock
    private MediaStore store;

    private MediaService service;

    @BeforeEach
    void setUp() {
        service = new MediaService(storage, store, new MediaCache(1024), Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void uploadsToStorageThenRecordsRow() {
        given(storage.available()).willReturn(true);
        given(storage.put(startsWith("koktelo-"), eq("image/png"), eq(PNG))).willReturn("drive-1");
        given(store.insert(7L, "drive-1", "image/png", PNG.length, NOW)).willReturn(41L);

        assertThat(service.upload(7L, PNG)).isEqualTo(41L);
    }

    @Test
    void failedRowDeletesUploadedFile() {
        given(storage.available()).willReturn(true);
        given(storage.put(anyString(), anyString(), any())).willReturn("drive-1");
        given(store.insert(anyLong(), anyString(), anyString(), anyInt(), any())).willThrow(new IllegalStateException());

        assertThatThrownBy(() -> service.upload(7L, PNG)).isInstanceOf(IllegalStateException.class);
        verify(storage).delete("drive-1");
    }

    @Test
    void rejectsUnconfiguredWrongTypeTooLargeAndOverLimit() {
        given(storage.available()).willReturn(false, true, true, true);
        given(store.countSince(7L, NOW.minusSeconds(3600))).willReturn(MediaService.HOURLY_LIMIT);

        assertError(() -> service.upload(7L, PNG), ErrorCode.MEDIA_STORAGE_UNAVAILABLE);
        assertError(() -> service.upload(7L, "GIF89a".getBytes()), ErrorCode.MEDIA_INVALID);
        assertError(() -> service.upload(7L, new byte[MediaService.MAX_BYTES + 1]), ErrorCode.MEDIA_TOO_LARGE);
        assertError(() -> service.upload(7L, PNG), ErrorCode.UPLOAD_LIMIT);
        verify(storage, never()).put(anyString(), anyString(), any());
    }

    @Test
    void privateImageIs404AndPublicImageIsCached() {
        given(store.findPublic(5L)).willReturn(Optional.empty());
        given(store.findPublic(6L)).willReturn(Optional.of(new Stored(6L, "drive-6", "image/png")));
        given(storage.get("drive-6")).willReturn(PNG);

        assertError(() -> service.load(5L), ErrorCode.MEDIA_NOT_FOUND);
        service.load(6L);
        var second = service.load(6L);

        assertThat(second.contentType()).isEqualTo("image/png");
        assertThat(second.bytes()).isEqualTo(PNG);
        verify(storage, times(1)).get("drive-6");
    }

    @Test
    void fileDeletedInDriveIs404() {
        given(store.findPublic(6L)).willReturn(Optional.of(new Stored(6L, "drive-6", "image/png")));
        given(storage.get("drive-6")).willThrow(new MediaStorageException("drive_file_missing", true));

        assertError(() -> service.load(6L), ErrorCode.MEDIA_NOT_FOUND);
    }

    private static void assertError(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.errorCode()).isEqualTo(code));
    }
}
