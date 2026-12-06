package com.koktelo.media;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** 공식 도감 사진 주소(TheCocktailDB https)만 내려받는다 — 다른 주소는 요청하지 않고 비어 있다. */
class ImageDownloaderTest {

    private final ImageDownloader downloader = new ImageDownloader();

    @Test
    void refusesOtherHostsWithoutRequest() {
        assertThat(downloader.download("https://example.com/a.jpg")).isEmpty();
        assertThat(downloader.download("http://www.thecocktaildb.com/a.jpg")).isEmpty();
        assertThat(downloader.download(null)).isEmpty();
    }
}
