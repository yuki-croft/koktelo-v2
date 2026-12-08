package com.koktelo.auth.captcha;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.koktelo.auth.captcha.TurnstileVerifier.VerifyResult;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.ratelimit.ClientAddress;
import com.koktelo.common.ratelimit.RateLimitStore;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.mock.web.MockHttpServletRequest;

/** 캡챠 규칙: 가입은 항상, 로그인은 같은 IP 실패 3번부터. 꺼져 있으면 아무것도 안 한다. */
@ExtendWith(OutputCaptureExtension.class)
class CaptchaGuardTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-07T03:07:00Z"), ZoneOffset.UTC);
    private static final CaptchaProperties ON = new CaptchaProperties("site", "secret", 3, 15);
    private final TurnstileVerifier verifier = mock(TurnstileVerifier.class);
    private final RateLimitStore failures = mock(RateLimitStore.class);
    private final MockHttpServletRequest request = new MockHttpServletRequest();

    private CaptchaGuard guard(CaptchaProperties properties) {
        request.setRemoteAddr("203.0.113.7");
        return new CaptchaGuard(properties, verifier, failures, new ClientAddress(false), CLOCK);
    }

    private static ErrorCode code(Throwable thrown) {
        return ((ApiException) thrown).errorCode();
    }

    @Test
    void signupAlwaysNeedsValidToken() {
        CaptchaGuard guard = guard(ON);
        assertThatThrownBy(() -> guard.requireForSignup(null, request))
                .satisfies(t -> assertThat(code(t)).isEqualTo(ErrorCode.CAPTCHA_REQUIRED));
        when(verifier.verify("bad", "203.0.113.7")).thenReturn(VerifyResult.REJECTED);
        assertThatThrownBy(() -> guard.requireForSignup("bad", request))
                .satisfies(t -> assertThat(code(t)).isEqualTo(ErrorCode.CAPTCHA_INVALID));
        when(verifier.verify("good", "203.0.113.7")).thenReturn(VerifyResult.PASSED);
        guard.requireForSignup("good", request);
    }

    @Test
    void loginNeedsTokenOnlyAfterThreeFailures() {
        CaptchaGuard guard = guard(ON);
        when(failures.count(anyString(), any())).thenReturn(2);
        guard.checkLogin(null, request);

        when(failures.count(anyString(), any())).thenReturn(3);
        assertThatThrownBy(() -> guard.checkLogin(null, request))
                .satisfies(t -> assertThat(code(t)).isEqualTo(ErrorCode.CAPTCHA_REQUIRED));
    }

    @Test
    void failureIsCountedInFifteenMinuteWindowByHashedIp() {
        guard(ON).recordLoginFailure(request);
        verify(failures).hit(org.mockito.ArgumentMatchers.argThat(key -> key.length() == 64 && !key.contains("203")),
                org.mockito.ArgumentMatchers.eq(Instant.parse("2026-12-07T03:00:00Z")));
    }

    @Test
    void disabledDoesNothing() {
        CaptchaGuard guard = guard(new CaptchaProperties("", "", 3, 15));
        guard.requireForSignup(null, request);
        guard.checkLogin(null, request);
        guard.recordLoginFailure(request);
        verifyNoInteractions(verifier, failures);
        verify(verifier, never()).verify(any(), any());
    }

    @Test
    void counterFailureDoesNotBlockLoginAndIsLogged(CapturedOutput output) {
        var error = new DataAccessResourceFailureException("counter offline");
        when(failures.count(anyString(), any())).thenThrow(error);
        doThrow(error).when(failures).hit(anyString(), any());
        CaptchaGuard guard = guard(ON);

        assertThatCode(() -> guard.checkLogin(null, request)).doesNotThrowAnyException();
        assertThatCode(() -> guard.recordLoginFailure(request)).doesNotThrowAnyException();
        verifyNoInteractions(verifier);
        assertThat(output).contains("event=captcha.counter_unavailable op=read",
                "event=captcha.counter_unavailable op=write").doesNotContain("203.0.113.7");
    }
}
