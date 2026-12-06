package com.koktelo.common.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;

/** 고정 창 판단: 한도 안은 통과, 넘으면 창 끝까지 남은 초, 저장소 오류는 통과. 키에는 원문이 없다. */
class RateLimiterTest {

    /** 1분 창의 40초 지점 */
    private static final Instant NOW = Instant.parse("2026-12-06T03:00:40Z");
    private static final Instant WINDOW = Instant.parse("2026-12-06T03:00:00Z");
    private final RateLimitStore store = mock(RateLimitStore.class);
    private final RateLimiter limiter = new RateLimiter(store, Clock.fixed(NOW, ZoneOffset.UTC), true);

    @Test
    void passesWithinLimit() {
        when(store.hit(any(), eq(WINDOW))).thenReturn(10);
        assertThat(limiter.check("POST", "/api/v1/auth/login", "ip:203.0.113.7")).isEmpty();
    }

    @Test
    void blocksOverLimitUntilWindowEnds() {
        when(store.hit(any(), eq(WINDOW))).thenReturn(11);
        assertThat(limiter.check("POST", "/api/v1/auth/login", "ip:203.0.113.7")).contains(20L);
    }

    @Test
    void storesOnlyHashedKey() {
        when(store.hit(any(), any())).thenReturn(1);
        limiter.check("POST", "/api/v1/auth/login", "ip:203.0.113.7");
        verify(store).hit(RateLimiter.hash("login:ip:203.0.113.7"), WINDOW);
        assertThat(RateLimiter.hash("x")).hasSize(64).doesNotContain("203");
    }

    @Test
    void failsOpenWhenStoreIsDown() {
        when(store.hit(any(), any())).thenThrow(new DataAccessResourceFailureException("db down"));
        assertThat(limiter.check("POST", "/api/v1/uploads", "user:7")).isEmpty();
    }

    @Test
    void skipsUnlimitedRoutesAndDisabledLimiter() {
        assertThat(limiter.check("GET", "/api/v1/posts", "ip:1.1.1.1")).isEmpty();
        RateLimiter off = new RateLimiter(store, Clock.fixed(NOW, ZoneOffset.UTC), false);
        assertThat(off.check("POST", "/api/v1/auth/login", "ip:1.1.1.1")).isEmpty();
        verifyNoInteractions(store);
    }
}
