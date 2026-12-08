package com.koktelo.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

import com.koktelo.auth.token.AccessTokenIssuer;
import com.koktelo.auth.token.JwtProperties;
import com.koktelo.support.TestUsers;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;

class UserJwtAuthenticationConverterTest {

    private static final Instant NOW = Instant.parse("2026-12-08T00:00:00Z");
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
    private final UserRepository users = mock(UserRepository.class);
    private final UserJwtAuthenticationConverter converter = new UserJwtAuthenticationConverter(users, clock);

    @Test
    void resetRejectsOldTokenAndAcceptsNewTokenInSameSecond() {
        var user = TestUsers.active(users, 7L, UserRole.MEMBER);
        var key = new SecretKeySpec(new byte[32], "HmacSHA256");
        var issuer = new AccessTokenIssuer(new NimbusJwtEncoder(new ImmutableSecret<>(key)),
                new JwtProperties("x".repeat(32), "koktelo", Duration.ofMinutes(15), null, null), clock);
        var decoder = NimbusJwtDecoder.withSecretKey(key).build();
        decoder.setJwtValidator(jwt -> OAuth2TokenValidatorResult.success());
        Jwt old = decoder.decode(issuer.issue(user));

        user.changePasswordHash("new-hash", clock.instant());
        Jwt recent = decoder.decode(issuer.issue(user));

        assertThat(old.getIssuedAt()).isEqualTo(recent.getIssuedAt());
        assertThatThrownBy(() -> converter.convert(old)).isInstanceOf(InvalidBearerTokenException.class);
        assertThat(converter.convert(recent).isAuthenticated()).isTrue();
    }

    @Test
    void versionlessTokenRemainsValidForVersionZero() {
        TestUsers.active(users, 7L, UserRole.MEMBER);
        Jwt old = Jwt.withTokenValue("legacy").header("alg", "HS256").subject("7").issuedAt(NOW).build();

        assertThat(converter.convert(old).isAuthenticated()).isTrue();
    }
}
