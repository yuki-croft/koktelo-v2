package com.koktelo.helpdesk.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.koktelo.helpdesk.dto.ChatDtos.ChatMessage;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

/** 대화록: 순서 · 이름표, 5000자 한도 안에 최근 대화 우선, 생략 표시. */
class ChatTranscriptTest {

    @Test
    void keepsLatestMessagesWithinLimit() {
        List<ChatMessage> messages = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            messages.add(new ChatMessage(String.valueOf(i), i % 2 == 0 ? "user" : "assistant",
                    i + "번 " + "가".repeat(600), "2026-12-04T00:00:00Z"));
        }

        String transcript = ChatTranscript.of(messages);

        assertThat(transcript.codePointCount(0, transcript.length())).isLessThanOrEqualTo(ChatTranscript.MAX_CODE_POINTS);
        assertThat(transcript).startsWith(ChatTranscript.OMITTED).endsWith("가").contains("AI 상담사: 19번");
        assertThat(transcript).doesNotContain("사용자: 0번");
    }

    @Test
    void singleHugeMessageIsCut() {
        String transcript = ChatTranscript.of(List.of(
                new ChatMessage("1", "user", "가".repeat(8000), "2026-12-04T00:00:00Z")));

        assertThat(transcript.codePointCount(0, transcript.length())).isEqualTo(ChatTranscript.MAX_CODE_POINTS);
        assertThat(transcript).startsWith(ChatTranscript.OMITTED + "\n\n사용자: 가");
    }
}
