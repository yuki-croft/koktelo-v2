package com.koktelo.catalog.repository;

import com.koktelo.catalog.domain.CocktailCategory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CocktailCategoryRepository extends JpaRepository<CocktailCategory, Long> {

    List<CocktailCategory> findAllByOrderBySortOrderAsc();
}
