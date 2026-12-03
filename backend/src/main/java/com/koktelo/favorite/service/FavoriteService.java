package com.koktelo.favorite.service;

import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.favorite.dto.FavoriteSummary;
import com.koktelo.favorite.repository.FavoriteStore;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 즐겨찾기(1-Pager 004). PUT · DELETE는 멱등이고, 대상은 공식 칵테일뿐이다.
 * 유저 레시피 즐겨찾기(PUT · DELETE /me/favorites/recipes/:id)는 커뮤니티 기능에서 추가한다.
 */
@Service
@Transactional
public class FavoriteService {

    private final FavoriteStore store;
    private final CocktailRepository cocktailRepository;

    public FavoriteService(FavoriteStore store, CocktailRepository cocktailRepository) {
        this.store = store;
        this.cocktailRepository = cocktailRepository;
    }

    public void addCocktail(Long userId, String slug) {
        store.addCocktail(userId, officialCocktailId(slug));
    }

    public void removeCocktail(Long userId, String slug) {
        store.removeCocktail(userId, officialCocktailId(slug));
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
