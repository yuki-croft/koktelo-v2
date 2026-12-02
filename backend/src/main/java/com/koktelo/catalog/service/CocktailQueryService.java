package com.koktelo.catalog.service;

import com.koktelo.catalog.domain.Cocktail;
import com.koktelo.catalog.dto.CatalogDtos.CocktailDetail;
import com.koktelo.catalog.dto.CatalogDtos.CocktailSummary;
import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.catalog.repository.CocktailSpecifications;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 도감 목록 · 상세 조회. */
@Service
@Transactional(readOnly = true)
public class CocktailQueryService {

    private static final Sort LIST_ORDER = Sort.by("nameKo").and(Sort.by("id"));
    private final CocktailRepository cocktailRepository;

    public CocktailQueryService(CocktailRepository cocktailRepository) {
        this.cocktailRepository = cocktailRepository;
    }

    public PageResponse<CocktailSummary> search(CocktailSearchCondition condition, int page, int size) {
        PageRequest pageRequest = PageRequest.of(page, size, LIST_ORDER);
        return PageResponse.from(cocktailRepository.findAll(toSpecification(condition), pageRequest),
                CatalogMapper::summary);
    }

    public CocktailDetail detail(String slug) {
        Cocktail cocktail = cocktailRepository.findBySlug(slug)
                .orElseThrow(() -> new ApiException(ErrorCode.COCKTAIL_NOT_FOUND));
        return CatalogMapper.detail(cocktail);
    }

    static Specification<Cocktail> toSpecification(CocktailSearchCondition condition) {
        List<Specification<Cocktail>> specifications = new ArrayList<>();
        specifications.add(CocktailSpecifications.hasSource(condition.source()));
        if (hasText(condition.keyword())) {
            specifications.add(CocktailSpecifications.nameOrIngredientContains(condition.keyword()));
        }
        if (hasText(condition.categorySlug())) {
            specifications.add(CocktailSpecifications.inCategory(condition.categorySlug()));
        }
        if (condition.abvMin() != null) {
            specifications.add(CocktailSpecifications.abvAtLeast(condition.abvMin(), false));
        }
        if (condition.abvMinExclusive() != null) {
            specifications.add(CocktailSpecifications.abvAtLeast(condition.abvMinExclusive(), true));
        }
        if (condition.abvMax() != null) {
            specifications.add(CocktailSpecifications.abvAtMost(condition.abvMax(), false));
        }
        if (condition.abvMaxExclusive() != null) {
            specifications.add(CocktailSpecifications.abvAtMost(condition.abvMaxExclusive(), true));
        }
        return Specification.allOf(specifications);
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
