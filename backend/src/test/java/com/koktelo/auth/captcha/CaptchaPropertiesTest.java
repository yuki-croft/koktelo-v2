package com.koktelo.auth.captcha;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;

class CaptchaPropertiesTest {

    @Test
    void bothEmptyKeysDisableCaptcha() {
        assertThat(new CaptchaProperties("", "", 3, 15).enabled()).isFalse();
    }

    @Test
    void bothConfiguredKeysEnableCaptcha() {
        assertThat(new CaptchaProperties("site", "secret", 3, 15).enabled()).isTrue();
    }

    @Test
    void siteKeyAloneIsRejected() {
        assertThatIllegalStateException().isThrownBy(() -> new CaptchaProperties("site", "", 3, 15));
    }

    @Test
    void secretKeyAloneIsRejected() {
        assertThatIllegalStateException().isThrownBy(() -> new CaptchaProperties("", "secret", 3, 15));
    }

    @Test
    void whitespaceOnlyKeysAreTreatedAsEmpty() {
        assertThat(new CaptchaProperties("  ", "\t", 3, 15).enabled()).isFalse();
        assertThatIllegalStateException().isThrownBy(() -> new CaptchaProperties("site", " \t ", 3, 15));
    }

    @Test
    void applicationContextFailsWithSiteKeyAlone() {
        new ApplicationContextRunner()
                .withUserConfiguration(CaptchaConfiguration.class)
                .withPropertyValues("koktelo.captcha.site-key=x")
                .run(context -> assertThat(context.getStartupFailure()).hasRootCauseInstanceOf(IllegalStateException.class));
    }

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(CaptchaProperties.class)
    static class CaptchaConfiguration {
    }
}
