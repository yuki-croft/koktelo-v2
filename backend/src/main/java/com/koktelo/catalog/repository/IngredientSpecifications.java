package com.koktelo.catalog.repository;

import com.koktelo.catalog.domain.Ingredient;
import org.springframework.data.jpa.domain.Specification;

/** 재료 목록 조건. 이름 검색과 분류 필터만 제공한다(계약 scope: 재료는 탐색 · 검색 · 분류). */
public final class IngredientSpecifications {

    private IngredientSpecifications() {
    }

    public static Specification<Ingredient> nameContains(String keyword) {
        String pattern = LikePattern.contains(keyword);
        return (root, query, cb) -> cb.or(
                CocktailSpecifications.like(cb, root.get("nameKo"), pattern),
                CocktailSpecifications.like(cb, root.get("nameEn"), pattern));
    }

    public static Specification<Ingredient> inCategory(String categorySlug) {
        return (root, query, cb) -> cb.equal(root.get("category").get("slug"), categorySlug);
    }
}
