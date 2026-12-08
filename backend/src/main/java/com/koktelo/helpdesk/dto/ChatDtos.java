package com.koktelo.helpdesk.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/** AI 채팅 상담 응답 · 입력(1-Pager 014). id는 문자열, 시각은 ISO-8601 UTC다. ticketId는 운영팀에 넘기기 전 null이다. */
public final class ChatDtos {

    private ChatDtos() {
    }

    public record ChatSummary(String id, String title, String ticketId, String lastMessage, String updatedAt) {
    }

    public record ChatMessage(String id, String role, String content, String createdAt) {
    }

    public record ChatDetail(String id, String title, String ticketId, List<ChatMessage> messages) {
    }

    public record ChatMessageInput(
            @NotBlank(message = "메시지를 입력해 주세요.")
            @Size(max = 2000, message = "메시지는 2000자 이하로 입력해 주세요.")
            String content,
            UUID requestId) {

        public ChatMessageInput {
            content = content == null ? null : content.strip();
        }
    }

    public record EscalationResponse(String ticketId) {
    }
}
