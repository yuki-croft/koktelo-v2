package com.koktelo.auth.captcha;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** 화면이 캡챠 위젯을 그릴 때 쓰는 공개 설정(1-Pager 025). 비밀 키는 내보내지 않는다. */
@RestController
public class CaptchaController {

    private final CaptchaProperties properties;

    public CaptchaController(CaptchaProperties properties) {
        this.properties = properties;
    }

    @GetMapping("/api/v1/meta/captcha")
    public CaptchaConfig config() {
        return new CaptchaConfig("turnstile", properties.enabled(), properties.enabled() ? properties.siteKey() : "");
    }

    /** provider · 켜짐 여부 · 사이트 키. */
    public record CaptchaConfig(String provider, boolean enabled, String siteKey) {
    }
}
