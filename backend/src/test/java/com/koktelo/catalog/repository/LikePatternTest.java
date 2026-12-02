package com.koktelo.catalog.repository;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LikePatternTest {

    @Test
    void wrapsAndLowercasesKeyword() {
        assertThat(LikePattern.contains("  Mojito ")).isEqualTo("%mojito%");
    }

    @Test
    void escapesWildcardsSoTheyMatchLiterally() {
        assertThat(LikePattern.contains("50%_off\\")).isEqualTo("%50\\%\\_off\\\\%");
    }

    @Test
    void keepsKoreanAndPlusSign() {
        assertThat(LikePattern.contains("유자+진")).isEqualTo("%유자+진%");
    }
}
