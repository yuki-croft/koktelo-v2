package com.koktelo.catalog.domain;

import java.util.Arrays;

/** cocktails.source 값. DB와 API에는 소문자 문자열(official, community)로 쓴다. */
public enum CocktailSource {
    OFFICIAL("official"),
    COMMUNITY("community");

    private final String value;

    CocktailSource(String value) {
        this.value = value;
    }

    public String value() {
        return value;
    }

    public static CocktailSource fromValue(String value) {
        return Arrays.stream(values())
                .filter(source -> source.value.equals(value))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("알 수 없는 source: " + value));
    }
}
