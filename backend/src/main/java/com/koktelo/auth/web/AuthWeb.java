package com.koktelo.auth.web;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

/** 인증 컨트롤러의 HTTP 보조 도구 묶음(출처 검사 · 갱신 쿠키). 생성자 인자 수를 줄이기 위해 둔다. */
@Component
@EnableConfigurationProperties(AuthWebProperties.class)
public class AuthWeb {

    private final AuthOriginGuard origins;
    private final RefreshCookies cookies;

    public AuthWeb(AuthOriginGuard origins, RefreshCookies cookies) {
        this.origins = origins;
        this.cookies = cookies;
    }

    AuthOriginGuard origins() {
        return origins;
    }

    RefreshCookies cookies() {
        return cookies;
    }
}
