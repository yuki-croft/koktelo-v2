package com.koktelo.catalog.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.catalog.dto.CatalogDtos.CatalogFilters;
import com.koktelo.catalog.dto.CatalogDtos.CocktailDetail;
import com.koktelo.catalog.dto.CatalogDtos.CocktailSummary;
import com.koktelo.catalog.dto.CatalogDtos.IngredientItem;
import com.koktelo.catalog.service.CatalogMetaService;
import com.koktelo.catalog.service.CocktailQueryService;
import com.koktelo.catalog.service.IngredientQueryService;
import com.koktelo.common.web.PageResponse;
import com.koktelo.favorite.service.FavoriteService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Set;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
    private final FavoriteService favoriteService;

    public CatalogController(
            CatalogMetaService metaService,
            CocktailQueryService cocktailService,
            IngredientQueryService ingredientService,
            FavoriteService favoriteService) {
        this.metaService = metaService;
        this.cocktailService = cocktailService;
        this.ingredientService = ingredientService;
        this.favoriteService = favoriteService;
    }

    @GetMapping("/meta/filters")
    public CatalogFilters filters() {
        return metaService.filters();
    }

    /**
     * 로그인(Bearer)이면 isFavorite를 채운다. 사용자별 응답이지만 캐시 헤더는 직접 쓰지 않는다:
     * Spring Security 기본값(no-cache, no-store, max-age=0, must-revalidate)이 이미 저장을 막고,
     * 직접 쓰면 그 기본값을 덮어써 더 약해진다(회귀 테스트: CatalogControllerTest).
     */
    @GetMapping("/cocktails")
    public ResponseEntity<PageResponse<CocktailSummary>> cocktails(
            @Valid @ModelAttribute CocktailSearchRequest request, @AuthenticationPrincipal AuthenticatedUser viewer) {
        PageResponse<CocktailSummary> page =
                cocktailService.search(request.toCondition(), request.pageOrDefault(), request.sizeOrDefault());
        if (viewer == null) {
            return ResponseEntity.ok(page);
        }
        Set<String> favorites = favoriteService.favoriteSlugs(
                viewer.getId(), page.items().stream().map(CocktailSummary::slug).toList());
        List<CocktailSummary> items = page.items().stream()
                .map(item -> item.withFavorite(favorites.contains(item.slug()))).toList();
        return ResponseEntity.ok(
                new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages()));
    }

    @GetMapping("/cocktails/{slug}")
    public ResponseEntity<CocktailDetail> cocktail(
            @PathVariable String slug, @AuthenticationPrincipal AuthenticatedUser viewer) {
        CocktailDetail detail = cocktailService.detail(slug);
        if (viewer == null) {
            return ResponseEntity.ok(detail);
        }
        boolean favorite = !favoriteService.favoriteSlugs(viewer.getId(), List.of(slug)).isEmpty();
        return ResponseEntity.ok(detail.withFavorite(favorite));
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
