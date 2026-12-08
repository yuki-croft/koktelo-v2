package com.koktelo.common.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

/** 한도를 넘으면 429 ProblemDetail + Retry-After, 아니면 다음 필터로. 비로그인은 IP로 센다. */
class RateLimitFilterTest {

    private final RateLimiter limiter = mock(RateLimiter.class);
    private final ObjectMapper json = Jackson2ObjectMapperBuilder.json().build();
    private final RateLimitFilter filter = new RateLimitFilter(limiter, new ClientAddress(false), json);
    private final FilterChain chain = mock(FilterChain.class);

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private static MockHttpServletRequest login() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        request.setRemoteAddr("203.0.113.7");
        return request;
    }

    @Test
    void blocksWith429AndRetryAfter() throws Exception {
        when(limiter.check("POST", "/api/v1/auth/login", "ip:203.0.113.7")).thenReturn(Optional.of(20L));
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(login(), response, chain);

        assertThat(response.getStatus()).isEqualTo(429);
        assertThat(response.getHeader("Retry-After")).isEqualTo("20");
        assertThat(response.getContentType()).isEqualTo("application/problem+json");
        assertThat(response.getContentAsString()).contains("RATE_LIMITED");
        assertThat(json.readTree(response.getContentAsByteArray()).path("retryAfterSeconds").asLong()).isEqualTo(20L);
    }

    @Test
    void passesWhenAllowed() throws Exception {
        when(limiter.check(anyString(), anyString(), anyString())).thenReturn(Optional.empty());
        MockHttpServletRequest request = login();
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, chain);

        verify(chain).doFilter(request, response);
        assertThat(response.getStatus()).isEqualTo(200);
    }
}
