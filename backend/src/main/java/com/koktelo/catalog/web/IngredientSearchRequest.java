package com.koktelo.catalog.web;

import com.koktelo.common.web.PageDefaults;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/** GET /ingredients 쿼리. */
public record IngredientSearchRequest(
        @Size(max = 100, message = "검색어는 100자 이하로 입력해 주세요.")
        String q,
        @Size(max = 80, message = "카테고리 값이 너무 길어요.")
        String category,
        @Min(value = 0, message = "page는 0 이상이어야 해요.")
        Integer page,
        @Min(value = 1, message = "size는 1 이상이어야 해요.")
        @Max(value = PageDefaults.MAX_SIZE, message = "size는 100 이하여야 해요.")
        Integer size) {

    public int pageOrDefault() {
        return page == null ? 0 : page;
    }

    public int sizeOrDefault() {
        return size == null ? PageDefaults.SIZE : size;
    }
}
