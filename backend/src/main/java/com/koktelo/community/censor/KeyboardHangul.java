package com.koktelo.community.censor;

/**
 * 영문 자판으로 친 한글(두벌식)을 한글로 되돌린다(1-Pager 022 §2). 예: tlqkf → 시발, rotoRl → 개새끼.
 * 대문자 QWERTOP은 쌍자음 · ㅒ · ㅖ, 나머지 대문자는 소문자와 같다.
 */
final class KeyboardHangul {

    private static final String LOWER = "qwertyuiopasdfghjklzxcvbnm";
    private static final String LOWER_JAMO = "ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ";
    private static final String SHIFT = "QWERTOP";
    private static final String SHIFT_JAMO = "ㅃㅉㄸㄲㅆㅒㅖ";

    private static final String CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
    private static final String JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
    private static final String JONG = "\0ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
    private static final String[][] VOWEL_PAIRS = {
        {"ㅗㅏ", "ㅘ"}, {"ㅗㅐ", "ㅙ"}, {"ㅗㅣ", "ㅚ"}, {"ㅜㅓ", "ㅝ"}, {"ㅜㅔ", "ㅞ"}, {"ㅜㅣ", "ㅟ"}, {"ㅡㅣ", "ㅢ"}};
    private static final String[][] FINAL_PAIRS = {
        {"ㄱㅅ", "ㄳ"}, {"ㄴㅈ", "ㄵ"}, {"ㄴㅎ", "ㄶ"}, {"ㄹㄱ", "ㄺ"}, {"ㄹㅁ", "ㄻ"}, {"ㄹㅂ", "ㄼ"},
        {"ㄹㅅ", "ㄽ"}, {"ㄹㅌ", "ㄾ"}, {"ㄹㅍ", "ㄿ"}, {"ㄹㅎ", "ㅀ"}, {"ㅂㅅ", "ㅄ"}};

    private KeyboardHangul() {
    }

    /** 영문 글자만 받는다. 영문이 아닌 글자가 있으면 null. */
    static String toHangul(String latin) {
        StringBuilder jamo = new StringBuilder(latin.length());
        for (int i = 0; i < latin.length(); i++) {
            char key = latin.charAt(i);
            int shifted = SHIFT.indexOf(key);
            int lower = LOWER.indexOf(Character.toLowerCase(key));
            if (shifted >= 0) {
                jamo.append(SHIFT_JAMO.charAt(shifted));
            } else if (lower >= 0) {
                jamo.append(LOWER_JAMO.charAt(lower));
            } else {
                return null;
            }
        }
        return compose(jamo.toString());
    }

    /** 자모열을 음절로 조합한다. 모음 앞의 자음은 다음 음절의 초성으로 넘긴다. */
    static String compose(String jamo) {
        StringBuilder out = new StringBuilder();
        int i = 0;
        while (i < jamo.length()) {
            char c = jamo.charAt(i);
            if (CHO.indexOf(c) < 0 || i + 1 >= jamo.length() || !isVowel(jamo.charAt(i + 1))) {
                out.append(c);
                i++;
                continue;
            }
            String vowel = String.valueOf(jamo.charAt(i + 1));
            i += 2;
            if (i < jamo.length() && pair(VOWEL_PAIRS, vowel.charAt(0), jamo.charAt(i)) != null) {
                vowel = pair(VOWEL_PAIRS, vowel.charAt(0), jamo.charAt(i));
                i++;
            }
            int[] next = {i};
            int jong = finalConsonant(jamo, next);
            i = next[0];
            out.append((char) (0xAC00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(vowel)) * 28 + jong));
        }
        return out.toString();
    }

    /** 받침 자리: 뒤에 모음이 오지 않는 자음(겹받침 포함). 받침 번호를 돌려주고 cursor를 옮긴다. */
    private static int finalConsonant(String jamo, int[] cursor) {
        int i = cursor[0];
        if (!finalAt(jamo, i)) {
            return 0;
        }
        String jong = String.valueOf(jamo.charAt(i));
        i++;
        if (finalAt(jamo, i) && pair(FINAL_PAIRS, jong.charAt(0), jamo.charAt(i)) != null) {
            jong = pair(FINAL_PAIRS, jong.charAt(0), jamo.charAt(i));
            i++;
        }
        cursor[0] = i;
        return JONG.indexOf(jong);
    }

    private static boolean finalAt(String jamo, int i) {
        return i < jamo.length() && JONG.indexOf(jamo.charAt(i)) > 0
                && !(i + 1 < jamo.length() && isVowel(jamo.charAt(i + 1)));
    }

    private static boolean isVowel(char c) {
        return JUNG.indexOf(c) >= 0;
    }

    private static String pair(String[][] pairs, char first, char second) {
        String key = "" + first + second;
        for (String[] candidate : pairs) {
            if (candidate[0].equals(key)) {
                return candidate[1];
            }
        }
        return null;
    }
}
