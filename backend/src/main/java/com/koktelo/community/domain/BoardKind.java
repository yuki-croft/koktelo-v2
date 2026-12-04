package com.koktelo.community.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.Arrays;
import java.util.Optional;

/** boards.kind: recipe(레시피 · 도감 등록) · general(일반 글). 1-Pager 017 */
public enum BoardKind {
    RECIPE("recipe"),
    GENERAL("general");

    private final String value;

    BoardKind(String value) {
        this.value = value;
    }

    public String value() {
        return value;
    }

    public static Optional<BoardKind> parse(String value) {
        return Arrays.stream(values()).filter(kind -> kind.value.equals(value)).findFirst();
    }

    @Converter(autoApply = true)
    public static class BoardKindConverter implements AttributeConverter<BoardKind, String> {
        @Override
        public String convertToDatabaseColumn(BoardKind kind) {
            return kind == null ? null : kind.value;
        }

        @Override
        public BoardKind convertToEntityAttribute(String value) {
            return value == null ? null : parse(value).orElseThrow();
        }
    }
}
