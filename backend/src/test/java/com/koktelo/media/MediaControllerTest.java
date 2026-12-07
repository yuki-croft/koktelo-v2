package com.koktelo.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import org.junit.jupiter.api.Test;

class MediaControllerTest {

    @Test
    void photoCacheIsPrivateForFiveMinutes() {
        MediaService media = mock(MediaService.class);
        var photo = new PhotoStorage.StoredPhoto(new ByteArrayInputStream(new byte[1]), 1);
        when(media.open(7L)).thenReturn(new MediaService.Opened(photo, "image/png"));

        assertThat(new MediaController(media).show(7L).getHeaders().getCacheControl())
                .isEqualTo("max-age=300, private");
    }
}
