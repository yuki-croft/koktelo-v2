package com.koktelo.community.dto;

import com.koktelo.community.domain.Board;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.community.dto.CommunityResponses.PostSummary;
import com.koktelo.community.dto.CommunityResponses.RecipeView;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 관리자 커뮤니티 운영 응답 · 입력(1-Pager 010). 응답 모양은 types.ts의 ManagedPost · Report와 같다. */
public final class ModerationDtos {

    public static final String REPORT_STATES = "open|dismissed|actioned";
    public static final String REPORT_DECISIONS = "dismissed|actioned";

    private ModerationDtos() {
    }

    /** ManagedPost = PostSummary의 필드 + hidden(평면 JSON). */
    public record ManagedPost(String id, String board, String title, String excerpt, Author author, String imageUrl,
            String createdAt, int likeCount, int commentCount, String catalogSlug, boolean hidden) {

        public static ManagedPost of(PostSummary s, boolean hidden) {
            return new ManagedPost(s.id(), s.board(), s.title(), s.excerpt(), s.author(), s.imageUrl(),
                    s.createdAt(), s.likeCount(), s.commentCount(), s.catalogSlug(), hidden);
        }
    }

    public record AdminReport(String id, String postId, String postTitle, String reason, String createdAt,
            String state) {
    }

    public record ReportSnapshot(String title, String body, String imageMediaId, RecipeView recipe, String capturedAt) {
    }

    public record AdminReportDetail(String id, String postId, String reason, String state, String createdAt,
            String handledAt, String postStatus, String currentTitle, String snapshotStatus, ReportSnapshot snapshot) {
    }

    public record HiddenInput(@NotNull(message = "숨김 여부를 보내 주세요.") Boolean hidden) {
    }

    public record ReportStateInput(
            @NotNull(message = "신고 상태를 보내 주세요.")
            @Pattern(regexp = REPORT_DECISIONS, message = "처리 결과는 dismissed 또는 actioned만 보낼 수 있어요.")
            String state) {
    }

    /** 새 게시판. key는 주소에 쓰이는 영문 키, kind는 recipe(레시피) · general(일반 글). */
    public record BoardCreateInput(
            @NotBlank(message = "게시판 주소 키를 입력해 주세요.")
            @Pattern(regexp = Board.KEY_PATTERN,
                    message = "주소 키는 영문 소문자로 시작하고 소문자 · 숫자 · 하이픈으로 2~20자여야 해요.")
            String key,
            @NotBlank(message = "게시판 종류를 골라 주세요.")
            String kind,
            @NotBlank(message = "게시판 이름을 입력해 주세요.")
            @Size(max = 40, message = "게시판 이름은 40자 이하로 입력해 주세요.")
            String name,
            @Size(max = 160, message = "게시판 설명은 160자 이하로 입력해 주세요.")
            String description) {
    }

    public record BoardInput(
            @NotBlank(message = "게시판 이름을 입력해 주세요.")
            @Size(max = 40, message = "게시판 이름은 40자 이하로 입력해 주세요.")
            String name,
            @Size(max = 160, message = "게시판 설명은 160자 이하로 입력해 주세요.")
            String description,
            @NotNull(message = "게시판 사용 여부를 보내 주세요.")
            Boolean enabled) {

        public BoardInput {
            name = name == null ? null : name.strip();
            description = description == null ? "" : description.strip();
        }
    }
}
