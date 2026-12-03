package com.koktelo.auth.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

/** Origin 허용 목록: 명시한 출처 + Vercel 배포 호스트(https), 빈 값 무시. */
class AuthWebPropertiesTest {

    @Test
    void mergesConfiguredOriginsWithPlatformHostsAsHttps() {
        var properties = new AuthWebProperties(
                List.of("https://koktelo.com", " "),
                List.of("koktelo-abc123.vercel.app", "", "koktelo-git-main-team.vercel.app"),
                true);

        assertThat(properties.effectiveOrigins()).containsExactlyInAnyOrder(
                "https://koktelo.com",
                "https://koktelo-abc123.vercel.app",
                "https://koktelo-git-main-team.vercel.app");
    }

    @Test
    void localDefaultsHaveNoPlatformHosts() {
        var properties = new AuthWebProperties(List.of("http://127.0.0.1:3200"), List.of("", "", ""), true);

        assertThat(properties.effectiveOrigins()).containsExactly("http://127.0.0.1:3200");
    }
}
