package com.koktelo.community.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.koktelo.community.domain.Board;
import java.util.List;

/** 커뮤니티 응답 DTO. 이름 · null 여부는 frontend/src/shared/api/types.ts와 같다. id는 문자열이다. */
public final class CommunityResponses {

    private CommunityResponses() {
    }

    /** ManagedBoard { key, name, description, enabled } */
    public record BoardResponse(String key, String kind, String name, String description, boolean enabled) {

        public static BoardResponse from(Board board) {
            return new BoardResponse(board.getKey(), board.getKind().value(), board.getName(),
                    board.getDescription(), board.isEnabled());
        }
    }

    /** Author { id, nickname } */
    public record Author(String id, String nickname) {
    }

    /** PostSummary. imageUrl은 미디어 저장소가 정해질 때까지 null이다. */
    public record PostSummary(
            String id,
            String board,
            String title,
            String excerpt,
            Author author,
            String imageUrl,
            String createdAt,
            int likeCount,
            int commentCount,
            String catalogSlug) {
    }

    /** PostDetail = PostSummary + body, likedByMe, isRecipeFavorite, canEdit, canRegister, imageMediaId, recipe */
    public record PostDetail(
            String id,
            String board,
            String title,
            String excerpt,
            Author author,
            String imageUrl,
            String createdAt,
            int likeCount,
            int commentCount,
            String catalogSlug,
            String body,
            boolean likedByMe,
            @JsonProperty("isRecipeFavorite") boolean isRecipeFavorite,
            boolean canEdit,
            boolean canRegister,
            String imageMediaId,
            RecipeView recipe) {
    }

    /**
     * 읽기용 레시피. ingredientName은 표시용이고 식별자는 ingredientSlug다.
     * abvEstimated=true면 추정 도수, abvPending=true면 EXAONE이 추정값을 다시 계산하는 중이다(1-Pager 017 · 018).
     * censored=true면 AI가 글 · 레시피에서 욕설을 찾아 가렸다(1-Pager 018).
     */
    public record RecipeView(
            String name, String categorySlug, Double abv, boolean abvEstimated, boolean abvPending,
            List<RecipeLineView> ingredients, List<String> instructions, boolean censored) {
    }

    public record RecipeLineView(String ingredientSlug, double amount, String unit, String ingredientName) {
    }

    /** POST · PATCH /posts의 응답 { id } */
    public record IdResponse(String id) {
    }
}
