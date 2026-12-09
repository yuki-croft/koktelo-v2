package com.koktelo.catalog.service;

import com.koktelo.catalog.dto.CatalogDtos.CatalogFilters;
import com.koktelo.catalog.repository.CocktailCategoryRepository;
import com.koktelo.catalog.repository.IngredientCategoryRepository;
import com.koktelo.common.config.CacheConfig;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** GET /meta/filters: 칵테일 분류와 재료 분류(9개). */
@Service
@Transactional(readOnly = true)
public class CatalogMetaService {

    private final CocktailCategoryRepository cocktailCategoryRepository;
    private final IngredientCategoryRepository ingredientCategoryRepository;

    public CatalogMetaService(
            CocktailCategoryRepository cocktailCategoryRepository,
            IngredientCategoryRepository ingredientCategoryRepository) {
        this.cocktailCategoryRepository = cocktailCategoryRepository;
        this.ingredientCategoryRepository = ingredientCategoryRepository;
    }

    /** 분류는 마이그레이션으로만 바뀐다(1-Pager 034). */
    @Cacheable(CacheConfig.CATALOG_FILTERS)
    public CatalogFilters filters() {
        return new CatalogFilters(
                cocktailCategoryRepository.findAllByOrderBySortOrderAsc().stream()
                        .map(CatalogMapper::taxonomy).toList(),
                ingredientCategoryRepository.findAllByOrderBySortOrderAsc().stream()
                        .map(CatalogMapper::taxonomy).toList());
    }
}
