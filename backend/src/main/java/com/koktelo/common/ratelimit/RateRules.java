package com.koktelo.common.ratelimit;

import java.time.Duration;
import java.util.List;
import java.util.Optional;

/**
 * 요청 한도 규칙표(1-Pager 021 §2). 첫 번째로 맞는 규칙 하나만 적용한다.
 * "/x/**"는 "/x" 자체도 포함한다 — AI 상담 시작 · 메시지 · 넘기기가 한 한도를 함께 쓴다.
 */
public final class RateRules {

    private static final Duration MINUTE = Duration.ofMinutes(1);
    private static final Duration TEN_MINUTES = Duration.ofMinutes(10);

    public static final List<RateRule> ALL = List.of(
            new RateRule("login", "POST", "/api/v1/auth/login", 10, MINUTE),
            new RateRule("signup", "POST", "/api/v1/auth/signup", 5, TEN_MINUTES),
            new RateRule("reset-request", "POST", "/api/v1/auth/password-reset-requests", 5, TEN_MINUTES),
            new RateRule("reset", "POST", "/api/v1/auth/password-resets", 10, TEN_MINUTES),
            new RateRule("refresh", "POST", "/api/v1/auth/refresh", 60, MINUTE),
            new RateRule("upload", "POST", "/api/v1/uploads", 20, TEN_MINUTES),
            new RateRule("ai-chat", "POST", "/api/v1/support/chats/**", 10, MINUTE),
            new RateRule("ticket", "POST", "/api/v1/support/tickets/**", 10, TEN_MINUTES),
            new RateRule("post", "POST", "/api/v1/posts", 20, TEN_MINUTES),
            new RateRule("comment", "POST", "/api/v1/posts/*/comments", 20, MINUTE),
            new RateRule("report", "POST", "/api/v1/reports", 10, TEN_MINUTES));

    private RateRules() {
    }

    public static Optional<RateRule> find(String method, String path) {
        return ALL.stream().filter(rule -> rule.matches(method, path)).findFirst();
    }
}
