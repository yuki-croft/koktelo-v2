package com.koktelo.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.koktelo.media.DemoPhotoStore.Candidate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** 시연 레시피 사진: 받은 파일이 사진일 때만 저장 · 연결하고, 그사이 사진이 생긴 글이면 저장한 것을 되돌린다. */
class DemoRecipePhotosTest {

    private static final String URL = "https://www.thecocktaildb.com/images/media/drink/a.jpg";
    private final DemoPhotoStore store = mock(DemoPhotoStore.class);
    private final ImageDownloader downloader = mock(ImageDownloader.class);
    private final PhotoStorage storage = mock(PhotoStorage.class);
    private final MediaStore media = mock(MediaStore.class);
    private final DemoRecipePhotos photos = new DemoRecipePhotos(store, downloader, storage, media, true);

    @Test
    void storesAndAttachesPhoto() {
        when(store.candidates()).thenReturn(List.of(new Candidate(5L, 2L, URL)));
        when(downloader.download(URL)).thenReturn(Optional.of(ImageTypeTest.JPEG));
        when(storage.store(ImageTypeTest.JPEG, "image/jpeg", 2L)).thenReturn("665f1c2e9b1e8a3d4c5b6a70");
        when(media.insert(2L, "665f1c2e9b1e8a3d4c5b6a70", "image/jpeg", ImageTypeTest.JPEG.length)).thenReturn(40L);
        when(store.attach(5L, 40L)).thenReturn(true);

        assertThat(photos.fill()).isEqualTo(1);
    }

    @Test
    void skipsWhenDownloadIsNotAnImage() {
        when(store.candidates()).thenReturn(List.of(new Candidate(5L, 2L, URL)));
        when(downloader.download(URL)).thenReturn(Optional.of("<html>".getBytes()));

        assertThat(photos.fill()).isZero();
        verify(storage, never()).store(org.mockito.ArgumentMatchers.any(), anyString(), anyLong());
    }

    @Test
    void rollsBackWhenPostAlreadyHasPhoto() {
        when(store.candidates()).thenReturn(List.of(new Candidate(5L, 2L, URL)));
        when(downloader.download(URL)).thenReturn(Optional.of(ImageTypeTest.PNG));
        when(storage.store(ImageTypeTest.PNG, "image/png", 2L)).thenReturn("key");
        when(media.insert(anyLong(), anyString(), anyString(), anyInt())).thenReturn(41L);
        when(store.attach(5L, 41L)).thenReturn(false);

        assertThat(photos.fill()).isZero();
        verify(store).deleteMedia(41L);
        verify(storage).delete("key");
    }

    @Test
    void disabledDoesNothingOnStartup() {
        new DemoRecipePhotos(store, downloader, storage, media, false).onReady();
        verify(store, never()).candidates();
    }
}
