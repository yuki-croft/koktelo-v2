package com.koktelo.auth.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.user.domain.UserStatus;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * 갱신 · 로그아웃 · Origin 검사(1-Pager 002 §4).
 * 회전, 30초 안 재사용 허용(탭 경합), 30초 뒤 재사용 = 탈취 → 계열 폐기, 로그아웃 반복 204.
 */
class RefreshFlowWebTest extends AuthWebTestBase {

    @Test
    void refreshRotatesCookieAndReturnsNewAccessToken() throws Exception {
        Cookie first = refreshCookie(postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andReturn());

        var refreshed = postAuth("/api/v1/auth/refresh", null, first)
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.user.email").value("bar@example.com"))
                .andReturn();

        Cookie second = refreshCookie(refreshed);
        assertThat(second.getValue()).isNotEqualTo(first.getValue());
        assertThat(accessToken(refreshed)).isNotBlank();
        assertThat(refreshTokens).hasSize(2);
        assertThat(refreshTokens.get(0).getRotatedAt()).isNotNull();
    }

    @Test
    void otherTabReusingJustRotatedCookieWithinGraceIsAllowed() throws Exception {
        Cookie first = refreshCookie(postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andReturn());
        postAuth("/api/v1/auth/refresh", null, first).andExpect(status().isOk());

        clock.advance(Duration.ofSeconds(10));

        postAuth("/api/v1/auth/refresh", null, first).andExpect(status().isOk());
        assertThat(refreshTokens).allMatch(token -> token.getRevokedAt() == null);
    }

    @Test
    void reuseAfterGraceRevokesWholeFamily() throws Exception {
        Cookie first = refreshCookie(postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andReturn());
        Cookie second = refreshCookie(postAuth("/api/v1/auth/refresh", null, first).andReturn());

        clock.advance(Duration.ofSeconds(31));

        postAuth("/api/v1/auth/refresh", null, first)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_EXPIRED"))
                .andExpect(cookie().maxAge(RefreshCookies.NAME, 0));
        postAuth("/api/v1/auth/refresh", null, second).andExpect(status().isUnauthorized());
        assertThat(refreshTokens).allMatch(token -> token.getRevokedAt() != null);
    }

    @Test
    void refreshWithoutCookieOrAfterExpiryIs401() throws Exception {
        postAuth("/api/v1/auth/refresh", null, null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_EXPIRED"));

        Cookie cookie = refreshCookie(postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andReturn());
        clock.advance(Duration.ofDays(15));
        postAuth("/api/v1/auth/refresh", null, cookie).andExpect(status().isUnauthorized());
    }

    @Test
    void suspendedUserCannotRefresh() throws Exception {
        Cookie cookie = refreshCookie(postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andReturn());
        ReflectionTestUtils.setField(users.get(1L), "status", UserStatus.BANNED);

        postAuth("/api/v1/auth/refresh", null, cookie).andExpect(status().isUnauthorized());
        assertThat(refreshTokens).allMatch(token -> token.getRevokedAt() != null);
    }

    @Test
    void logoutRevokesFamilyClearsCookieAndIsRepeatable() throws Exception {
        Cookie cookie = refreshCookie(postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andReturn());

        mockMvc.perform(post("/api/v1/auth/logout").header(HttpHeaders.ORIGIN, ORIGIN).cookie(cookie)
                        .header(HttpHeaders.AUTHORIZATION, bearer("expired.access.token")))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge(RefreshCookies.NAME, 0));
        postAuth("/api/v1/auth/refresh", null, cookie).andExpect(status().isUnauthorized());

        postAuth("/api/v1/auth/logout", null, null).andExpect(status().isNoContent());
    }

    @Test
    void cookieRequestsRequireAllowedOrigin() throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON).content(SIGNUP_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ORIGIN_NOT_ALLOWED"));
        mockMvc.perform(post("/api/v1/auth/refresh").header(HttpHeaders.ORIGIN, "http://evil.example"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ORIGIN_NOT_ALLOWED"));
        assertThat(users).isEmpty();
    }
}
