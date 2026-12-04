package com.koktelo.community.service;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.BoardKey;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.media.MediaPaths;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 유저 레시피의 도감 등록과 요약 동기화(1-Pager 005 §2-A).
 * 공개 여부는 따로 저장하지 않는다. 글이 숨겨지거나 삭제되면 도감 조회가 조인 조건으로 걸러 낸다.
 */
@Service
@Transactional
public class CommunityCatalogService {

    private final PostRepository postRepository;
    private final PostRecipeRepository recipeRepository;
    private final CocktailRepository cocktailRepository;

    public CommunityCatalogService(PostRepository postRepository, PostRecipeRepository recipeRepository,
            CocktailRepository cocktailRepository) {
        this.postRepository = postRepository;
        this.recipeRepository = recipeRepository;
        this.cocktailRepository = cocktailRepository;
    }

    public void register(Long userId, Long postId) {
        Post post = postRepository.findVisible(postId).orElseThrow(() -> new ApiException(ErrorCode.POST_NOT_FOUND));
        if (!post.isWrittenBy(userId)) {
            throw new ApiException(ErrorCode.FORBIDDEN);
        }
        PostRecipe recipe = recipeRepository.findById(postId)
                .filter(found -> post.getBoard().getKey() == BoardKey.RECIPES)
                .orElseThrow(() -> new ApiException(ErrorCode.CATALOG_NOT_ELIGIBLE));
        if (cocktailRepository.findByRecipePostId(postId).isPresent()) {
            throw new ApiException(ErrorCode.CATALOG_ALREADY_REGISTERED);
        }
        try {
            cocktailRepository.saveAndFlush(
                    Cocktail.community(postId, recipe.getName(), recipe.getCategory(), recipe.getAbv(),
                            MediaPaths.of(post.getImageMediaId())));
        } catch (DataIntegrityViolationException exception) {
            // 같은 글을 동시에 두 번 등록한 경우. uk_cocktails_recipe_post가 최종 판단이다.
            throw new ApiException(ErrorCode.CATALOG_ALREADY_REGISTERED);
        }
    }

    /** 글 · 레시피를 수정했을 때 등록된 도감 행이 있으면 요약(이미지 포함)을 맞춘다. 호출한 쪽 트랜잭션에 참여한다. */
    public void syncIfRegistered(PostRecipe recipe, Long imageMediaId) {
        cocktailRepository.findByRecipePostId(recipe.getPostId())
                .ifPresent(cocktail -> cocktail.syncSummary(recipe.getName(), recipe.getCategory(), recipe.getAbv(),
                        MediaPaths.of(imageMediaId)));
    }
}
