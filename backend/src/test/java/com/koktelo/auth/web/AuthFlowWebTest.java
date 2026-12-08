package com.koktelo.auth.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.user.domain.UserStatus;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MvcResult;

/**
 * 가입 · 로그인(계약 AuthResponse + 갱신 쿠키 + no-store), Bearer로 /auth/me · 프로필,
 * 로그인 실패 · 정지 계정 · 중복 · 검증 오류.
 */
class AuthFlowWebTest extends AuthWebTestBase {

    private static final String JWT_PATTERN = "^[\\w-]+\\.[\\w-]+\\.[\\w-]+$";

    @Test
    void signupReturnsAuthResponseRefreshCookieAndNoStore() throws Exception {
        MvcResult result = postAuth("/api/v1/auth/signup", SIGNUP_JSON, null)
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
                .andExpect(jsonPath("$.accessToken").value(matchesPattern(JWT_PATTERN)))
                .andExpect(jsonPath("$.user.id").value("1"))
                .andExpect(jsonPath("$.user.email").value("bar@example.com"))
                .andExpect(jsonPath("$.user.nickname").value("칵테일러"))
                .andExpect(jsonPath("$.user.role").value("member"))
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andExpect(cookie().httpOnly(RefreshCookies.NAME, true))
                .andExpect(cookie().secure(RefreshCookies.NAME, true))
                .andExpect(cookie().path(RefreshCookies.NAME, RefreshCookies.PATH))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("SameSite=Strict")))
                .andReturn();
        assertThat(users.get(1L).getPasswordHash()).startsWith("{bcrypt}");
        assertThat(refreshTokens).hasSize(1);
        assertThat(refreshTokens.get(0).getTokenHash()).isNotEqualTo(refreshCookie(result).getValue());

        mockMvc.perform(get("/api/v1/auth/me").header(HttpHeaders.AUTHORIZATION, bearer(accessToken(result))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.marketingAgreed").value(false))
                .andExpect(jsonPath("$.email").value("bar@example.com"));
    }

    @Test
    void loginIssuesNewFamilyAndIgnoresStaleBearer() throws Exception {
        postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/login").header(HttpHeaders.ORIGIN, ORIGIN)
                        .header(HttpHeaders.AUTHORIZATION, bearer("expired.or.garbage"))
                        .contentType(MediaType.APPLICATION_JSON).content(LOGIN_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.nickname").value("칵테일러"))
                .andExpect(jsonPath("$.user.marketingAgreed").value(false))
                .andExpect(cookie().exists(RefreshCookies.NAME));
        assertThat(refreshTokens).hasSize(2);
        assertThat(refreshTokens.get(0).getFamilyId()).isNotEqualTo(refreshTokens.get(1).getFamilyId());
    }

    @Test
    void accessTokenExpiresAfterFifteenMinutes() throws Exception {
        String token = accessToken(postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andReturn());

        clock.advance(Duration.ofMinutes(16));

        mockMvc.perform(get("/api/v1/auth/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void wrongPasswordAndUnknownEmailLookTheSame() throws Exception {
        postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());

        postAuth("/api/v1/auth/login", """
                {"email":"bar@example.com","password":"wrong-pass"}""", null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(cookie().doesNotExist(RefreshCookies.NAME));
        postAuth("/api/v1/auth/login", """
                {"email":"nobody@example.com","password":"secret123"}""", null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void suspendedAccountCannotLogin() throws Exception {
        postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());
        ReflectionTestUtils.setField(users.get(1L), "status", UserStatus.SUSPENDED);
        Instant until = clock.instant().plus(Duration.ofDays(3)).minus(Duration.ofHours(1));
        ReflectionTestUtils.setField(users.get(1L), "suspendedUntil", until);

        postAuth("/api/v1/auth/login", LOGIN_JSON, null)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_SUSPENDED"))
                .andExpect(jsonPath("$.remainingDays").value(3))
                .andExpect(jsonPath("$.suspendedUntil").value(until.toString()))
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("3일 남았어요")));
    }

    @Test
    void suspendedAccountWithWrongPasswordLooksLikeNormalFailure() throws Exception {
        postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());
        ReflectionTestUtils.setField(users.get(1L), "status", UserStatus.SUSPENDED);
        ReflectionTestUtils.setField(users.get(1L), "suspendedUntil", clock.instant().plus(Duration.ofDays(3)));

        postAuth("/api/v1/auth/login", """
                {"email":"bar@example.com","password":"wrong-pass"}""", null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.remainingDays").doesNotExist());
    }

    @Test
    void bannedAccountGetsBannedNotice() throws Exception {
        postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());
        ReflectionTestUtils.setField(users.get(1L), "status", UserStatus.BANNED);

        postAuth("/api/v1/auth/login", LOGIN_JSON, null)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_BANNED"));
    }

    @Test
    void duplicateEmailIgnoringCaseIs409() throws Exception {
        postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());

        postAuth("/api/v1/auth/signup", """
                {"email":"BAR@EXAMPLE.COM","nickname":"다른사람","password":"secret123","termsAgreed":true}""", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));
    }

    @Test
    void shortPasswordAndBadNicknameAreFieldErrors() throws Exception {
        postAuth("/api/v1/auth/signup", """
                {"email":"a@b.com","nickname":"칵 테일","password":"short"}""", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[?(@.field=='password')]").exists())
                .andExpect(jsonPath("$.errors[?(@.field=='nickname')]").exists());
    }

    @Test
    void signupNeedsRequiredTermsAndRecordsOptionalMarketing() throws Exception {
        postAuth("/api/v1/auth/signup", """
                {"email":"t@example.com","nickname":"약관","password":"secret123"}""", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[?(@.field=='termsAgreed')]").exists());

        postAuth("/api/v1/auth/signup", """
                {"email":"t@example.com","nickname":"약관","password":"secret123",
                 "termsAgreed":true,"marketingAgreed":true}""", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.marketingAgreed").value(true));
        org.assertj.core.api.Assertions.assertThat(users.get(1L).getTermsVersion()).isEqualTo("2026-12-04");
        org.assertj.core.api.Assertions.assertThat(users.get(1L).getMarketingAgreedAt()).isNotNull();
    }

    @Test
    void profileUpdateNeedsBearerAndChangesNickname() throws Exception {
        String body = """
                {"nickname":"바텐더"}""";
        mockMvc.perform(patch("/api/v1/me/profile").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());

        String token = accessToken(postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andReturn());
        mockMvc.perform(patch("/api/v1/me/profile").header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nickname").value("바텐더"));
    }
}
