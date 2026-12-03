package com.koktelo.catalog.web;

import com.koktelo.common.web.PageDefaults;
import com.koktelo.catalog.domain.CocktailSource;
import com.koktelo.catalog.service.CocktailSearchCondition;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** GET /cocktails 쿼리. 값이 없으면 null로 들어오고, 기본값은 아래 메서드에서 정한다. */
public record CocktailSearchRequest(
        @Pattern(regexp = "official|community", message = "source는 official 또는 community여야 해요.")
        String source,
        @Size(max = 100, message = "검색어는 100자 이하로 입력해 주세요.")
        String q,
        @Size(max = 80, message = "카테고리 값이 너무 길어요.")
        String category,
        @DecimalMin(value = "0", message = "도수는 0 이상이어야 해요.")
        @DecimalMax(value = "100", message = "도수는 100 이하여야 해요.")
        BigDecimal abvMin,
        @DecimalMin(value = "0", message = "도수는 0 이상이어야 해요.")
        @DecimalMax(value = "100", message = "도수는 100 이하여야 해요.")
        BigDecimal abvMax,
        @DecimalMin(value = "0", message = "도수는 0 이상이어야 해요.")
        @DecimalMax(value = "100", message = "도수는 100 이하여야 해요.")
        BigDecimal abvMinExclusive,
        @DecimalMin(value = "0", message = "도수는 0 이상이어야 해요.")
        @DecimalMax(value = "100", message = "도수는 100 이하여야 해요.")
        BigDecimal abvMaxExclusive,
        @Min(value = 0, message = "page는 0 이상이어야 해요.")
        Integer page,
        @Min(value = 1, message = "size는 1 이상이어야 해요.")
        @Max(value = PageDefaults.MAX_SIZE, message = "size는 100 이하여야 해요.")
        Integer size) {

    public CocktailSearchCondition toCondition() {
        CocktailSource cocktailSource = source == null ? CocktailSource.OFFICIAL : CocktailSource.fromValue(source);
        return new CocktailSearchCondition(
                cocktailSource, q, category, abvMin, abvMax, abvMinExclusive, abvMaxExclusive);
    }

    public int pageOrDefault() {
        return page == null ? 0 : page;
    }

    public int sizeOrDefault() {
        return size == null ? PageDefaults.SIZE : size;
    }
}
