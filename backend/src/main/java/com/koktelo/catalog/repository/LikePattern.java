package com.koktelo.catalog.repository;

import java.util.Locale;

/** 검색어를 LIKE '%…%' 패턴으로 바꾼다. 사용자가 넣은 %, _, \는 글자 그대로 찾도록 이스케이프한다. */
public final class LikePattern {

    public static final char ESCAPE = '\\';

    private LikePattern() {
    }

    public static String contains(String keyword) {
        String escaped = keyword.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
