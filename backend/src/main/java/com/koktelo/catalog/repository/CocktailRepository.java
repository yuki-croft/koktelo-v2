package com.koktelo.catalog.repository;

import com.koktelo.catalog.domain.Cocktail;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface CocktailRepository extends JpaRepository<Cocktail, Long>, JpaSpecificationExecutor<Cocktail> {

    /** 상세 화면용: 분류 · 재료 · 재료 분류를 한 번에 읽는다. */
    @EntityGraph(attributePaths = {"category", "ingredients", "ingredients.ingredient",
        "ingredients.ingredient.category"})
    Optional<Cocktail> findBySlug(String slug);
}
