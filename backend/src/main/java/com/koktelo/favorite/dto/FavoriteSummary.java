package com.koktelo.favorite.dto;

/**
 * 계약 FavoriteSummary(유니언). 공통 필드 name · imageUrl,
 * kind=cocktail은 slug, kind=recipe는 postId · catalogSlug(도감 미등록 · 비공개면 null).
 * Jackson은 목록 원소의 실제 타입으로 직렬화하므로 종류별 필드만 JSON에 나간다.
 */
public sealed interface FavoriteSummary permits FavoriteSummary.Cocktail, FavoriteSummary.Recipe {

    static FavoriteSummary cocktail(String slug, String name, String imageUrl) {
        return new Cocktail("cocktail", slug, name, imageUrl);
    }

    static FavoriteSummary recipe(String postId, String name, String imageUrl, String catalogSlug) {
        return new Recipe("recipe", postId, name, imageUrl, catalogSlug);
    }

    record Cocktail(String kind, String slug, String name, String imageUrl) implements FavoriteSummary {
    }

    record Recipe(String kind, String postId, String name, String imageUrl, String catalogSlug)
            implements FavoriteSummary {
    }
}
