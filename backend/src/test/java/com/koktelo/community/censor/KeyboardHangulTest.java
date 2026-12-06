package com.koktelo.community.censor;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** 두벌식 영문 자판 → 한글 조합. 대문자 QWERTOP은 쌍자음 · ㅒ · ㅖ. */
class KeyboardHangulTest {

    @Test
    void composesSyllables() {
        assertThat(KeyboardHangul.toHangul("tlqkf")).isEqualTo("시발");
        assertThat(KeyboardHangul.toHangul("whssk")).isEqualTo("존나");
        assertThat(KeyboardHangul.toHangul("qudtls")).isEqualTo("병신");
        assertThat(KeyboardHangul.toHangul("dkssudgktpdy")).isEqualTo("안녕하세요");
    }

    @Test
    void handlesShiftDoubleConsonantsAndCompoundFinals() {
        assertThat(KeyboardHangul.toHangul("rotoRl")).isEqualTo("개새끼");
        assertThat(KeyboardHangul.toHangul("ekfr")).isEqualTo("닭");
        assertThat(KeyboardHangul.toHangul("rhkdlf")).isEqualTo("과일");
    }

    @Test
    void leavesLoneJamoAndRejectsNonLatin() {
        assertThat(KeyboardHangul.toHangul("tq")).isEqualTo("ㅅㅂ");
        assertThat(KeyboardHangul.toHangul("a1")).isNull();
    }
}
