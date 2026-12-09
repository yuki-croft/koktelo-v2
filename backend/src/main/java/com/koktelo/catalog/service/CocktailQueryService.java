package com.koktelo.catalog.service;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.dto.CatalogDtos.CocktailDetail;
import com.koktelo.catalog.dto.CatalogDtos.CocktailSummary;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.catalog.repository.CocktailSpecifications;
import com.koktelo.common.config.CacheConfig;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.repository.PostRecipeRepository;
import com.koktelo.community.repository.PostRepository;
import java.util.ArrayList;
import java.util.List;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 도감 목록 · 상세 조회. 유저 레시피는 원본 글이 공개일 때만 보이고, 본문은 post_recipes에서 읽는다.
 * 공식 칵테일은 마이그레이션으로만 바뀌므로 캐시하고, 유저 레시피는 글을 숨기거나 지우면 바로 사라져야 하므로
 * 매번 DB에서 읽는다(1-Pager 034).
 */
@Service
@Transactional(readOnly = true)
public class CocktailQueryService {

    private static final Sort LIST_ORDER = Sort.by("nameKo").and(Sort.by("id"));
    private final CocktailRepository cocktailRepository;
    private final PostRepository postRepository;
    private final PostRecipeRepository recipeRepository;

    public CocktailQueryService(CocktailRepository cocktailRepository, PostRepository postRepository,
            PostRecipeRepository recipeRepository) {
        this.cocktailRepository = cocktailRepository;
        this.postRepository = postRepository;
        this.recipeRepository = recipeRepository;
    }

    @Cacheable(cacheNames = CacheConfig.OFFICIAL_COCKTAIL_SEARCH,
            condition = "#condition.source() == T(com.koktelo.catalog.domain.CocktailSource).OFFICIAL")
    public PageResponse<CocktailSummary> search(CocktailSearchCondition condition, int page, int size) {
        PageRequest pageRequest = PageRequest.of(page, size, LIST_ORDER);
        return PageResponse.from(cocktailRepository.findAll(toSpecification(condition), pageRequest),
                CatalogMapper::summary);
    }

    /** 캐시를 먼저 보고, 없으면 읽은 뒤 공식 칵테일일 때만 저장한다. 유저 레시피 slug는 저장되지 않는다. */
    @Cacheable(cacheNames = CacheConfig.OFFICIAL_COCKTAIL_DETAIL, unless = "#result.source() != 'official'")
    public CocktailDetail detail(String slug) {
        Cocktail cocktail = cocktailRepository.findBySlug(slug)
                .orElseThrow(() -> new ApiException(ErrorCode.COCKTAIL_NOT_FOUND));
        if (cocktail.getSource() != CocktailSource.COMMUNITY) {
            return CatalogMapper.detail(cocktail);
        }
        Long postId = cocktail.getRecipePostId();
        PostRecipe recipe = postRepository.findVisible(postId)
                .flatMap(post -> recipeRepository.findDetail(postId))
                .orElseThrow(() -> new ApiException(ErrorCode.COCKTAIL_NOT_FOUND));
        return CatalogMapper.communityDetail(cocktail, recipe);
    }

    static Specification<Cocktail> toSpecification(CocktailSearchCondition condition) {
        List<Specification<Cocktail>> specifications = new ArrayList<>();
        specifications.add(CocktailSpecifications.hasSource(condition.source()));
        if (condition.source() == CocktailSource.COMMUNITY) {
            specifications.add(CocktailSpecifications.communityPostVisible());
        }
        if (hasText(condition.keyword())) {
            specifications.add(CocktailSpecifications.nameOrIngredientContains(condition.keyword()));
        }
        if (hasText(condition.categorySlug())) {
            specifications.add(CocktailSpecifications.inCategory(condition.categorySlug()));
        }
        if (condition.abvMin() != null) {
            specifications.add(CocktailSpecifications.abvAtLeast(condition.abvMin(), false));
        }
        if (condition.abvMinExclusive() != null) {
            specifications.add(CocktailSpecifications.abvAtLeast(condition.abvMinExclusive(), true));
        }
        if (condition.abvMax() != null) {
            specifications.add(CocktailSpecifications.abvAtMost(condition.abvMax(), false));
        }
        if (condition.abvMaxExclusive() != null) {
            specifications.add(CocktailSpecifications.abvAtMost(condition.abvMaxExclusive(), true));
        }
        return Specification.allOf(specifications);
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
