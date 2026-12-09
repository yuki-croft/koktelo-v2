package com.koktelo.catalog.service;

import com.koktelo.catalog.domain.Ingredient;
import com.koktelo.catalog.dto.CatalogDtos.IngredientItem;
import com.koktelo.catalog.repository.IngredientRepository;
import com.koktelo.catalog.repository.IngredientSpecifications;
import com.koktelo.common.config.CacheConfig;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import java.util.ArrayList;
import java.util.List;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 재료 진열장 · 재료 상세 · 레시피 편집기의 재료 검색. 재료는 마이그레이션으로만 바뀌므로 결과를 캐시한다(1-Pager 034). */
@Service
@Transactional(readOnly = true)
public class IngredientQueryService {

    private static final Sort LIST_ORDER = Sort.by("nameKo").and(Sort.by("id"));
    private final IngredientRepository ingredientRepository;

    public IngredientQueryService(IngredientRepository ingredientRepository) {
        this.ingredientRepository = ingredientRepository;
    }

    @Cacheable(CacheConfig.INGREDIENT_SEARCH)
    public PageResponse<IngredientItem> search(String keyword, String categorySlug, int page, int size) {
        List<Specification<Ingredient>> specifications = new ArrayList<>();
        if (keyword != null && !keyword.isBlank()) {
            specifications.add(IngredientSpecifications.nameContains(keyword));
        }
        if (categorySlug != null && !categorySlug.isBlank()) {
            specifications.add(IngredientSpecifications.inCategory(categorySlug));
        }
        PageRequest pageRequest = PageRequest.of(page, size, LIST_ORDER);
        return PageResponse.from(ingredientRepository.findAll(Specification.allOf(specifications), pageRequest),
                CatalogMapper::ingredient);
    }

    @Cacheable(CacheConfig.INGREDIENT_DETAIL)
    public IngredientItem detail(String slug) {
        return ingredientRepository.findBySlug(slug)
                .map(CatalogMapper::ingredient)
                .orElseThrow(() -> new ApiException(ErrorCode.INGREDIENT_NOT_FOUND));
    }
}
