package com.koktelo.community.abv;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

/** AI 도수 답 검사: 단위를 잘못 읽은 답은 공식 값으로, 가까운 답 · 도수 모르는 재료가 있으면 AI 답 그대로. */
class AbvGuardTest {

    private static AbvStore.Line line(String abv, String amount, String unit) {
        return new AbvStore.Line("재료", "ingredient", abv == null ? null : new BigDecimal(abv), new BigDecimal(amount), unit);
    }

    private static final List<AbvStore.Line> GIN_AND_TONIC = List.of(line("40", "45", "ml"), line("0", "1", "top"));

    @Test
    void replacesFarOffAnswerWithFormula() {
        assertThat(AbvGuard.accept(new BigDecimal("40.0"), GIN_AND_TONIC)).isEqualByComparingTo("13.3");
    }

    @Test
    void keepsCloseAnswer() {
        assertThat(AbvGuard.accept(new BigDecimal("12.0"), GIN_AND_TONIC)).isEqualByComparingTo("12.0");
    }

    @Test
    void trustsAnswerWhenStrengthUnknown() {
        List<AbvStore.Line> lines = List.of(line(null, "45", "ml"), line("0", "1", "top"));
        assertThat(AbvGuard.accept(new BigDecimal("13.0"), lines)).isEqualByComparingTo("13.0");
    }
}
