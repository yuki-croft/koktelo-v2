package com.koktelo.catalog.service;

import java.util.Arrays;
import java.util.List;
import java.util.regex.Pattern;

/**
 * DB의 조주법 문단을 계약의 instructions: string[]로 나눈다.
 * 문장 끝(. ! ?) 뒤 공백이나 줄바꿈에서 자른다. '1.5' 같은 소수점은 뒤에 공백이 없어 자르지 않는다.
 */
public final class InstructionSplitter {

    private static final Pattern STEP_BOUNDARY = Pattern.compile("(?<=[.!?])\\s+|\\R+");

    private InstructionSplitter() {
    }

    public static List<String> split(String instructions) {
        if (instructions == null || instructions.isBlank()) {
            return List.of();
        }
        return Arrays.stream(STEP_BOUNDARY.split(instructions.strip()))
                .map(String::strip)
                .filter(step -> !step.isEmpty())
                .toList();
    }
}
