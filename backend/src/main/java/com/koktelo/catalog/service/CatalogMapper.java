package com.koktelo.catalog.service;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.domain.CocktailCategory;
import com.koktelo.catalog.domain.CocktailIngredient;
import com.koktelo.catalog.domain.Ingredient;
import com.koktelo.catalog.domain.IngredientCategory;
import com.koktelo.catalog.dto.CatalogDtos.CocktailDetail;
import com.koktelo.catalog.dto.CatalogDtos.CocktailIngredientLine;
import com.koktelo.catalog.dto.CatalogDtos.CocktailSummary;
import com.koktelo.catalog.dto.CatalogDtos.IngredientItem;
import com.koktelo.catalog.dto.CatalogDtos.Taxonomy;
import java.math.BigDecimal;

/** 엔티티 → 응답 DTO 변환. isFavorite는 false로 만들고, 로그인 사용자 기준 값은 CatalogController가 채운다. */
final class CatalogMapper {

    private static final boolean NOT_FAVORITE = false;
    private static final String NO_RECIPE_POST = null;

    private CatalogMapper() {
    }

    static Taxonomy taxonomy(CocktailCategory category) {
        return category == null ? null : new Taxonomy(category.getSlug(), category.getName());
    }

    static Taxonomy taxonomy(IngredientCategory category) {
        return new Taxonomy(category.getSlug(), category.getName());
    }

    static IngredientItem ingredient(Ingredient ingredient) {
        return new IngredientItem(
                ingredient.getSlug(),
                ingredient.getNameKo(),
                ingredient.getNameEn(),
                taxonomy(ingredient.getCategory()),
                ingredient.getImageUrl(),
                ingredient.getDescription());
    }

    static CocktailSummary summary(Cocktail cocktail) {
        return new CocktailSummary(
                cocktail.getSlug(),
                cocktail.getNameKo(),
                cocktail.getNameEn(),
                cocktail.getSource().value(),
                taxonomy(cocktail.getCategory()),
                abv(cocktail.getAbv()),
                cocktail.isAbvEstimated(),
                cocktail.getImageUrl(),
                NOT_FAVORITE);
    }

    static CocktailDetail detail(Cocktail cocktail) {
        return new CocktailDetail(
                cocktail.getSlug(),
                cocktail.getNameKo(),
                cocktail.getNameEn(),
                cocktail.getSource().value(),
                taxonomy(cocktail.getCategory()),
                abv(cocktail.getAbv()),
                cocktail.isAbvEstimated(),
                cocktail.getImageUrl(),
                NOT_FAVORITE,
                cocktail.getDescription(),
                cocktail.getIngredients().stream().map(CatalogMapper::line).toList(),
                InstructionSplitter.split(cocktail.getInstructionsKo()),
                NO_RECIPE_POST);
    }

    private static CocktailIngredientLine line(CocktailIngredient line) {
        return new CocktailIngredientLine(ingredient(line.getIngredient()), line.getMeasure());
    }

    /** NUMERIC(5,2) → JSON 숫자. 15.40은 15.4로 보낸다(27.00은 27.0이며 프론트에서 27로 읽힌다). */
    private static Double abv(BigDecimal value) {
        return value == null ? null : value.doubleValue();
    }
}
