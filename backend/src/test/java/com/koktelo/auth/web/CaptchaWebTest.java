package com.koktelo.auth.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import org.junit.jupiter.api.Test;

/** 가입 · 로그인 컨트롤러가 캡챠 규칙을 부르는지(1-Pager 025). 규칙 자체는 CaptchaGuardTest. */
class CaptchaWebTest extends AuthWebTestBase {

    @Test
    void signupWithoutCaptchaIs400AndCreatesNothing() throws Exception {
        doThrow(new ApiException(ErrorCode.CAPTCHA_REQUIRED)).when(captchaGuard).requireForSignup(any(), any());

        postAuth("/api/v1/auth/signup", SIGNUP_JSON, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CAPTCHA_REQUIRED"));
        verify(userRepository, never()).save(any());
    }

    @Test
    void signupPassesCaptchaTokenToGuard() throws Exception {
        postAuth("/api/v1/auth/signup", """
                {"email":"bar@example.com","nickname":"칵테일러","password":"secret123","termsAgreed":true,
                 "captchaToken":"tok-1"}""", null).andExpect(status().isOk());
        verify(captchaGuard).requireForSignup(eq("tok-1"), any());
    }

    @Test
    void wrongPasswordIsRecordedAsLoginFailure() throws Exception {
        postAuth("/api/v1/auth/signup", SIGNUP_JSON, null).andExpect(status().isOk());

        postAuth("/api/v1/auth/login", """
                {"email":"bar@example.com","password":"wrong-pass"}""", null)
                .andExpect(status().isUnauthorized());
        verify(captchaGuard).checkLogin(any(), any());
        verify(captchaGuard).recordLoginFailure(any());
    }

    @Test
    void loginBlockedByCaptchaDoesNotCheckPassword() throws Exception {
        doThrow(new ApiException(ErrorCode.CAPTCHA_REQUIRED)).when(captchaGuard).checkLogin(any(), any());

        postAuth("/api/v1/auth/login", LOGIN_JSON, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CAPTCHA_REQUIRED"));
        verify(captchaGuard, never()).recordLoginFailure(any());
    }
}
