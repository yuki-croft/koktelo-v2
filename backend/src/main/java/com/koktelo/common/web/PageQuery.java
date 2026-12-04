package com.koktelo.common.web;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** 목록 API 공통 page · size 쿼리(page ≥ 0, 1 ≤ size ≤ 100, 기본 0 · 20). */
public record PageQuery(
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
