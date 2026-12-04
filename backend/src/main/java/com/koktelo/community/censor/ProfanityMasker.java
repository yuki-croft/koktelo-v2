package com.koktelo.community.censor;

import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * AI가 찾은 욕설을 글에서 같은 길이의 *로 가린다(1-Pager 018). 글자 수가 그대로라 길이 제약을 넘지 않는다.
 * AI가 지어낸 말이나 한 글자(조사 · 흔한 글자)는 무시한다 — 글에 실제로 있는 2글자 이상만 가린다.
 */
final class ProfanityMasker {

    static final int MIN_CODE_POINTS = 2;
    static final int MAX_CODE_POINTS = 30;
    private static final String MASK = "*";

    private final List<Pattern> patterns;

    ProfanityMasker(Collection<String> words) {
        this.patterns = words.stream()
                .map(word -> word == null ? "" : word.strip())
                .filter(ProfanityMasker::usable)
                .distinct()
                .sorted(Comparator.comparingInt(String::length).reversed())
                .map(word -> Pattern.compile(Pattern.quote(word), Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE))
                .toList();
    }

    boolean isEmpty() {
        return patterns.isEmpty();
    }

    String mask(String text) {
        if (text == null || patterns.isEmpty()) {
            return text;
        }
        String result = text;
        for (Pattern pattern : patterns) {
            Matcher matcher = pattern.matcher(result);
            StringBuilder out = new StringBuilder();
            while (matcher.find()) {
                String hit = matcher.group();
                matcher.appendReplacement(out, MASK.repeat(hit.codePointCount(0, hit.length())));
            }
            matcher.appendTail(out);
            result = out.toString();
        }
        return result;
    }

    private static boolean usable(String word) {
        int length = word.codePointCount(0, word.length());
        return length >= MIN_CODE_POINTS && length <= MAX_CODE_POINTS && !word.isBlank();
    }
}
