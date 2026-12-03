package com.koktelo.catalog.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

/**
 * 도감 API 응답 DTO. 필드 이름 · null 여부는 frontend/src/shared/api/types.ts와 같다.
 * 엔티티를 그대로 응답하지 않고 이 record로 바꿔 보낸다.
 */
public final class CatalogDtos {

    private CatalogDtos() {
    }

    /** TaxonomyItem { slug, name } */
    public record Taxonomy(String slug, String name) {
    }

    /** CatalogFilters { categories, ingredientCategories } */
    public record CatalogFilters(List<Taxonomy> categories, List<Taxonomy> ingredientCategories) {
    }

    /** Ingredient { slug, name, nameEn?, category, imageUrl, description } */
    public record IngredientItem(
            String slug, String name, String nameEn, Taxonomy category, String imageUrl, String description) {
    }

    /** CocktailSummary. abvEstimated=true면 재료 도수와 계량으로 계산한 추정값이다. */
    public record CocktailSummary(
            String slug,
            String name,
            String nameEn,
            String source,
            Taxonomy category,
            Double abv,
            boolean abvEstimated,
            String imageUrl,
            @JsonProperty("isFavorite") boolean isFavorite) {

        public CocktailSummary withFavorite(boolean favorite) {
            return new CocktailSummary(slug, name, nameEn, source, category, abv, abvEstimated, imageUrl, favorite);
        }
    }

    /** CocktailDetail = CocktailSummary + description, ingredients, instructions, recipePostId */
    public record CocktailDetail(
            String slug,
            String name,
            String nameEn,
            String source,
            Taxonomy category,
            Double abv,
            boolean abvEstimated,
            String imageUrl,
            @JsonProperty("isFavorite") boolean isFavorite,
            String description,
            List<CocktailIngredientLine> ingredients,
            List<String> instructions,
            String recipePostId) {

        public CocktailDetail withFavorite(boolean favorite) {
            return new CocktailDetail(slug, name, nameEn, source, category, abv, abvEstimated, imageUrl, favorite,
                    description, ingredients, instructions, recipePostId);
        }
    }

    /** CocktailDetail.ingredients의 한 줄 { ingredient, measure } */
    public record CocktailIngredientLine(IngredientItem ingredient, String measure) {
    }
}
