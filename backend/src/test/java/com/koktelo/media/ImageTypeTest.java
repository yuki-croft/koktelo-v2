package com.koktelo.media;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** 앞 바이트로 사진 형식을 판별한다. 확장자 · Content-Type은 보지 않는다. */
class ImageTypeTest {

    static byte[] bytes(int... values) {
        byte[] result = new byte[values.length];
        for (int i = 0; i < values.length; i++) {
            result[i] = (byte) values[i];
        }
        return result;
    }

    static final byte[] JPEG = bytes(0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10);
    static final byte[] PNG = bytes(0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0);
    static final byte[] WEBP = bytes('R', 'I', 'F', 'F', 1, 2, 3, 4, 'W', 'E', 'B', 'P', 'V', 'P');

    @Test
    void detectsSupportedTypes() {
        assertThat(ImageType.detect(JPEG)).contains(ImageType.JPEG);
        assertThat(ImageType.detect(PNG)).contains(ImageType.PNG);
        assertThat(ImageType.detect(WEBP)).contains(ImageType.WEBP);
    }

    @Test
    void rejectsOtherOrShortContent() {
        assertThat(ImageType.detect(bytes('G', 'I', 'F', '8', '9', 'a'))).isEmpty();
        assertThat(ImageType.detect("<svg></svg>".getBytes())).isEmpty();
        assertThat(ImageType.detect(bytes('R', 'I', 'F', 'F', 1, 2, 3, 4, 'W', 'A', 'V', 'E'))).isEmpty();
        assertThat(ImageType.detect(bytes(0xFF))).isEmpty();
        assertThat(ImageType.detect(null)).isEmpty();
    }

    @Test
    void mimeTypesMatchDatabaseCheck() {
        assertThat(ImageType.JPEG.mimeType()).isEqualTo("image/jpeg");
        assertThat(ImageType.PNG.mimeType()).isEqualTo("image/png");
        assertThat(ImageType.WEBP.mimeType()).isEqualTo("image/webp");
    }
}
