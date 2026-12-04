package com.koktelo.helpdesk.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

/** EXAONE 호출 모양(Bearer 키 · 모델 · 메시지)과 응답 해석을 로컬 HTTP 서버로 확인한다. 외부 API는 부르지 않는다. */
class ExaoneClientTest {

    private static final ObjectMapper JSON = new ObjectMapper();

    private HttpServer server;

    @AfterEach
    void stop() {
        if (server != null) {
            server.stop(0);
        }
    }

    @Test
    void sendsBearerKeyModelAndMessagesAndReadsContent() throws Exception {
        AtomicReference<String> authorization = new AtomicReference<>();
        AtomicReference<JsonNode> sent = new AtomicReference<>();
        start(200, "{\"choices\":[{\"message\":{\"reasoning_content\":\"생각\",\"content\":\"  안녕하세요.  \"}}]}",
                authorization, sent);

        String reply = client("test-key").reply("로그인 문의", "비밀번호를 잊었어요");

        assertThat(reply).isEqualTo("안녕하세요.");
        assertThat(authorization.get()).isEqualTo("Bearer test-key");
        assertThat(sent.get().path("model").asText()).isEqualTo("k-exaone_v2.5");
        assertThat(sent.get().path("reasoning_effort").asText()).isEqualTo("low");
        assertThat(sent.get().path("messages").path(0).path("role").asText()).isEqualTo("system");
        assertThat(sent.get().path("messages").path(1).path("content").asText()).contains("비밀번호를 잊었어요");
    }

    @Test
    void serverErrorIsRetryableFailure() throws Exception {
        start(503, "{}", new AtomicReference<>(), new AtomicReference<>());

        assertThatThrownBy(() -> client("test-key").reply("t", "b"))
                .isInstanceOfSatisfying(AiReplyException.class, e -> assertThat(e.retryable()).isTrue());
    }

    @Test
    void rejectedKeyIsNotRetryableButRateLimitIs() throws Exception {
        start(401, "{}", new AtomicReference<>(), new AtomicReference<>());
        assertThatThrownBy(() -> client("bad-key").reply("t", "b"))
                .isInstanceOfSatisfying(AiReplyException.class, e -> assertThat(e.retryable()).isFalse());
        stop();

        start(429, "{}", new AtomicReference<>(), new AtomicReference<>());
        assertThatThrownBy(() -> client("test-key").reply("t", "b"))
                .isInstanceOfSatisfying(AiReplyException.class, e -> assertThat(e.retryable()).isTrue());
    }

    @Test
    void missingKeyIsNotRetryable() {
        assertThatThrownBy(() -> client(" ").reply("t", "b"))
                .isInstanceOfSatisfying(AiReplyException.class, e -> assertThat(e.retryable()).isFalse());
    }

    @Test
    void blankOrMalformedContentFails() throws Exception {
        assertThatThrownBy(() -> ExaoneClient.extractContent(JSON.readTree("{\"choices\":[]}")))
                .isInstanceOf(AiReplyException.class);
        assertThatThrownBy(() -> ExaoneClient.extractContent(
                JSON.readTree("{\"choices\":[{\"message\":{\"content\":\" \"}}]}")))
                .isInstanceOf(AiReplyException.class);
    }

    @Test
    void longContentIsCutToDatabaseLimit() throws Exception {
        String longText = "가".repeat(ExaoneClient.MAX_REPLY_CHARS + 5);
        JsonNode response = JSON.readTree("{\"choices\":[{\"message\":{\"content\":\"" + longText + "\"}}]}");

        assertThat(ExaoneClient.extractContent(response)).hasSize(ExaoneClient.MAX_REPLY_CHARS);
    }

    private ExaoneClient client(String key) {
        String baseUrl = server == null ? "http://127.0.0.1:1/v1" : "http://127.0.0.1:" + server.getAddress().getPort() + "/v1";
        AiProperties properties = new AiProperties(key, baseUrl, null, Duration.ofSeconds(2), Duration.ofSeconds(5), 3,
                null, true);
        return new ExaoneClient(properties, RestClient.builder());
    }

    private void start(int status, String body, AtomicReference<String> authorization,
            AtomicReference<JsonNode> sent) throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/chat/completions", exchange -> {
            authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
            sent.set(JSON.readTree(exchange.getRequestBody()));
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
    }
}
