package com.koktelo.auth.captcha;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

/** 비밀 키가 없으면 검증을 건너뛰고(꺼짐), 켜져 있으면 빈 · 너무 긴 토큰은 요청 없이 실패. */
class TurnstileVerifierTest {

    @Test
    void disabledPassesWithoutRequest() {
        assertThat(new TurnstileVerifier(new CaptchaProperties("", "", 0, 0), new ObjectMapper()).verify(null, null))
                .isTrue();
    }

    @Test
    void blankOrHugeTokenFailsWithoutRequest() {
        TurnstileVerifier verifier = new TurnstileVerifier(new CaptchaProperties("s", "k", 3, 15), new ObjectMapper());
        assertThat(verifier.verify(" ", "1.1.1.1")).isFalse();
        assertThat(verifier.verify("x".repeat(TurnstileVerifier.TOKEN_MAX + 1), "1.1.1.1")).isFalse();
    }

    @Test
    void propertiesDefaultThresholdAndWindow() {
        CaptchaProperties properties = new CaptchaProperties(null, null, 0, 0);
        assertThat(properties.enabled()).isFalse();
        assertThat(properties.loginFailThreshold()).isEqualTo(3);
        assertThat(properties.loginFailWindowMinutes()).isEqualTo(15);
    }
}
