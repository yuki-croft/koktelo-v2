package com.koktelo.community.censor;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

/** 욕설 가리기: 같은 길이의 * · 대소문자 · 겹치는 표현 · 한 글자와 빈 값 무시. */
class ProfanityMaskerTest {

    @Test
    void masksEveryOccurrenceWithSameLength() {
        ProfanityMasker masker = new ProfanityMasker(List.of("시발", "ㅂㅅ"));

        assertThat(masker.mask("시발 이거 시발 맛있네 ㅂㅅ아")).isEqualTo("** 이거 ** 맛있네 **아");
    }

    @Test
    void ignoresCaseAndPrefersLongerWords() {
        ProfanityMasker masker = new ProfanityMasker(List.of("damn", "damn it"));

        assertThat(masker.mask("Damn it, so good")).isEqualTo("*******, so good");
    }

    @Test
    void skipsSingleCharactersBlanksAndMissingWords() {
        ProfanityMasker masker = new ProfanityMasker(List.of("이", " ", "없는말"));

        assertThat(masker.isEmpty()).isFalse();
        assertThat(masker.mask("이 칵테일은 맛있어요")).isEqualTo("이 칵테일은 맛있어요");
        assertThat(new ProfanityMasker(List.of("이", " ")).isEmpty()).isTrue();
    }

    @Test
    void keepsNullText() {
        assertThat(new ProfanityMasker(List.of("시발")).mask(null)).isNull();
    }
}
