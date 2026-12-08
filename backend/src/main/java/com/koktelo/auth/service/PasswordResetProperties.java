package com.koktelo.auth.service;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * koktelo.password-reset.*
 * - token-ttl: 링크 유효 시간(기본 30분)
 * - link-base-url: 프론트 주소. 링크는 {link-base-url}/password/reset?token=... (계약 경로)
 * - log-link: 개발용. true일 때만 재설정 링크를 서버 로그에 남긴다. 운영에서는 끈다.
 * - mail-from: SMTP 발신 주소.
 * - require-mail: 운영 발송에 필요한 설정을 시작할 때 확인한다.
 */
@ConfigurationProperties(prefix = "koktelo.password-reset")
public record PasswordResetProperties(
        Duration tokenTtl, String linkBaseUrl, boolean logLink, String mailFrom, boolean requireMail) {

    private static final Duration DEFAULT_TTL = Duration.ofMinutes(30);
    private static final String DEFAULT_BASE_URL = "http://127.0.0.1:3200";

    public PasswordResetProperties {
        tokenTtl = tokenTtl == null ? DEFAULT_TTL : tokenTtl;
        linkBaseUrl = linkBaseUrl == null || linkBaseUrl.isBlank() ? DEFAULT_BASE_URL : linkBaseUrl.strip();
        mailFrom = mailFrom == null ? "" : mailFrom.strip();
    }

    String linkFor(String token) {
        return linkBaseUrl + "/password/reset?token=" + token;
    }
}
