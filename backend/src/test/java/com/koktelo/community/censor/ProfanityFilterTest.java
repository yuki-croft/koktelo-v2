package com.koktelo.community.censor;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** 1차 욕설 필터: 실제 사전으로 우회 변형을 가리고 오탐은 그대로 둔다. 길이는 바뀌지 않는다. */
class ProfanityFilterTest {

    private final ProfanityFilter filter = new ProfanityFilter();

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
        "이 시발 진짜|이 ** 진짜",
        "시.발|***",
        "시1발 놈|*** 놈",
        "시 발|* *",
        "ㅅㅂ 맛없네|** 맛없네",
        "tlqkf 뭐야|***** 뭐야",
        "너 rotoRl야|너 ******야",
        "FUCK this|**** this",
        "f.u.c.k|*******",
        "f u c k|* * * *",
        "sh1t happens|**** happens",
        "ｆｕｃｋ|****",
        "whssk 맛있다|***** 맛있다",
        "ㅂㅅ아|**아",
    })
    void masksVariants(String input, String expected) {
        assertThat(filter.mask(input)).isEqualTo(expected).hasSameSizeAs(input);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "좋은 cocktail 레시피", "시발점에서 출발", "다시 발견했다", "Scunthorpe United", "Dirty Nipple 칵테일",
        "민트를 씹으면", "5개년 계획", "등신대 사진", "fire retardant", "Pussy Foot 목테일", "glass에 담아",
        "Prosecco와 Curacao", "Sidecar · Sazerac · Acapulco", "병신년 역사"})
    void keepsInnocentText(String input) {
        assertThat(filter.mask(input)).isEqualTo(input);
        assertThat(filter.contains(input)).isFalse();
    }

    @Test
    void keepsOriginalCatalogNamesButNotInsults() {
        ProfanityFilter withNames = new ProfanityFilter(java.util.List.of("Fuzzy Asshole", "Royal Bitch"));

        assertThat(withNames.mask("오늘 Fuzzy Asshole 만들었어요")).isEqualTo("오늘 Fuzzy Asshole 만들었어요");
        assertThat(withNames.mask("fuzzy-asshole 레시피")).isEqualTo("fuzzy-asshole 레시피");
        assertThat(withNames.mask("너 asshole 이냐")).isEqualTo("너 ******* 이냐");
        assertThat(withNames.protects("Asshole")).isTrue();
        assertThat(withNames.protects("멍청이")).isFalse();
    }

    @Test
    void handlesEmptyAndNull() {
        assertThat(filter.mask(null)).isNull();
        assertThat(filter.mask("")).isEmpty();
    }

    @Test
    void parsesDictionaryLines() {
        assertThat(ProfanityFilter.parse(java.util.List.of("# 주석", "", " Fu ck ", "fuck")))
                .containsExactly("fuck");
    }
}
