package com.koktelo.community.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 계약 POST /reports 본문 { postId, reason }. 사유는 앞뒤 공백을 지우고 1~500자(V5 CHECK와 같음). */
public record ReportInput(
        @NotBlank(message = "신고할 글을 찾을 수 없어요.")
        @Pattern(regexp = "\\d{1,18}", message = "신고할 글을 찾을 수 없어요.")
        String postId,
        @NotBlank(message = "신고 사유를 입력해 주세요.")
        @Size(max = 500, message = "신고 사유는 500자 이하로 입력해 주세요.")
        String reason) {

    public ReportInput {
        reason = reason == null ? null : reason.strip();
    }

    public Long postIdValue() {
        return Long.valueOf(postId);
    }
}
