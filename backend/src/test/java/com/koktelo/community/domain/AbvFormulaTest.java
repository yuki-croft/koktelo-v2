package com.koktelo.community.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.koktelo.catalog.domain.Ingredient;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

/** 도수 첫 추정값: 단위 환산 · 부피 없는 재료 · 모르는 단위 · 빈 레시피. */
class AbvFormulaTest {

    private static RecipeLine line(String abv, String amount, String unit) {
        Ingredient ingredient = mock(Ingredient.class);
        when(ingredient.getAbv()).thenReturn(abv == null ? null : new BigDecimal(abv));
        return new RecipeLine(ingredient, new BigDecimal(amount), unit);
    }

    @Test
    void mixesByVolume() {
        // 진 45ml(40%) + 토닉 90ml(0%) = 18 / 135 → 13.3%
        assertThat(AbvFormula.estimate(List.of(line("40", "45", "ml"), line("0", "1", "top"))))
                .isEqualByComparingTo("13.3");
    }

    @Test
    void convertsOuncesAndIgnoresGarnish() {
        // 럼 2oz(60ml, 40%) + 라임 1개(0ml) → 40%
        assertThat(AbvFormula.estimate(List.of(line("40", "2", "OZ"), line("0", "1", "개"))))
                .isEqualByComparingTo("40.0");
    }

    @Test
    void unknownUnitCountsAsOneServing() {
        assertThat(AbvFormula.toMl(new BigDecimal("3"), "줌")).isEqualByComparingTo("30");
        assertThat(AbvFormula.toMl(new BigDecimal("2"), " cl ")).isEqualByComparingTo("20");
    }

    @Test
    void noVolumeMeansZero() {
        assertThat(AbvFormula.estimate(List.of(line(null, "1", "개")))).isEqualByComparingTo("0");
        assertThat(AbvFormula.estimate(List.of())).isEqualByComparingTo("0");
    }
}
