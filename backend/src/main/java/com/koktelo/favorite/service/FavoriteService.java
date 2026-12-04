package com.koktelo.favorite.service;

import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.favorite.dto.FavoriteSummary;
import com.koktelo.favorite.repository.FavoriteStore;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 즐겨찾기(1-Pager 004 · 006). PUT · DELETE는 멱등이다.
 * 공식 칵테일은 slug로, 유저 레시피는 원본 글 ID로 즐겨찾기한다(도감 등록 여부와 독립, 계약).
 */
@Service
@Transactional
public class FavoriteService {

    private final FavoriteStore store;
    private final CocktailRepository cocktailRepository;
    private final PostRepository postRepository;
    private final PostRecipeRepository recipeRepository;

    public FavoriteService(FavoriteStore store, CocktailRepository cocktailRepository, PostRepository postRepository,
            PostRecipeRepository recipeRepository) {
        this.store = store;
        this.cocktailRepository = cocktailRepository;
        this.postRepository = postRepository;
        this.recipeRepository = recipeRepository;
    }

    public void addCocktail(Long userId, String slug) {
        store.addCocktail(userId, officialCocktailId(slug));
    }

    public void removeCocktail(Long userId, String slug) {
        store.removeCocktail(userId, officialCocktailId(slug));
    }

    /** 공개 글이고 레시피가 있어야 한다(숨김 · 삭제 404, 레시피 없음 400). */
    public void addRecipe(Long userId, Long postId) {
        if (postRepository.findVisible(postId).isEmpty()) {
            throw new ApiException(ErrorCode.POST_NOT_FOUND);
        }
        if (!recipeRepository.existsById(postId)) {
            throw new ApiException(ErrorCode.NOT_RECIPE_POST);
        }
        store.addRecipe(userId, postId);
    }

    /** 해제는 글 상태와 관계없이 된다(사라진 글도 목록에서 정리할 수 있게, 1-Pager 006 §3). */
    public void removeRecipe(Long userId, Long postId) {
        store.removeRecipe(userId, postId);
    }

    @Transactional(readOnly = true)
    public PageResponse<FavoriteSummary> list(Long userId, int page, int size) {
        long total = store.count(userId);
        List<FavoriteSummary> items = total == 0 ? List.of() : store.page(userId, (long) page * size, size);
        int totalPages = (int) ((total + size - 1) / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }

    /** 도감 목록 · 상세의 isFavorite 계산용(1-Pager 004 B1). 비로그인(userId=null)이면 빈 집합. */
    @Transactional(readOnly = true)
    public Set<String> favoriteSlugs(Long userId, Collection<String> slugs) {
        return userId == null || slugs.isEmpty() ? Set.of() : store.favoriteCocktailSlugs(userId, slugs);
    }

    private Long officialCocktailId(String slug) {
        return cocktailRepository.findIdBySlugAndSource(slug, CocktailSource.OFFICIAL)
                .orElseThrow(() -> new ApiException(ErrorCode.COCKTAIL_NOT_FOUND));
    }
}
