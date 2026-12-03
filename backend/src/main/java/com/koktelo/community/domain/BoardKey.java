package com.koktelo.community.domain;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.Arrays;

/** boards.key 값(계약 Board = 'recipes' | 'questions'). */
public enum BoardKey {
    RECIPES("recipes"),
    QUESTIONS("questions");

    private final String value;

    BoardKey(String value) {
        this.value = value;
    }

    public String value() {
        return value;
    }

    public static BoardKey fromValue(String value) {
        return Arrays.stream(values())
                .filter(key -> key.value.equals(value))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("알 수 없는 게시판: " + value));
    }

    @Converter(autoApply = true)
    public static class BoardKeyConverter implements AttributeConverter<BoardKey, String> {
        @Override
        public String convertToDatabaseColumn(BoardKey key) {
            return key == null ? null : key.value;
        }

        @Override
        public BoardKey convertToEntityAttribute(String value) {
            return value == null ? null : fromValue(value);
        }
    }
}
