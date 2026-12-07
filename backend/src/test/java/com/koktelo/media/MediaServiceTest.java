package com.koktelo.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import java.io.ByteArrayInputStream;
import java.time.Clock;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

/** 업로드 검사 · 보상 삭제 · 공개 조회(1-Pager 020). 저장소는 가짜로 바꾼다. */
class MediaServiceTest {

    private final PhotoStorage storage = mock(PhotoStorage.class);
    private final MediaStore store = mock(MediaStore.class);
    private final MediaService service = new MediaService(storage, store, Clock.systemUTC());

    private static MockMultipartFile image(byte[] content) {
        return new MockMultipartFile("image", "photo.jpg", "image/jpeg", content);
    }

    private static ErrorCode codeOf(Throwable thrown) {
        return ((ApiException) thrown).errorCode();
    }

    @Test
    void storesInGridFsThenRecordsInPostgres() {
        when(storage.store(any(), any(), any())).thenReturn("665f1c2e9b1e8a3d4c5b6a70");
        when(store.insert(7L, "665f1c2e9b1e8a3d4c5b6a70", "image/png", ImageTypeTest.PNG.length)).thenReturn(31L);

        assertThat(service.upload(7L, image(ImageTypeTest.PNG))).isEqualTo(31L);
        verify(storage).store(ImageTypeTest.PNG, "image/png", 7L);
    }

    @Test
    void sniffsTypeInsteadOfTrustingContentType() {
        MockMultipartFile disguised = new MockMultipartFile("image", "a.jpg", "image/jpeg", "<svg/>".getBytes());

        assertThatThrownBy(() -> service.upload(7L, disguised))
                .satisfies(thrown -> assertThat(codeOf(thrown)).isEqualTo(ErrorCode.MEDIA_TYPE_UNSUPPORTED));
        verify(storage, never()).store(any(), any(), any());
    }

    @Test
    void rejectsEmptyAndTooLargeFiles() {
        assertThatThrownBy(() -> service.upload(7L, image(new byte[0])))
                .satisfies(thrown -> assertThat(codeOf(thrown)).isEqualTo(ErrorCode.MEDIA_INVALID));
        byte[] big = new byte[MediaService.MAX_BYTES + 1];
        System.arraycopy(ImageTypeTest.JPEG, 0, big, 0, ImageTypeTest.JPEG.length);
        assertThatThrownBy(() -> service.upload(7L, image(big)))
                .satisfies(thrown -> assertThat(codeOf(thrown)).isEqualTo(ErrorCode.MEDIA_TOO_LARGE));
    }

    @Test
    void deletesGridFsFileWhenPostgresInsertFails() {
        when(storage.store(any(), any(), any())).thenReturn("665f1c2e9b1e8a3d4c5b6a70");
        when(store.insert(any(), any(), any(), anyInt())).thenThrow(new IllegalStateException("db down"));

        assertThatThrownBy(() -> service.upload(7L, image(ImageTypeTest.JPEG))).isInstanceOf(IllegalStateException.class);
        verify(storage).delete("665f1c2e9b1e8a3d4c5b6a70");
    }

    @Test
    void opensVisiblePhoto() {
        when(store.findVisible(31L)).thenReturn(Optional.of(new MediaStore.Visible("abc", "image/webp")));
        PhotoStorage.StoredPhoto photo = new PhotoStorage.StoredPhoto(new ByteArrayInputStream(new byte[3]), 3);
        when(storage.open("abc")).thenReturn(Optional.of(photo));

        MediaService.Opened opened = service.open(31L);
        assertThat(opened.contentType()).isEqualTo("image/webp");
        assertThat(opened.photo().length()).isEqualTo(3);
    }

    @Test
    void hiddenOrMissingPhotoIsNotFound() {
        when(store.findVisible(31L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.open(31L))
                .satisfies(thrown -> assertThat(codeOf(thrown)).isEqualTo(ErrorCode.NOT_FOUND));

        when(store.findVisible(32L)).thenReturn(Optional.of(new MediaStore.Visible("gone", "image/png")));
        when(storage.open("gone")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.open(32L))
                .satisfies(thrown -> assertThat(codeOf(thrown)).isEqualTo(ErrorCode.NOT_FOUND));
    }
}
