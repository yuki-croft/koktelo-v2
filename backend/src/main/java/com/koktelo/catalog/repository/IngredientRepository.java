package com.koktelo.catalog.repository;

import com.koktelo.catalog.domain.Ingredient;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface IngredientRepository extends JpaRepository<Ingredient, Long>, JpaSpecificationExecutor<Ingredient> {

    @EntityGraph(attributePaths = "category")
    Optional<Ingredient> findBySlug(String slug);
}
