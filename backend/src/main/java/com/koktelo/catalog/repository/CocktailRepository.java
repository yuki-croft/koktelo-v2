package com.koktelo.catalog.repository;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.domain.CocktailSource;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CocktailRepository extends JpaRepository<Cocktail, Long>, JpaSpecificationExecutor<Cocktail> {

    /** 상세 화면용: 분류 · 재료 · 재료 분류를 한 번에 읽는다. */
    @EntityGraph(attributePaths = {"category", "ingredients", "ingredients.ingredient",
        "ingredients.ingredient.category"})
    Optional<Cocktail> findBySlug(String slug);

    /** 유저 레시피 도감 행(원본 글 기준). */
    Optional<Cocktail> findByRecipePostId(Long recipePostId);

    /** 글 목록의 catalogSlug 채우기용. */
    List<Cocktail> findAllByRecipePostIdIn(Collection<Long> recipePostIds);

    /** 즐겨찾기 대상 확인용: 공식 칵테일만(유저 레시피는 원본 글 ID로 즐겨찾기한다). */
    @Query("select c.id from Cocktail c where c.slug = :slug and c.source = :source")
    Optional<Long> findIdBySlugAndSource(@Param("slug") String slug, @Param("source") CocktailSource source);
}
