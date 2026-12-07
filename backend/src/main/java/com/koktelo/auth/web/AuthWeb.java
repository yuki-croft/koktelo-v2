package com.koktelo.auth.web;

import com.koktelo.auth.captcha.CaptchaGuard;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

/** 인증 컨트롤러의 HTTP 보조 도구 묶음(출처 검사 · 갱신 쿠키 · 캡챠). 생성자 인자 수를 줄이기 위해 둔다. */
@Component
@EnableConfigurationProperties(AuthWebProperties.class)
public class AuthWeb {

    private final AuthOriginGuard origins;
    private final RefreshCookies cookies;
    private final CaptchaGuard captcha;

    public AuthWeb(AuthOriginGuard origins, RefreshCookies cookies, CaptchaGuard captcha) {
        this.origins = origins;
        this.cookies = cookies;
        this.captcha = captcha;
    }

    CaptchaGuard captcha() {
        return captcha;
    }

    AuthOriginGuard origins() {
        return origins;
    }

    RefreshCookies cookies() {
        return cookies;
    }
}
