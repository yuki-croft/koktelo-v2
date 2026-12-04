package com.koktelo.helpdesk.ai;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * EXAONE 스트리밍 한 줄 해석. 형식(docs.exaone.ai): {@code data: {chat.completion.chunk}} 줄이 이어지고
 * 추론은 delta.reasoning_content, 답은 delta.content로 오며 {@code data: [DONE]}으로 끝난다.
 * 빈 줄 · 주석 · 알 수 없는 줄 · 깨진 JSON은 무시한다(IGNORE).
 */
public record StreamChunk(Kind kind, String text) {

    public enum Kind { IGNORE, THINKING, CONTENT, DONE }

    static final StreamChunk IGNORE = new StreamChunk(Kind.IGNORE, "");

    static StreamChunk parse(String line, ObjectMapper json) {
        if (line == null || !line.startsWith("data:")) {
            return IGNORE;
        }
        String data = line.substring("data:".length()).strip();
        if ("[DONE]".equals(data)) {
            return new StreamChunk(Kind.DONE, "");
        }
        JsonNode delta;
        try {
            delta = json.readTree(data).path("choices").path(0).path("delta");
        } catch (JsonProcessingException e) {
            return IGNORE;
        }
        String content = delta.path("content").asText("");
        if (!content.isEmpty()) {
            return new StreamChunk(Kind.CONTENT, content);
        }
        String reasoning = delta.path("reasoning_content").asText("");
        return reasoning.isEmpty() ? IGNORE : new StreamChunk(Kind.THINKING, reasoning);
    }
}
