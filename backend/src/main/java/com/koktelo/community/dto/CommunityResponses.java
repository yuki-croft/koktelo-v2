package com.koktelo.community.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

/** 커뮤니티 응답 DTO. 이름 · null 여부는 frontend/src/shared/api/types.ts와 같다. id는 문자열이다. */
public final class CommunityResponses {

    private CommunityResponses() {
    }

    /** ManagedBoard { key, name, description, enabled } */
    public record BoardResponse(String key, String name, String description, boolean enabled) {
    }

    /** Author { id, nickname } */
    public record Author(String id, String nickname) {
    }

    /** PostSummary. imageUrl은 업로드 이미지 경로(/api/v1/media/{id}), 없으면 null이다(1-Pager 015). */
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

    /** 읽기용 레시피. ingredientName은 표시용이고 식별자는 ingredientSlug다. */
    public record RecipeView(
            String name, String categorySlug, Double abv, List<RecipeLineView> ingredients, List<String> instructions) {
    }

    public record RecipeLineView(String ingredientSlug, double amount, String unit, String ingredientName) {
    }

    /** POST · PATCH /posts의 응답 { id } */
    public record IdResponse(String id) {
    }
}
