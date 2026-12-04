package com.koktelo.helpdesk.dto;

import com.koktelo.community.dto.CommunityResponses.Author;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/** 계약 TicketSummary · Ticket과 문의 작성 본문 { title, body }. 상태 값은 소문자 문자열 그대로다. */
public final class SupportDtos {

    public static final String TICKET_STATES = "open|in_progress|resolved";

    private SupportDtos() {
    }

    public record TicketInput(
            @NotBlank(message = "문의 제목을 입력해 주세요.")
            @Size(max = 120, message = "문의 제목은 120자 이하로 입력해 주세요.")
            String title,
            @NotBlank(message = "문의 내용을 입력해 주세요.")
            @Size(max = 5000, message = "문의 내용은 5000자 이하로 입력해 주세요.")
            String body) {

        public TicketInput {
            title = title == null ? null : title.strip();
            body = body == null ? null : body.strip();
        }
    }

    public record TicketSummary(String id, String title, String state, String aiReplyState, String createdAt) {
    }

    public record TicketComment(String id, String source, String body, String createdAt) {
    }

    public record TicketDetail(String id, String title, String state, String aiReplyState, String createdAt,
            String body, Author author, List<TicketComment> comments) {
    }

    /** 운영팀 답변 { body }. 앞뒤 공백 제거 1~3000자(화면 maxLength와 같음). */
    public record StaffReplyInput(
            @NotBlank(message = "답변을 입력해 주세요.")
            @Size(max = 3000, message = "답변은 3000자 이하로 입력해 주세요.")
            String body) {

        public StaffReplyInput {
            body = body == null ? null : body.strip();
        }
    }

    public record TicketStateInput(
            @NotNull(message = "처리 상태를 선택해 주세요.")
            @Pattern(regexp = TICKET_STATES, message = "알 수 없는 처리 상태예요.")
            String state) {
    }

    /** 계약 SupportStatistics { totalTickets, unclassifiedCount, groups }. */
    public record SupportStatistics(long totalTickets, long unclassifiedCount, List<GroupStat> groups) {
    }

    public record GroupStat(String id, String title, String summary, long ticketCount) {
    }
}
