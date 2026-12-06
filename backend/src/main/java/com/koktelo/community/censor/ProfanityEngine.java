package com.koktelo.community.censor;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 규칙 기반 욕설 가리기(1-Pager 022 §2). 정규화한 글에서 사전 단어를 찾고(허용 목록 안은 제외),
 * 영문 토막은 두벌식 한글로 바꿔 한국어 사전과도 비교한다. 찾은 원문 위치를 같은 길이의 *로 바꾼다.
 */
final class ProfanityEngine {

    private static final Pattern LATIN_RUN = Pattern.compile("[A-Za-z]{2,}");
    private static final char MASK = '*';

    private final List<String> words;
    private final List<String> korean;
    /** 허용 목록을 두 정규화 패스(글자만 · leet)와 같은 방식으로 바꿔 둔 것 */
    private final List<String> allowed;
    private final List<String> allowedLeet;

    ProfanityEngine(List<String> korean, List<String> english, List<String> allowed) {
        // 자판 변환 비교에는 완성 음절 단어만 쓴다: 영어 단어도 자모로 바뀌어 초성 줄임말(ㅁㅊ = "ac")에 걸리기 때문
        this.korean = korean.stream().filter(ProfanityEngine::syllablesOnly).toList();
        this.allowed = normalizeAll(allowed, false);
        this.allowedLeet = normalizeAll(allowed, true);
        List<String> all = new ArrayList<>(korean);
        all.addAll(english);
        this.words = List.copyOf(all);
    }

    String mask(String text) {
        if (text == null || text.isEmpty()) {
            return text;
        }
        boolean[] hit = new boolean[text.length()];
        boolean found = scan(NormalizedText.of(text, false), allowed, hit);
        found |= scan(NormalizedText.of(text, true), allowedLeet, hit);
        found |= scanKeyboard(text, hit);
        return found ? apply(text, hit) : text;
    }

    boolean contains(String text) {
        return text != null && !mask(text).equals(text);
    }

    /** AI가 찾은 표현이 허용 목록(공식 칵테일 · 재료 이름 등) 안의 말이면 true — 가리지 않는다. */
    boolean protects(String word) {
        String normalized = NormalizedText.of(word, false).text.strip();
        return !normalized.isEmpty() && allowed.stream().anyMatch(term -> term.contains(normalized));
    }

    /** 띄어 쓴 이름은 붙여 쓴 꼴도 함께 허용한다(Fuzzy Asshole · fuzzy-asshole · FuzzyAsshole). */
    private static List<String> normalizeAll(List<String> terms, boolean leet) {
        return terms.stream().map(term -> NormalizedText.of(term, leet).text.strip())
                .flatMap(term -> java.util.stream.Stream.of(term, term.replace(" ", "")))
                .filter(term -> !term.isEmpty()).distinct().toList();
    }

    private boolean scan(NormalizedText normalized, List<String> allowTerms, boolean[] hit) {
        boolean[] allow = spans(normalized.text, allowTerms);
        boolean found = false;
        for (String word : words) {
            for (int at = normalized.text.indexOf(word); at >= 0; at = normalized.text.indexOf(word, at + 1)) {
                if (!covered(allow, at, word.length())) {
                    markOriginal(normalized, at, at + word.length(), hit);
                    found = true;
                }
            }
        }
        return found;
    }

    /** 영문 토막(2글자 이상)을 한글로 바꿔 한국어 사전에 걸리면 토막 전체를 가린다(tlqkf). */
    private boolean scanKeyboard(String text, boolean[] hit) {
        boolean found = false;
        Matcher run = LATIN_RUN.matcher(text);
        while (run.find()) {
            String hangul = KeyboardHangul.toHangul(run.group());
            if (hangul != null && containsAny(hangul, korean) && !containsAny(hangul, allowed)) {
                for (int i = run.start(); i < run.end(); i++) {
                    hit[i] = true;
                }
                found = true;
            }
        }
        return found;
    }

    private static boolean syllablesOnly(String word) {
        return word.chars().allMatch(c -> c >= '가' && c <= '힣');
    }

    private static boolean[] spans(String text, List<String> terms) {
        boolean[] covered = new boolean[text.length()];
        for (String term : terms) {
            for (int at = text.indexOf(term); at >= 0; at = text.indexOf(term, at + 1)) {
                for (int i = at; i < at + term.length(); i++) {
                    covered[i] = true;
                }
            }
        }
        return covered;
    }

    private static boolean covered(boolean[] allow, int from, int length) {
        for (int i = from; i < from + length; i++) {
            if (!allow[i]) {
                return false;
            }
        }
        return true;
    }

    private static boolean containsAny(String text, List<String> terms) {
        return terms.stream().anyMatch(text::contains);
    }

    private static void markOriginal(NormalizedText normalized, int from, int to, boolean[] hit) {
        for (int i = normalized.start[from]; i < normalized.end[to - 1]; i++) {
            hit[i] = true;
        }
    }

    private static String apply(String text, boolean[] hit) {
        StringBuilder out = new StringBuilder(text.length());
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            out.append(hit[i] && !Character.isWhitespace(c) ? MASK : c);
        }
        return out.toString();
    }
}
