package com.koktelo.community.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * 도수를 비워 둔 유저 레시피의 첫 추정값(1-Pager 018). 재료 도수 × 양의 합 ÷ 전체 양.
 * 저장하자마자 도수가 보이게 하고, 뒤에서 EXAONE이 더 정확한 값으로 바꾼다(실패해도 이 값이 남는다).
 * 단위 표는 V14 마이그레이션의 SQL과 같다. 모르는 단위는 한 잔 분량(30ml)으로 본다.
 */
public final class AbvFormula {

    static final BigDecimal UNKNOWN_ML = BigDecimal.valueOf(30);
    private static final BigDecimal TOP_UP_ML = BigDecimal.valueOf(90);
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    /** 단위 → 양 1당 ml. 부피가 거의 없는 단위(개 · 조각 · g)는 0. */
    private static final Map<String, BigDecimal> PER_UNIT = Map.ofEntries(
            Map.entry("ml", BigDecimal.ONE), Map.entry("cl", BigDecimal.TEN), Map.entry("l", BigDecimal.valueOf(1000)),
            Map.entry("oz", UNKNOWN_ML), Map.entry("온스", UNKNOWN_ML), Map.entry("shot", UNKNOWN_ML),
            Map.entry("샷", UNKNOWN_ML), Map.entry("part", UNKNOWN_ML), Map.entry("파트", UNKNOWN_ML),
            Map.entry("jigger", BigDecimal.valueOf(45)), Map.entry("tsp", BigDecimal.valueOf(5)),
            Map.entry("티스푼", BigDecimal.valueOf(5)), Map.entry("tbsp", BigDecimal.valueOf(15)),
            Map.entry("큰술", BigDecimal.valueOf(15)), Map.entry("dash", BigDecimal.ONE), Map.entry("대시", BigDecimal.ONE),
            Map.entry("drop", new BigDecimal("0.05")), Map.entry("방울", new BigDecimal("0.05")),
            Map.entry("splash", BigDecimal.valueOf(7)), Map.entry("스플래시", BigDecimal.valueOf(7)),
            Map.entry("cup", BigDecimal.valueOf(240)), Map.entry("컵", BigDecimal.valueOf(240)),
            Map.entry("잔", BigDecimal.valueOf(240)), Map.entry("개", BigDecimal.ZERO), Map.entry("조각", BigDecimal.ZERO),
            Map.entry("장", BigDecimal.ZERO), Map.entry("잎", BigDecimal.ZERO), Map.entry("g", BigDecimal.ZERO),
            Map.entry("piece", BigDecimal.ZERO), Map.entry("slice", BigDecimal.ZERO),
            Map.entry("wedge", BigDecimal.ZERO), Map.entry("leaf", BigDecimal.ZERO));

    /** 양과 상관없이 정해진 ml로 보는 단위 */
    private static final Map<String, BigDecimal> FIXED = Map.of(
            "top", TOP_UP_ML, "가득", TOP_UP_ML, "적당량", UNKNOWN_ML);

    private AbvFormula() {
    }

    /** 재료 한 줄: 도수(없으면 null) · 양 · 단위. */
    public record Part(BigDecimal abv, BigDecimal amount, String unit) {
    }

    /** 0.0 ~ 100.0, 소수점 첫째 자리. 부피가 하나도 없으면 0. */
    public static BigDecimal estimate(List<RecipeLine> lines) {
        return mix(lines.stream()
                .map(line -> new Part(line.getIngredient().getAbv(), line.getAmount(), line.getUnit()))
                .toList());
    }

    /** {@link #estimate}와 같은 계산을 재료 줄 값으로 한다(AI 결과 검사용, 1-Pager 019). */
    public static BigDecimal mix(List<Part> parts) {
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal alcohol = BigDecimal.ZERO;
        for (Part part : parts) {
            BigDecimal ml = toMl(part.amount(), part.unit());
            BigDecimal strength = part.abv();
            total = total.add(ml);
            alcohol = alcohol.add(ml.multiply(strength == null ? BigDecimal.ZERO : strength));
        }
        if (total.signum() == 0) {
            return BigDecimal.ZERO.setScale(1);
        }
        return alcohol.divide(total, 1, RoundingMode.HALF_UP).min(HUNDRED);
    }

    public static BigDecimal toMl(BigDecimal amount, String unit) {
        String key = unit == null ? "" : unit.strip().toLowerCase(Locale.ROOT);
        BigDecimal fixed = FIXED.get(key);
        if (fixed != null) {
            return fixed;
        }
        BigDecimal perUnit = PER_UNIT.get(key);
        return perUnit == null ? UNKNOWN_ML : amount.multiply(perUnit);
    }
}
