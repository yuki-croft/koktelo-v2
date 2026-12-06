package com.koktelo.community.censor;

import java.text.Normalizer;

/**
 * 비교용으로 정규화한 글과, 각 글자가 원문 어디서 왔는지(1-Pager 022 §2).
 * 남기는 글자: 한글 음절 · 한글 자모 · 영문 소문자. 숫자 · 기호는 지운다(시.발, 시1발).
 * 공백은 양쪽이 한 글자짜리 토막일 때만 지운다(시 발 → 시발, 다시 발견 → 그대로 끊김).
 * leet가 켜져 있으면 0→o 1→i 3→e 4→a 5→s 7→t @→a $→s !→i 로 바꿔 남긴다(sh1t).
 */
final class NormalizedText {

    /** 끊김 표시: 사전 단어가 이 글자를 건너 이어지지 않는다 */
    static final char BREAK = ' ';
    private static final String LEET_FROM = "013457@$!";
    private static final String LEET_TO = "oieastasi";

    final String text;
    /** text 각 글자의 원문 시작 위치와 끝 위치(끝 제외) */
    final int[] start;
    final int[] end;

    private NormalizedText(String text, int[] start, int[] end) {
        this.text = text;
        this.start = start;
        this.end = end;
    }

    static NormalizedText of(String original, boolean leet) {
        StringBuilder out = new StringBuilder(original.length());
        int[] starts = new int[original.length() * 2 + 1];
        int[] ends = new int[original.length() * 2 + 1];
        for (int i = 0; i < original.length(); i++) {
            char raw = original.charAt(i);
            if (Character.isWhitespace(raw)) {
                if (!joinsSingles(original, i) && out.length() > 0 && out.charAt(out.length() - 1) != BREAK) {
                    add(out, starts, ends, BREAK, i);
                }
                continue;
            }
            String folded = fold(raw);
            for (int k = 0; k < folded.length(); k++) {
                char c = keep(folded.charAt(k), leet);
                if (c != 0) {
                    add(out, starts, ends, c, i);
                }
            }
        }
        return new NormalizedText(out.toString(), starts, ends);
    }

    /** 전각 · 호환 문자를 일반 글자로(ｆ → f). 한글은 NFKC가 자모를 조합형으로 바꾸므로 그대로 둔다. */
    private static String fold(char raw) {
        if (raw >= 'ㄱ' && raw <= '힣') {
            return String.valueOf(raw);
        }
        return Normalizer.normalize(String.valueOf(raw), Normalizer.Form.NFKC).toLowerCase();
    }

    private static void add(StringBuilder out, int[] starts, int[] ends, char c, int index) {
        starts[out.length()] = index;
        ends[out.length()] = index + 1;
        out.append(c);
    }

    private static char keep(char c, boolean leet) {
        if (leet) {
            int at = LEET_FROM.indexOf(c);
            if (at >= 0) {
                return LEET_TO.charAt(at);
            }
        }
        boolean hangul = (c >= '가' && c <= '힣') || (c >= 'ㄱ' && c <= 'ㅣ');
        return hangul || (c >= 'a' && c <= 'z') ? c : 0;
    }

    /** i의 공백 덩어리 양쪽 토막이 모두 한 글자인가(띄어 쓴 한 글자씩: 시 발, f u c k). */
    static boolean joinsSingles(String s, int i) {
        int left = i - 1;
        while (left >= 0 && Character.isWhitespace(s.charAt(left))) {
            left--;
        }
        int right = i + 1;
        while (right < s.length() && Character.isWhitespace(s.charAt(right))) {
            right++;
        }
        if (left < 0 || right >= s.length()) {
            return false;
        }
        boolean leftSingle = left == 0 || Character.isWhitespace(s.charAt(left - 1));
        boolean rightSingle = right == s.length() - 1 || Character.isWhitespace(s.charAt(right + 1));
        return leftSingle && rightSingle;
    }
}
