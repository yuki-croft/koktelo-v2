package com.koktelo.catalog.service;

import com.koktelo.catalog.domain.CocktailSource;
import java.math.BigDecimal;

/**
 * 도감 목록 검색 조건. 값 검증은 웹 계층(요청 DTO)에서 끝난 상태로 들어온다.
 * Min · Max는 경계 포함, MinExclusive · MaxExclusive는 경계 제외다(계약 abv_rules).
 */
public record CocktailSearchCondition(
        CocktailSource source,
        String keyword,
        String categorySlug,
        BigDecimal abvMin,
        BigDecimal abvMax,
        BigDecimal abvMinExclusive,
        BigDecimal abvMaxExclusive) {
}
