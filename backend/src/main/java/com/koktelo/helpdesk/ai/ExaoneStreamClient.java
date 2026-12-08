package com.koktelo.helpdesk.ai;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * EXAONE 스트리밍 호출(stream: true, 1-Pager 014 A1). 추론이 시작되면 onThinking 한 번, 답 조각마다 onDelta를 부르고
 * 전체 답을 돌려준다. 전체 한도(기본 240초)를 넘기면 연결을 닫고 실패로 끝낸다. 실패는 영어 코드의 AiReplyException이다.
 */
@Component
public class ExaoneStreamClient {

    private static final Logger log = LoggerFactory.getLogger(ExaoneStreamClient.class);
    static final Duration HEADER_TIMEOUT = Duration.ofSeconds(30);
    static final Duration TOTAL_TIMEOUT = Duration.ofSeconds(240);
    static final int MAX_ANSWER_CHARS = 8000;

    private final AiProperties properties;
    private final ObjectMapper json;
    private final HttpClient http;
    private final ScheduledExecutorService watchdog = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread thread = new Thread(r, "exaone-stream-watchdog");
        thread.setDaemon(true);
        return thread;
    });

    public ExaoneStreamClient(AiProperties properties, ObjectMapper json) {
        this.properties = properties;
        this.json = json;
        this.http = HttpClient.newBuilder().connectTimeout(properties.connectTimeout()).build();
    }

    public interface Listener {
        void onThinking();

        void onDelta(String text);
    }

    public String stream(List<Map<String, String>> messages, Listener listener) {
        return stream(messages, listener, TOTAL_TIMEOUT);
    }

    String stream(List<Map<String, String>> messages, Listener listener, Duration totalTimeout) {
        if (!properties.configured()) {
            throw new AiReplyException("missing_api_key", false);
        }
        HttpResponse<InputStream> response = send(messages);
        if (response.statusCode() != 200) {
            closeQuietly(response.body());
            int status = response.statusCode();
            throw new AiReplyException("exaone_http_" + status, status == 408 || status == 429 || status >= 500);
        }
        AtomicBoolean timedOut = new AtomicBoolean();
        Thread reader = Thread.currentThread();
        ScheduledFuture<?> deadline = watchdog.schedule(() -> {
            // 막힌 읽기를 깨운다: 스트림을 닫고, 대기 중인 읽기 스레드도 인터럽트한다.
            timedOut.set(true);
            closeQuietly(response.body());
            reader.interrupt();
        }, totalTimeout.toMillis(), TimeUnit.MILLISECONDS);
        try {
            return read(response.body(), listener);
        } catch (IOException e) {
            throw new AiReplyException(timedOut.get() ? "exaone_stream_timeout" : "exaone_stream_io", true);
        } finally {
            deadline.cancel(false);
            closeQuietly(response.body());
            if (timedOut.get()) {
                Thread.interrupted(); // 작업 스레드 풀로 인터럽트 표시가 새지 않게 지운다.
            }
        }
    }

    private HttpResponse<InputStream> send(List<Map<String, String>> messages) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", properties.model());
        body.put("messages", messages);
        body.put("stream", true);
        body.put("temperature", 1.0);
        body.put("top_p", 0.95);
        body.put("reasoning_effort", ExaoneClient.REASONING_EFFORT);
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(properties.baseUrl() + "/chat/completions"))
                    .timeout(HEADER_TIMEOUT)
                    .header("Authorization", "Bearer " + properties.apiKey())
                    .header("Content-Type", "application/json")
                    .header("Accept", "text/event-stream")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body), StandardCharsets.UTF_8))
                    .build();
            return http.send(request, HttpResponse.BodyHandlers.ofInputStream());
        } catch (JsonProcessingException e) {
            throw new AiReplyException("exaone_request_json", false);
        } catch (IOException e) {
            throw new AiReplyException("exaone_timeout_or_io", true);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiReplyException("exaone_interrupted", true);
        }
    }

    private String read(InputStream body, Listener listener) throws IOException {
        StringBuilder answer = new StringBuilder();
        boolean thinking = false;
        BufferedReader reader = new BufferedReader(new InputStreamReader(body, StandardCharsets.UTF_8));
        String line;
        while ((line = reader.readLine()) != null) {
            StreamChunk chunk = StreamChunk.parse(line, json);
            switch (chunk.kind()) {
                case THINKING -> {
                    if (!thinking) {
                        thinking = true;
                        listener.onThinking();
                    }
                }
                case CONTENT -> {
                    if (answer.length() < MAX_ANSWER_CHARS) {
                        answer.append(chunk.text());
                        listener.onDelta(chunk.text());
                    }
                }
                case DONE -> {
                    return finish(answer);
                }
                default -> {
                }
            }
        }
        log.warn("event=exaone.stream_incomplete chars={}", answer.length());
        throw new AiStreamIncompleteException();
    }

    private static String finish(StringBuilder answer) {
        String text = answer.toString().strip();
        if (text.isEmpty()) {
            throw new AiReplyException("exaone_empty_answer", true);
        }
        if (text.codePointCount(0, text.length()) <= MAX_ANSWER_CHARS) {
            return text;
        }
        return text.substring(0, text.offsetByCodePoints(0, MAX_ANSWER_CHARS));
    }

    private static void closeQuietly(InputStream stream) {
        try {
            stream.close();
        } catch (IOException ignored) {
            // 이미 닫힌 연결
        }
    }
}
