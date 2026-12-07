package com.koktelo.auth.captcha;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.ratelimit.ClientAddress;
import com.koktelo.common.ratelimit.RateLimitStore;
import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Instant;
import java.util.HexFormat;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;

/**
 * 가입 · 로그인 캡챠 규칙(1-Pager 025). 가입은 항상, 로그인은 같은 IP의 실패가 창 안에서 기준 이상일 때만 요구한다.
 * 실패 수는 요청 한도 테이블(V15)에 IP 해시 키로 센다. 저장소 오류면 캡챠를 요구하지 않는다(로그인 자체는 막지 않음).
 */
@Component
@EnableConfigurationProperties(CaptchaProperties.class)
public class CaptchaGuard {

    private final CaptchaProperties properties;
    private final TurnstileVerifier verifier;
    private final RateLimitStore failures;
    private final ClientAddress address;
    private final Clock clock;

    public CaptchaGuard(CaptchaProperties properties, TurnstileVerifier verifier, RateLimitStore failures,
            ClientAddress address, Clock clock) {
        this.properties = properties;
        this.verifier = verifier;
        this.failures = failures;
        this.address = address;
        this.clock = clock;
    }

    public void requireForSignup(String token, HttpServletRequest request) {
        check(token, request);
    }

    /** 로그인 전에 부른다: 실패가 쌓인 IP면 토큰을 검사한다. */
    public void checkLogin(String token, HttpServletRequest request) {
        if (properties.enabled() && failureCount(request) >= properties.loginFailThreshold()) {
            check(token, request);
        }
    }

    /** 로그인이 비밀번호 오류로 실패했을 때 부른다. */
    public void recordLoginFailure(HttpServletRequest request) {
        if (!properties.enabled()) {
            return;
        }
        try {
            failures.hit(key(request), windowStart());
        } catch (DataAccessException ignored) {
            // 실패 기록을 못 해도 로그인 응답(401)은 그대로 보낸다
        }
    }

    private void check(String token, HttpServletRequest request) {
        if (!properties.enabled()) {
            return;
        }
        if (token == null || token.isBlank()) {
            throw new ApiException(ErrorCode.CAPTCHA_REQUIRED);
        }
        if (!verifier.verify(token, address.of(request))) {
            throw new ApiException(ErrorCode.CAPTCHA_INVALID);
        }
    }

    private int failureCount(HttpServletRequest request) {
        try {
            return failures.count(key(request), windowStart());
        } catch (DataAccessException exception) {
            return 0;
        }
    }

    private Instant windowStart() {
        long window = properties.loginFailWindowMinutes() * 60_000L;
        return Instant.ofEpochMilli(clock.millis() / window * window);
    }

    private String key(HttpServletRequest request) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(("login-fail:ip:" + address.of(request)).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
