package com.koktelo.media;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * 공식 도감 사진 내려받기(1-Pager 024). TheCocktailDB https 주소만 받고, 5MB를 넘거나 응답이 이상하면 비어 있다.
 */
@Component
public class ImageDownloader {

    static final String ALLOWED_PREFIX = "https://www.thecocktaildb.com/";
    private static final Duration TIMEOUT = Duration.ofSeconds(15);

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NEVER).build();

    public Optional<byte[]> download(String url) {
        if (url == null || !url.startsWith(ALLOWED_PREFIX)) {
            return Optional.empty();
        }
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url)).timeout(TIMEOUT).GET().build();
            HttpResponse<InputStream> response = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            if (response.statusCode() != 200) {
                return Optional.empty();
            }
            try (InputStream body = response.body()) {
                byte[] bytes = body.readNBytes(MediaService.MAX_BYTES + 1);
                return bytes.length == 0 || bytes.length > MediaService.MAX_BYTES ? Optional.empty() : Optional.of(bytes);
            }
        } catch (IOException exception) {
            return Optional.empty();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }
}
