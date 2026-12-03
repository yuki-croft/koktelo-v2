package com.koktelo.catalog.repository;

import com.koktelo.catalog.domain.Ingredient;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface IngredientRepository extends JpaRepository<Ingredient, Long>, JpaSpecificationExecutor<Ingredient> {

    @EntityGraph(attributePaths = "category")
    Optional<Ingredient> findBySlug(String slug);

    /** 레시피 저장용: 여러 slug를 한 번에 해석한다. */
    List<Ingredient> findAllBySlugIn(Collection<String> slugs);
}
