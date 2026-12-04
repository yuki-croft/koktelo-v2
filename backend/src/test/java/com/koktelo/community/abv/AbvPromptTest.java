package com.koktelo.community.abv;

import static org.assertj.core.api.Assertions.assertThat;

import com.koktelo.community.abv.AbvStore.Line;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

/** 도수 프롬프트: 재료 줄 표시와 답 해석(범위 · 반올림 · 형식 오류). */
class AbvPromptTest {

    @Test
    void describesEachLineWithKnownStrength() {
        var messages = AbvPrompt.messages(List.of(
                new Line("진", "Gin", new BigDecimal("40.00"), new BigDecimal("45.00"), "ml"),
                new Line("라임 주스", "Lime Juice", null, new BigDecimal("1"), "oz")));

        assertThat(messages).hasSize(2);
        assertThat(messages.get(0).get("role")).isEqualTo("system");
        assertThat(messages.get(1).get("content"))
                .contains("- 진 (Gin, 도수 40%): 45 ml")
                .contains("- 라임 주스 (Lime Juice, 도수 정보 없음): 1 oz");
    }

    @Test
    void parsesAbvJsonAndRoundsToOneDecimal() {
        assertThat(AbvPrompt.parse("{\"abv\": 18.46}")).contains(new BigDecimal("18.5"));
        assertThat(AbvPrompt.parse("계산 결과입니다.\n{\"abv\":0}")).contains(new BigDecimal("0.0"));
    }

    @Test
    void rejectsOutOfRangeOrMissingNumber() {
        assertThat(AbvPrompt.parse("{\"abv\": 120}")).isEmpty();
        assertThat(AbvPrompt.parse("{\"abv\": -3}")).isEmpty();
        assertThat(AbvPrompt.parse("도수는 약 15%입니다")).isEmpty();
        assertThat(AbvPrompt.parse(null)).isEmpty();
    }
}
