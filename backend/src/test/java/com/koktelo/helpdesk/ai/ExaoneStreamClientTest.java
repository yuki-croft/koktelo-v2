package com.koktelo.helpdesk.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

/** 스트리밍 호출을 로컬 HTTP 서버로 확인한다: 요청 본문, 추론 → 답 순서, HTTP 오류, 전체 시간 한도. */
class ExaoneStreamClientTest {

    private static final ObjectMapper JSON = new ObjectMapper();

    private HttpServer server;

    @AfterEach
    void stop() {
        if (server != null) {
            server.stop(0);
        }
    }

    @Test
    void streamsThinkingThenDeltasAndReturnsAnswer() throws Exception {
        AtomicReference<JsonNode> sent = new AtomicReference<>();
        start(200, String.join("\n\n",
                "data: {\"choices\":[{\"delta\":{\"content\":\"\",\"role\":\"assistant\"}}]}",
                "data: {\"choices\":[{\"delta\":{\"reasoning_content\":\"생각\"}}]}",
                "data: {\"choices\":[{\"delta\":{\"reasoning_content\":\" 더\"}}]}",
                "data: {\"choices\":[{\"delta\":{\"content\":\"안녕\"}}]}",
                "data: {\"choices\":[{\"delta\":{\"content\":\"하세요\"}}]}",
                "data: [DONE]", ""), sent, 0);
        List<String> events = new ArrayList<>();

        String answer = client("key").stream(List.of(Map.of("role", "user", "content", "질문")), listener(events));

        assertThat(answer).isEqualTo("안녕하세요");
        assertThat(events).containsExactly("thinking", "delta:안녕", "delta:하세요");
        assertThat(sent.get().path("stream").asBoolean()).isTrue();
        assertThat(sent.get().path("reasoning_effort").asText()).isEqualTo("low");
        assertThat(sent.get().path("model").asText()).isEqualTo("k-exaone_v2.5");
    }

    @Test
    void rejectedKeyIsNotRetryable() throws Exception {
        start(401, "{}", new AtomicReference<>(), 0);

        assertThatThrownBy(() -> client("bad").stream(List.of(), listener(new ArrayList<>())))
                .isInstanceOfSatisfying(AiReplyException.class, e -> {
                    assertThat(e.getMessage()).isEqualTo("exaone_http_401");
                    assertThat(e.retryable()).isFalse();
                });
    }

    @Test
    void emptyAnswerFails() throws Exception {
        start(200, "data: {\"choices\":[{\"delta\":{\"reasoning_content\":\"음\"}}]}\n\ndata: [DONE]\n\n",
                new AtomicReference<>(), 0);

        assertThatThrownBy(() -> client("key").stream(List.of(), listener(new ArrayList<>())))
                .hasMessage("exaone_empty_answer");
    }

    @Test
    void streamWithoutDoneIsIncompleteEvenAfterContent() throws Exception {
        start(200, "data: {\"choices\":[{\"delta\":{\"content\":\"답변 일부\"}}]}\n\n",
                new AtomicReference<>(), 0);

        assertThatThrownBy(() -> client("key").stream(List.of(), listener(new ArrayList<>())))
                .isInstanceOfSatisfying(AiStreamIncompleteException.class, error -> {
                    assertThat(error.getMessage()).isEqualTo("exaone_incomplete");
                    assertThat(error.retryable()).isTrue();
                });
    }

    @Test
    void stalledStreamHitsTotalTimeout() throws Exception {
        start(200, "data: {\"choices\":[{\"delta\":{\"content\":\"안\"}}]}\n\n", new AtomicReference<>(), 3000);

        assertThatThrownBy(() -> client("key").stream(List.of(), listener(new ArrayList<>()), Duration.ofMillis(300)))
                .hasMessage("exaone_stream_timeout");
        Thread.interrupted();
    }

    private static ExaoneStreamClient.Listener listener(List<String> events) {
        return new ExaoneStreamClient.Listener() {
            @Override
            public void onThinking() {
                events.add("thinking");
            }

            @Override
            public void onDelta(String text) {
                events.add("delta:" + text);
            }
        };
    }

    private ExaoneStreamClient client(String key) {
        String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/v1";
        return new ExaoneStreamClient(new AiProperties(key, baseUrl, null, Duration.ofSeconds(2), null, 3, null, true),
                JSON);
    }

    /** holdMs > 0이면 첫 조각을 보낸 뒤 그만큼 연결을 붙잡는다(멈춘 스트림 흉내). */
    private void start(int status, String body, AtomicReference<JsonNode> sent, long holdMs) throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/chat/completions", exchange -> {
            sent.set(JSON.readTree(exchange.getRequestBody()));
            exchange.getResponseHeaders().add("Content-Type", status == 200 ? "text/event-stream" : "application/json");
            exchange.sendResponseHeaders(status, 0);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(body.getBytes(StandardCharsets.UTF_8));
                out.flush();
                if (holdMs > 0) {
                    Thread.sleep(holdMs);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        server.setExecutor(java.util.concurrent.Executors.newCachedThreadPool());
        server.start();
    }
}
