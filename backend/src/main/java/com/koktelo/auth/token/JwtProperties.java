package com.koktelo.auth.token;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 토큰 설정(ADR-002). secret은 환경변수 KOKTELO_JWT_SECRET으로만 받는다.
 * HS256 키는 32바이트 이상이어야 하므로, 짧으면 서버가 시작되지 않게 막는다.
 */
@ConfigurationProperties("koktelo.jwt")
public record JwtProperties(
        String secret, String issuer, Duration accessTtl, Duration refreshTtl, Duration refreshReuseGrace) {

    static final int MIN_SECRET_BYTES = 32;

    public JwtProperties {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "KOKTELO_JWT_SECRET은 " + MIN_SECRET_BYTES + "바이트 이상이어야 합니다(값은 로그에 남기지 않음)");
        }
        issuer = issuer == null || issuer.isBlank() ? "koktelo" : issuer;
        accessTtl = accessTtl == null ? Duration.ofMinutes(15) : accessTtl;
        refreshTtl = refreshTtl == null ? Duration.ofDays(14) : refreshTtl;
        refreshReuseGrace = refreshReuseGrace == null ? Duration.ofSeconds(30) : refreshReuseGrace;
    }

    byte[] secretBytes() {
        return secret.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    public String toString() {
        return "JwtProperties[issuer=" + issuer + ", accessTtl=" + accessTtl + ", refreshTtl=" + refreshTtl + "]";
    }
}
