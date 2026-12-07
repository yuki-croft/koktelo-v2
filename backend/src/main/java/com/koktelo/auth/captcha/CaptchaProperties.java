package com.koktelo.auth.captcha;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 캡챠 설정(1-Pager 025). 두 키가 비면 캡챠를 끈다(로컬 · 테스트). 한쪽만 있으면 서버를 띄우지 않는다.
 *
 * @param siteKey 화면에 주는 공개 키
 * @param secretKey 서버 검증용 비밀 키
 * @param loginFailThreshold 이 횟수만큼 로그인에 실패한 IP부터 캡챠를 요구한다
 * @param loginFailWindowMinutes 실패를 세는 고정 창(분)
 */
@ConfigurationProperties(prefix = "koktelo.captcha")
public record CaptchaProperties(String siteKey, String secretKey, int loginFailThreshold, int loginFailWindowMinutes) {

    public CaptchaProperties {
        siteKey = siteKey == null ? "" : siteKey.strip();
        secretKey = secretKey == null ? "" : secretKey.strip();
        loginFailThreshold = loginFailThreshold <= 0 ? 3 : loginFailThreshold;
        loginFailWindowMinutes = loginFailWindowMinutes <= 0 ? 15 : loginFailWindowMinutes;
        if (siteKey.isEmpty() != secretKey.isEmpty()) {
            throw new IllegalStateException(
                    "TURNSTILE_SITE_KEY와 TURNSTILE_SECRET_KEY는 둘 다 설정하거나 둘 다 비워야 해요.");
        }
    }

    public boolean enabled() {
        return !secretKey.isEmpty();
    }
}
