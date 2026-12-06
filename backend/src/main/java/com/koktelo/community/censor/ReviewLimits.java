package com.koktelo.community.censor;

import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 2차 점검 설정(1-Pager 022 §3): 켜짐 여부(기본은 AI 작업 스위치를 따름), 한 회차의
 * 시간 예산(Vercel 함수 시간 안) · 최대 글 수(EXAONE 비용).
 */
@Component
public class ReviewLimits {

    private final boolean enabled;
    private final Duration timeBudget;
    private final int maxPosts;

    public ReviewLimits(@Value("${koktelo.board-review.enabled:${koktelo.ai.worker-enabled:true}}") boolean enabled,
            @Value("${koktelo.board-review.time-budget:240s}") Duration timeBudget,
            @Value("${koktelo.board-review.max-posts:60}") int maxPosts) {
        this.enabled = enabled;
        this.timeBudget = timeBudget;
        this.maxPosts = maxPosts;
    }

    boolean enabled() {
        return enabled;
    }

    Duration timeBudget() {
        return timeBudget;
    }

    int maxPosts() {
        return maxPosts;
    }
}
