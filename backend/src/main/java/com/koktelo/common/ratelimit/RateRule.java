package com.koktelo.common.ratelimit;

import java.time.Duration;
import org.springframework.util.AntPathMatcher;

/** 한 경로 묶음의 요청 한도: window 동안 limit번까지. 식별자는 로그인 사용자 ID, 없으면 IP(1-Pager 021). */
public record RateRule(String name, String method, String pattern, int limit, Duration window) {

    private static final AntPathMatcher PATHS = new AntPathMatcher();

    public boolean matches(String requestMethod, String path) {
        return method.equalsIgnoreCase(requestMethod) && PATHS.match(pattern, path);
    }
}
