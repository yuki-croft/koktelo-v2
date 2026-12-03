package com.koktelo.auth.web;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 쿠키를 쓰는 인증 요청(가입 · 로그인 · 갱신 · 로그아웃)의 출처 검사와 갱신 쿠키 속성.
 * allowedOrigins는 정확히 같은 문자열만 허용한다(예: https://koktelo.vercel.app).
 */
@ConfigurationProperties("koktelo.auth")
public record AuthWebProperties(List<String> allowedOrigins, boolean refreshCookieSecure) {

    public AuthWebProperties {
        allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
    }
}
