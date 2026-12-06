package com.koktelo.community.abv;

import com.koktelo.community.domain.AbvFormula;
import java.math.BigDecimal;
import java.util.List;

/**
 * AI 도수 답 검사(1-Pager 019). 모든 재료의 도수를 알 때는 공식 값과 비교해, 너무 멀면(5%p와 공식 값의 절반 중 큰 값 초과)
 * AI가 단위를 잘못 읽은 것으로 보고 공식 값을 쓴다. 도수를 모르는 재료가 있으면 AI가 일반 제품 도수를 아는 쪽이라 AI 답을 쓴다.
 */
final class AbvGuard {

    static final BigDecimal MIN_GAP = BigDecimal.valueOf(5);
    private static final BigDecimal HALF = new BigDecimal("0.5");

    private AbvGuard() {
    }

    static BigDecimal accept(BigDecimal answer, List<AbvStore.Line> lines) {
        if (lines.stream().anyMatch(line -> line.abv() == null)) {
            return answer;
        }
        BigDecimal formula = AbvFormula.mix(lines.stream()
                .map(line -> new AbvFormula.Part(line.abv(), line.amount(), line.unit()))
                .toList());
        BigDecimal allowed = formula.multiply(HALF).max(MIN_GAP);
        return answer.subtract(formula).abs().compareTo(allowed) > 0 ? formula : answer;
    }
}
