package com.koktelo.catalog.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class CocktailTest {

    @Test
    void alcoholicForTreatsUnknownAndPositiveAbvAsAlcoholic() {
        assertThat(Cocktail.alcoholicFor(null)).isTrue();
        assertThat(Cocktail.alcoholicFor(BigDecimal.ZERO)).isFalse();
        assertThat(Cocktail.alcoholicFor(new BigDecimal("0.1"))).isTrue();
    }
}
