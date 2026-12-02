package com.koktelo.catalog.web;

import com.koktelo.catalog.dto.CatalogDtos.CatalogFilters;
import com.koktelo.catalog.dto.CatalogDtos.CocktailDetail;
import com.koktelo.catalog.dto.CatalogDtos.CocktailSummary;
import com.koktelo.catalog.dto.CatalogDtos.IngredientItem;
import com.koktelo.catalog.service.CatalogMetaService;
import com.koktelo.catalog.service.CocktailQueryService;
import com.koktelo.catalog.service.IngredientQueryService;
import com.koktelo.common.web.PageResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 도감 · 재료 조회 API (계약 SECTION CATALOG_INGREDIENTS, 모두 PUBLIC). */
@RestController
@RequestMapping("/api/v1")
public class CatalogController {

    private final CatalogMetaService metaService;
    private final CocktailQueryService cocktailService;
    private final IngredientQueryService ingredientService;

    public CatalogController(
            CatalogMetaService metaService,
            CocktailQueryService cocktailService,
            IngredientQueryService ingredientService) {
        this.metaService = metaService;
        this.cocktailService = cocktailService;
        this.ingredientService = ingredientService;
    }

    @GetMapping("/meta/filters")
    public CatalogFilters filters() {
        return metaService.filters();
    }

    @GetMapping("/cocktails")
    public PageResponse<CocktailSummary> cocktails(@Valid @ModelAttribute CocktailSearchRequest request) {
        return cocktailService.search(request.toCondition(), request.pageOrDefault(), request.sizeOrDefault());
    }

    @GetMapping("/cocktails/{slug}")
    public CocktailDetail cocktail(@PathVariable String slug) {
        return cocktailService.detail(slug);
    }

    @GetMapping("/ingredients")
    public PageResponse<IngredientItem> ingredients(@Valid @ModelAttribute IngredientSearchRequest request) {
        return ingredientService.search(
                request.q(), request.category(), request.pageOrDefault(), request.sizeOrDefault());
    }

    @GetMapping("/ingredients/{slug}")
    public IngredientItem ingredient(@PathVariable String slug) {
        return ingredientService.detail(slug);
    }
}
