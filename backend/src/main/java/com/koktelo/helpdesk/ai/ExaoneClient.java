package com.koktelo.helpdesk.ai;

import com.fasterxml.jackson.databind.JsonNode;
import java.net.http.HttpClient;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;

/**
 * EXAONE 채팅 완성 호출(OpenAI 호환 POST {baseUrl}/chat/completions). 최종 답(message.content)만 돌려주고
 * 추론 과정(reasoning_content)은 버린다. 실패는 모두 {@link AiReplyException}으로 바꾼다.
 */
@Component
public class ExaoneClient {

    static final int MAX_REPLY_CHARS = 10_000;
    /** K-EXAONE 2.5는 항상 추론하고 기본값이 max라 느리다. 상담 · 분류에는 low로 충분하다(1-Pager 014). */
    static final String REASONING_EFFORT = "low";

    private final AiProperties properties;
    private final RestClient restClient;

    public ExaoneClient(AiProperties properties, RestClient.Builder builder) {
        this.properties = properties;
        HttpClient http = HttpClient.newBuilder().connectTimeout(properties.connectTimeout()).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(properties.readTimeout());
        this.restClient = builder.baseUrl(properties.baseUrl()).requestFactory(factory).build();
    }

    public String reply(String title, String body) {
        return chat(TicketReplyPrompt.messages(title, body));
    }

    /** 메시지 목록을 보내고 최종 답(content)만 돌려준다. 자동 답변 · 의견 그룹화가 함께 쓴다. */
    public String chat(List<Map<String, String>> messages) {
        if (!properties.configured()) {
            throw new AiReplyException("missing_api_key", false);
        }
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("model", properties.model());
        request.put("messages", messages);
        request.put("temperature", 1.0);
        request.put("top_p", 0.95);
        request.put("reasoning_effort", REASONING_EFFORT);
        try {
            JsonNode response = restClient.post().uri("/chat/completions")
                    .header("Authorization", "Bearer " + properties.apiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(JsonNode.class);
            return extractContent(response);
        } catch (HttpClientErrorException e) {
            // 키 · 요청 오류(401 · 403 · 400 등)는 다시 보내도 같다. 시간 초과 · 요청 한도(408 · 429)만 다시 시도한다.
            int status = e.getStatusCode().value();
            throw new AiReplyException("exaone_http_" + status, status == 408 || status == 429);
        } catch (RestClientException e) {
            String code = e instanceof ResourceAccessException ? "exaone_timeout_or_io" : "exaone_http_5xx";
            throw new AiReplyException(code, true);
        }
    }

    /** choices[0].message.content를 꺼낸다. 비었거나 형식이 다르면 실패, 너무 길면 DB 한도에 맞춰 자른다. */
    static String extractContent(JsonNode response) {
        JsonNode content = response == null ? null : response.path("choices").path(0).path("message").path("content");
        if (content == null || !content.isTextual() || content.asText().isBlank()) {
            throw new AiReplyException("exaone_empty_answer", true);
        }
        String text = content.asText().strip();
        if (text.codePointCount(0, text.length()) <= MAX_REPLY_CHARS) {
            return text;
        }
        return text.substring(0, text.offsetByCodePoints(0, MAX_REPLY_CHARS));
    }
}
