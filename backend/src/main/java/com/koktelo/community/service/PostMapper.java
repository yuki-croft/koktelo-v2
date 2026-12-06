package com.koktelo.community.service;

import com.koktelo.media.MediaUrls;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.domain.RecipeLine;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.community.dto.CommunityResponses.PostDetail;
import com.koktelo.community.dto.CommunityResponses.PostSummary;
import com.koktelo.community.dto.CommunityResponses.RecipeLineView;
import com.koktelo.community.dto.CommunityResponses.RecipeView;

/** 엔티티 → 응답 DTO. 이미지 URL은 미디어 저장소가 정해질 때까지 null이다(1-Pager 005 §2-C). */
final class PostMapper {

    static final int EXCERPT_CODE_POINTS = 140;

    private PostMapper() {
    }

    static PostSummary summary(Post post, String catalogSlug) {
        return new PostSummary(
                String.valueOf(post.getId()),
                post.getBoard().getKey(),
                post.getTitle(),
                excerpt(post.getBody()),
                author(post),
                MediaUrls.of(post.getImageMediaId()),
                post.getCreatedAt().toString(),
                post.getLikeCount(),
                post.getCommentCount(),
                catalogSlug);
    }

    static PostDetail detail(Post post, PostRecipe recipe, String catalogSlug, ViewerState viewer) {
        PostSummary s = summary(post, catalogSlug);
        Long mediaId = post.getImageMediaId();
        return new PostDetail(s.id(), s.board(), s.title(), s.excerpt(), s.author(), s.imageUrl(), s.createdAt(),
                s.likeCount(), s.commentCount(), s.catalogSlug(), post.getBody(),
                viewer.liked(), viewer.recipeFavorite(), viewer.canEdit(), viewer.canRegister(),
                mediaId == null ? null : String.valueOf(mediaId),
                recipe == null ? null : recipe(recipe));
    }

    static RecipeView recipe(PostRecipe recipe) {
        return new RecipeView(
                recipe.getName(),
                recipe.getCategory().getSlug(),
                recipe.getAbv() == null ? null : recipe.getAbv().doubleValue(),
                recipe.isAbvEstimated(),
                recipe.isAbvPending(),
                recipe.getLines().stream().map(PostMapper::line).toList(),
                recipe.steps(),
                recipe.isCensorMasked());
    }

    /** 공백을 한 칸으로 합치고 앞 140자(코드 포인트 기준, 이모지가 반으로 잘리지 않게). */
    static String excerpt(String body) {
        String flat = body.replaceAll("\\s+", " ").strip();
        if (flat.codePointCount(0, flat.length()) <= EXCERPT_CODE_POINTS) {
            return flat;
        }
        return flat.substring(0, flat.offsetByCodePoints(0, EXCERPT_CODE_POINTS));
    }

    private static Author author(Post post) {
        return new Author(String.valueOf(post.getAuthor().getId()), post.getAuthor().getNickname());
    }

    private static RecipeLineView line(RecipeLine line) {
        return new RecipeLineView(line.getIngredient().getSlug(), line.getAmount().doubleValue(), line.getUnit(),
                line.getIngredient().getNameKo());
    }

    /** 상세의 사용자별 값. 비로그인이면 모두 false. */
    record ViewerState(boolean liked, boolean recipeFavorite, boolean canEdit, boolean canRegister) {
        static final ViewerState ANONYMOUS = new ViewerState(false, false, false, false);
    }
}
