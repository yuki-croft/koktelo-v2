package com.koktelo.media.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** 드라이브 REST를 로컬 HTTP 서버로 흉내 내 토큰 갱신 · 재사용, multipart 업로드, 내려받기, 404, 삭제를 확인한다. */
class GoogleDriveStorageTest {

    private HttpServer server;
    private final AtomicInteger tokenCalls = new AtomicInteger();
    private final AtomicReference<String> tokenForm = new AtomicReference<>();
    private final AtomicReference<String> uploadBody = new AtomicReference<>();
    private final List<String> authHeaders = new ArrayList<>();

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/token", exchange -> {
            tokenCalls.incrementAndGet();
            tokenForm.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            reply(exchange, 200, "{\"access_token\":\"at-1\",\"expires_in\":3600}");
        });
        server.createContext("/upload/files", exchange -> {
            authHeaders.add(exchange.getRequestHeaders().getFirst("Authorization"));
            uploadBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.ISO_8859_1));
            reply(exchange, 200, "{\"id\":\"drive-file-1\"}");
        });
        server.createContext("/api/files/", exchange -> {
            authHeaders.add(exchange.getRequestHeaders().getFirst("Authorization"));
            boolean known = exchange.getRequestURI().getPath().endsWith("/drive-file-1");
            if (!known) {
                reply(exchange, 404, "{}");
            } else if ("DELETE".equals(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
            } else {
                reply(exchange, 200, "PNGDATA");
            }
        });
        server.start();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    @Test
    void uploadsMultipartWithFolderAndReusesToken() {
        GoogleDriveStorage storage = storage("folder-9");

        String id = storage.put("koktelo-a.png", "image/png", "PNGDATA".getBytes(StandardCharsets.ISO_8859_1));
        storage.get(id);

        assertThat(id).isEqualTo("drive-file-1");
        assertThat(tokenCalls).hasValue(1);
        assertThat(tokenForm.get()).contains("grant_type=refresh_token", "refresh_token=rt-1", "client_id=cid");
        assertThat(authHeaders).containsOnly("Bearer at-1");
        assertThat(uploadBody.get()).contains("\"name\":\"koktelo-a.png\"", "\"parents\":[\"folder-9\"]",
                "Content-Type: image/png", "PNGDATA");
    }

    @Test
    void downloadsMissingAndDeletes() {
        GoogleDriveStorage storage = storage("");

        assertThat(new String(storage.get("drive-file-1"), StandardCharsets.ISO_8859_1)).isEqualTo("PNGDATA");
        assertThatThrownBy(() -> storage.get("gone"))
                .isInstanceOfSatisfying(MediaStorageException.class, e -> assertThat(e.missing()).isTrue());
        storage.delete("drive-file-1");
        storage.delete("gone");
    }

    @Test
    void notConfiguredIsUnavailable() {
        GoogleDriveStorage storage = new GoogleDriveStorage(
                new GoogleDriveProperties("", "", "", null, null, null, null), new ObjectMapper(), Clock.systemUTC());

        assertThat(storage.available()).isFalse();
        assertThatThrownBy(() -> storage.get("x")).hasMessage("drive_not_configured");
    }

    private GoogleDriveStorage storage(String folderId) {
        String base = "http://127.0.0.1:" + server.getAddress().getPort();
        GoogleDriveProperties properties = new GoogleDriveProperties("cid", "secret", "rt-1", folderId,
                base + "/token", base + "/api", base + "/upload");
        return new GoogleDriveStorage(properties, new ObjectMapper(),
                Clock.fixed(Instant.parse("2026-12-04T00:00:00Z"), ZoneOffset.UTC));
    }

    private static void reply(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }
}
