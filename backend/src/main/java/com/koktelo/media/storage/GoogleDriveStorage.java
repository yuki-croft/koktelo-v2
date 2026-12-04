package com.koktelo.media.storage;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * 구글 드라이브 REST 저장소(1-Pager 015). 사람 계정의 갱신 토큰으로 액세스 토큰을 받아(만료 1분 전 갱신)
 * multipart 업로드 · 내려받기 · 삭제를 한다. 범위는 drive.file이라 이 앱이 만든 파일만 다룬다.
 */
@Component
public class GoogleDriveStorage implements MediaStorage {

    static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(30);
    private static final Duration REFRESH_MARGIN = Duration.ofMinutes(1);

    private final GoogleDriveProperties properties;
    private final ObjectMapper json;
    private final Clock clock;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private String accessToken;
    private Instant accessTokenExpiresAt = Instant.EPOCH;

    public GoogleDriveStorage(GoogleDriveProperties properties, ObjectMapper json, Clock clock) {
        this.properties = properties;
        this.json = json;
        this.clock = clock;
    }

    @Override
    public boolean available() {
        return properties.configured();
    }

    @Override
    public String put(String fileName, String contentType, byte[] bytes) {
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("name", fileName);
        if (properties.folderId() != null && !properties.folderId().isBlank()) {
            metadata.put("parents", List.of(properties.folderId().strip()));
        }
        String boundary = "koktelo-" + UUID.randomUUID();
        byte[] body = multipart(boundary, metadata, contentType, bytes);
        HttpRequest request = authorized(properties.uploadUrl() + "/files?uploadType=multipart&fields=id")
                .header("Content-Type", "multipart/related; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();
        HttpResponse<byte[]> response = send(request);
        requireOk(response, "drive_upload");
        return readJson(response.body()).path("id").asText();
    }

    @Override
    public byte[] get(String storageKey) {
        HttpRequest request = authorized(properties.apiUrl() + "/files/" + encode(storageKey) + "?alt=media")
                .GET().build();
        HttpResponse<byte[]> response = send(request);
        if (response.statusCode() == 404) {
            throw new MediaStorageException("drive_file_missing", true);
        }
        requireOk(response, "drive_download");
        return response.body();
    }

    @Override
    public void delete(String storageKey) {
        HttpRequest request = authorized(properties.apiUrl() + "/files/" + encode(storageKey)).DELETE().build();
        HttpResponse<byte[]> response = send(request);
        if (response.statusCode() != 404) {
            requireOk(response, "drive_delete");
        }
    }

    /** 액세스 토큰: 메모리에 두고 만료 1분 전에 갱신 토큰으로 다시 받는다. */
    synchronized String accessToken() {
        if (!properties.configured()) {
            throw new MediaStorageException("drive_not_configured", false);
        }
        Instant now = clock.instant();
        if (accessToken != null && now.isBefore(accessTokenExpiresAt.minus(REFRESH_MARGIN))) {
            return accessToken;
        }
        String form = "grant_type=refresh_token&client_id=" + encode(properties.clientId())
                + "&client_secret=" + encode(properties.clientSecret())
                + "&refresh_token=" + encode(properties.refreshToken());
        HttpRequest request = HttpRequest.newBuilder(URI.create(properties.tokenUrl()))
                .timeout(REQUEST_TIMEOUT)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();
        HttpResponse<byte[]> response = send(request);
        requireOk(response, "drive_token");
        JsonNode token = readJson(response.body());
        accessToken = token.path("access_token").asText(null);
        if (accessToken == null) {
            throw new MediaStorageException("drive_token_missing", false);
        }
        accessTokenExpiresAt = now.plusSeconds(token.path("expires_in").asLong(3600));
        return accessToken;
    }

    private HttpRequest.Builder authorized(String url) {
        return HttpRequest.newBuilder(URI.create(url))
                .timeout(REQUEST_TIMEOUT)
                .header("Authorization", "Bearer " + accessToken());
    }

    private byte[] multipart(String boundary, Map<String, Object> metadata, String contentType, byte[] bytes) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream(bytes.length + 512);
            out.write(("--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n")
                    .getBytes(StandardCharsets.UTF_8));
            out.write(json.writeValueAsBytes(metadata));
            out.write(("\r\n--" + boundary + "\r\nContent-Type: " + contentType + "\r\n\r\n")
                    .getBytes(StandardCharsets.UTF_8));
            out.write(bytes);
            out.write(("\r\n--" + boundary + "--").getBytes(StandardCharsets.UTF_8));
            return out.toByteArray();
        } catch (IOException e) {
            throw new MediaStorageException("drive_multipart", false);
        }
    }

    private HttpResponse<byte[]> send(HttpRequest request) {
        try {
            return http.send(request, HttpResponse.BodyHandlers.ofByteArray());
        } catch (IOException e) {
            throw new MediaStorageException("drive_timeout_or_io", false);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new MediaStorageException("drive_interrupted", false);
        }
    }

    private static void requireOk(HttpResponse<byte[]> response, String step) {
        int status = response.statusCode();
        if (status < 200 || status >= 300) {
            throw new MediaStorageException(step + "_http_" + status, false);
        }
    }

    private JsonNode readJson(byte[] body) {
        try {
            return json.readTree(body);
        } catch (IOException e) {
            throw new MediaStorageException("drive_bad_json", false);
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
