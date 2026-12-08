package com.koktelo.catalog.repository;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.domain.CocktailIngredient;
import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.domain.Ingredient;
import com.koktelo.community.domain.Post;
import com.koktelo.community.domain.PostRecipe;
import com.koktelo.community.domain.RecipeLine;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.math.BigDecimal;
import org.springframework.data.jpa.domain.Specification;

/**
 * 도감 목록 조건. 값은 모두 JPA 파라미터로 바인딩되어 SQL에 직접 이어 붙지 않는다.
 * 도수 조건은 SQL 비교 특성상 abv가 NULL인 행을 자동으로 제외한다(계약 abv_rules).
 */
public final class CocktailSpecifications {

    private CocktailSpecifications() {
    }

    public static Specification<Cocktail> hasSource(CocktailSource source) {
        return (root, query, cb) -> cb.equal(root.get("source"), source);
    }

    public static Specification<Cocktail> inCategory(String categorySlug) {
        return (root, query, cb) -> cb.equal(root.get("category").get("slug"), categorySlug);
    }

    /** 한글 · 영문 이름 또는 재료 이름에 검색어가 들어 있는 칵테일. */
    public static Specification<Cocktail> nameOrIngredientContains(String keyword) {
        String pattern = LikePattern.contains(keyword);
        return (root, query, cb) -> cb.or(
                like(cb, root.get("nameKo"), pattern),
                like(cb, root.get("nameEn"), pattern),
                cb.exists(ingredientNameMatches(root, query, cb, pattern)),
                cb.exists(recipeIngredientNameMatches(root, query, cb, pattern)));
    }

    /** 유저 레시피는 원본 글이 공개 상태일 때만 보인다(숨김 · 삭제 글 제외, 1-Pager 005 §2-A). */
    public static Specification<Cocktail> communityPostVisible() {
        return (root, query, cb) -> {
            Subquery<Long> visible = query.subquery(Long.class);
            Root<Post> post = visible.from(Post.class);
            return cb.exists(visible.select(post.<Long>get("id")).where(
                    cb.equal(post.get("id"), root.get("recipePostId")),
                    cb.isFalse(post.get("hidden")),
                    cb.isNull(post.get("deletedAt"))));
        };
    }

    public static Specification<Cocktail> abvAtLeast(BigDecimal value, boolean exclusive) {
        return (root, query, cb) -> exclusive
                ? cb.greaterThan(root.<BigDecimal>get("abv"), value)
                : cb.greaterThanOrEqualTo(root.<BigDecimal>get("abv"), value);
    }

    public static Specification<Cocktail> abvAtMost(BigDecimal value, boolean exclusive) {
        return (root, query, cb) -> exclusive
                ? cb.lessThan(root.<BigDecimal>get("abv"), value)
                : cb.lessThanOrEqualTo(root.<BigDecimal>get("abv"), value);
    }

    private static Subquery<Long> ingredientNameMatches(
            Root<Cocktail> cocktail,
            CriteriaQuery<?> query,
            CriteriaBuilder cb,
            String pattern) {
        Subquery<Long> subquery = query.subquery(Long.class);
        Root<CocktailIngredient> line = subquery.from(CocktailIngredient.class);
        Join<CocktailIngredient, Ingredient> ingredient = line.join("ingredient");
        return subquery.select(ingredient.<Long>get("id")).where(
                cb.equal(line.get("cocktail"), cocktail),
                cb.or(like(cb, ingredient.get("nameKo"), pattern), like(cb, ingredient.get("nameEn"), pattern)));
    }

    /** 유저 레시피는 원본 게시글의 레시피 줄을 검색한다. */
    private static Subquery<Long> recipeIngredientNameMatches(
            Root<Cocktail> cocktail, CriteriaQuery<?> query, CriteriaBuilder cb, String pattern) {
        Subquery<Long> subquery = query.subquery(Long.class);
        Root<PostRecipe> recipe = subquery.from(PostRecipe.class);
        Join<PostRecipe, RecipeLine> line = recipe.join("lines");
        Join<RecipeLine, Ingredient> ingredient = line.join("ingredient");
        return subquery.select(recipe.<Long>get("postId")).where(
                cb.equal(recipe.get("postId"), cocktail.get("recipePostId")),
                cb.or(like(cb, ingredient.get("nameKo"), pattern), like(cb, ingredient.get("nameEn"), pattern)));
    }

    static Predicate like(CriteriaBuilder cb, Expression<String> column, String pattern) {
        return cb.like(cb.lower(column), pattern, LikePattern.ESCAPE);
    }
}
