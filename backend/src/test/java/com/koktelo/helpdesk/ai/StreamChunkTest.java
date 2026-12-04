package com.koktelo.helpdesk.ai;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.helpdesk.ai.StreamChunk.Kind;
import org.junit.jupiter.api.Test;

/** EXAONE 스트림 한 줄 해석: 추론 · 답 · 끝 · 무시할 줄(docs.exaone.ai 형식). */
class StreamChunkTest {

    private static final ObjectMapper JSON = new ObjectMapper();

    @Test
    void readsReasoningContentAndDone() {
        assertThat(StreamChunk.parse("data: {\"choices\":[{\"delta\":{\"reasoning_content\":\"We\"}}]}", JSON))
                .isEqualTo(new StreamChunk(Kind.THINKING, "We"));
        assertThat(StreamChunk.parse("data: {\"choices\":[{\"delta\":{\"content\":\"안녕\"}}]}", JSON))
                .isEqualTo(new StreamChunk(Kind.CONTENT, "안녕"));
        assertThat(StreamChunk.parse("data: [DONE]", JSON).kind()).isEqualTo(Kind.DONE);
    }

    @Test
    void ignoresRoleChunkStopUsageBlankCommentAndBrokenLines() {
        assertThat(StreamChunk.parse("data: {\"choices\":[{\"delta\":{\"content\":\"\",\"role\":\"assistant\"}}]}",
                JSON).kind()).isEqualTo(Kind.IGNORE);
        assertThat(StreamChunk.parse("data: {\"choices\":[{\"delta\":{},\"finish_reason\":\"stop\"}]}", JSON).kind())
                .isEqualTo(Kind.IGNORE);
        assertThat(StreamChunk.parse("data: {\"choices\":[],\"usage\":{\"total_tokens\":3}}", JSON).kind())
                .isEqualTo(Kind.IGNORE);
        assertThat(StreamChunk.parse("", JSON).kind()).isEqualTo(Kind.IGNORE);
        assertThat(StreamChunk.parse(": keep-alive", JSON).kind()).isEqualTo(Kind.IGNORE);
        assertThat(StreamChunk.parse("data: {broken", JSON).kind()).isEqualTo(Kind.IGNORE);
    }
}
