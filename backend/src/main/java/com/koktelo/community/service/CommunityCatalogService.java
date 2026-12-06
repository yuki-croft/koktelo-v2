package com.koktelo.community.service;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.media.MediaUrls;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 유저 레시피의 도감 등록과 요약 동기화(1-Pager 005 §2-A). 레시피 게시판 글은 쓰는 즉시 등록된다(1-Pager 024).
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
                .filter(found -> post.getBoard().isRecipe())
                .orElseThrow(() -> new ApiException(ErrorCode.CATALOG_NOT_ELIGIBLE));
        if (cocktailRepository.findByRecipePostId(postId).isPresent()) {
            throw new ApiException(ErrorCode.CATALOG_ALREADY_REGISTERED);
        }
        try {
            save(post, recipe);
        } catch (DataIntegrityViolationException exception) {
            // 같은 글을 동시에 두 번 등록한 경우. uk_cocktails_recipe_post가 최종 판단이다.
            throw new ApiException(ErrorCode.CATALOG_ALREADY_REGISTERED);
        }
    }

    /** 레시피 게시판에 새 글을 쓰면 같은 트랜잭션에서 도감에 올린다(1-Pager 024). 이미 있으면 그대로 둔다. */
    public void registerNew(Post post, PostRecipe recipe) {
        if (post.getBoard().isRecipe() && cocktailRepository.findByRecipePostId(post.getId()).isEmpty()) {
            save(post, recipe);
        }
    }

    private void save(Post post, PostRecipe recipe) {
        Cocktail cocktail = Cocktail.community(post.getId(), recipe.getName(), recipe.getCategory(), recipe.getAbv(),
                recipe.isAbvEstimated());
        cocktail.syncImage(MediaUrls.of(post.getImageMediaId()));
        cocktailRepository.saveAndFlush(cocktail);
    }

    /** 레시피를 수정했을 때 등록된 도감 행이 있으면 요약을 맞춘다. 호출한 쪽 트랜잭션에 참여한다. */
    public void syncIfRegistered(PostRecipe recipe) {
        cocktailRepository.findByRecipePostId(recipe.getPostId()).ifPresent(cocktail -> {
            cocktail.syncSummary(recipe.getName(), recipe.getCategory(), recipe.getAbv(), recipe.isAbvEstimated());
            postRepository.findById(recipe.getPostId())
                    .ifPresent(post -> cocktail.syncImage(MediaUrls.of(post.getImageMediaId())));
        });
    }
}
