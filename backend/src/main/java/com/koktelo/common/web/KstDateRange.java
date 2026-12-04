package com.koktelo.common.web;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * 관리자 기간 필터(from · to = YYYY-MM-DD, 한국 시간 기준, 양 끝 날짜 포함). [start, end) 반열린 구간으로 바꾼다.
 * 비어 있는 쪽은 null(제한 없음). 계약 PENDING_3(시간대 · 경계)을 이렇게 정한다(1-Pager 012).
 */
public record KstDateRange(Instant start, Instant end) {

    public static final ZoneId KST = ZoneId.of("Asia/Seoul");

    public static KstDateRange of(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new ApiException(ErrorCode.DATE_RANGE_INVALID);
        }
        return new KstDateRange(
                from == null ? null : from.atStartOfDay(KST).toInstant(),
                to == null ? null : to.plusDays(1).atStartOfDay(KST).toInstant());
    }
}
