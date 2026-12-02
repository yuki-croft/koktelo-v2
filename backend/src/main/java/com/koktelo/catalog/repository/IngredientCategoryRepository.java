package com.koktelo.catalog.repository;

import com.koktelo.catalog.domain.IngredientCategory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IngredientCategoryRepository extends JpaRepository<IngredientCategory, Long> {

    List<IngredientCategory> findAllByOrderBySortOrderAsc();
}
