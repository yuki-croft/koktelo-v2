package com.koktelo.auth.web;

import com.koktelo.auth.token.JwtProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * 갱신 쿠키(계약 refresh_cookie): HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth, Domain 없음(호스트 전용).
 * __Host- 접두사는 Path=/를 요구해 경로 제한과 함께 쓸 수 없으므로 쓰지 않는다.
 */
@Component
public class RefreshCookies {

    static final String NAME = "koktelo_refresh";
    static final String PATH = "/api/v1/auth";

    private final AuthWebProperties webProperties;
    private final JwtProperties jwtProperties;

    public RefreshCookies(AuthWebProperties webProperties, JwtProperties jwtProperties) {
        this.webProperties = webProperties;
        this.jwtProperties = jwtProperties;
    }

    public void write(HttpServletResponse response, String rawToken) {
        response.addHeader(HttpHeaders.SET_COOKIE, build(rawToken, jwtProperties.refreshTtl()).toString());
    }

    public void clear(HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, build("", Duration.ZERO).toString());
    }

    public String read(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private ResponseCookie build(String value, Duration maxAge) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(webProperties.refreshCookieSecure())
                .sameSite("Strict")
                .path(PATH)
                .maxAge(maxAge)
                .build();
    }
}
