package com.koktelo.catalog.service;

import com.koktelo.catalog.dto.CatalogDtos.CatalogFilters;
import com.koktelo.catalog.repository.CocktailCategoryRepository;
import com.koktelo.catalog.repository.IngredientCategoryRepository;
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

    public CatalogFilters filters() {
        return new CatalogFilters(
                cocktailCategoryRepository.findAllByOrderBySortOrderAsc().stream()
                        .map(CatalogMapper::taxonomy).toList(),
                ingredientCategoryRepository.findAllByOrderBySortOrderAsc().stream()
                        .map(CatalogMapper::taxonomy).toList());
    }
}
