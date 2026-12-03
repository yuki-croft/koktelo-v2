package com.koktelo.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.auth.domain.PasswordResetToken;
import com.koktelo.auth.repository.PasswordResetTokenRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-02T09:00:00Z");
    private static final Duration TTL = Duration.ofMinutes(30);

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordResetTokenRepository tokenRepository;

    @Mock
    private PasswordResetMailer mailer;

    @Mock
    private RefreshTokenService refreshTokenService;

    private final PasswordEncoder encoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
    private PasswordResetRequestService requestService;
    private PasswordResetService service;
    private User user;

    @BeforeEach
    void setUp() {
        PasswordResetProperties properties = new PasswordResetProperties(TTL, "http://localhost:3200", false);
        Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
        requestService = new PasswordResetRequestService(userRepository, tokenRepository, mailer, properties, clock);
        service = new PasswordResetService(tokenRepository, encoder, refreshTokenService, clock);
        user = User.register("a@b.com", encoder.encode("oldpassword"), "칵테일러", UserRole.MEMBER, NOW);
        ReflectionTestUtils.setField(user, "id", 7L);
    }

    @Test
    void requestStoresOnlyHashAndSendsRawTokenInLink() {
        given(userRepository.findByEmail("a@b.com")).willReturn(Optional.of(user));

        requestService.request("  A@B.com ");

        ArgumentCaptor<PasswordResetToken> saved = ArgumentCaptor.forClass(PasswordResetToken.class);
        ArgumentCaptor<String> link = ArgumentCaptor.forClass(String.class);
        verify(tokenRepository).deleteByUserAndUsedAtIsNull(user);
        verify(tokenRepository).save(saved.capture());
        verify(mailer).send(eq("a@b.com"), link.capture());
        assertThat(link.getValue()).startsWith("http://localhost:3200/password/reset?token=");
        String rawToken = link.getValue().substring(link.getValue().indexOf("token=") + "token=".length());
        assertThat(saved.getValue().getTokenHash()).isEqualTo(OpaqueTokens.hash(rawToken)).isNotEqualTo(rawToken);
        assertThat(saved.getValue().getExpiresAt()).isEqualTo(NOW.plus(TTL));
    }

    @Test
    void unknownEmailLooksTheSameButDoesNothing() {
        given(userRepository.findByEmail(any())).willReturn(Optional.empty());

        requestService.request("nobody@example.com");

        verifyNoInteractions(tokenRepository, mailer);
    }

    @Test
    void validTokenChangesPasswordOnceAndLogsOutEverywhere() {
        PasswordResetToken token = tokenExpiringAt(NOW.plus(TTL));
        given(tokenRepository.findByTokenHash(OpaqueTokens.hash("raw-token"))).willReturn(Optional.of(token));

        service.reset("raw-token", "newpassword1");

        assertThat(encoder.matches("newpassword1", user.getPasswordHash())).isTrue();
        assertThat(token.getUsedAt()).isEqualTo(NOW);
        verify(refreshTokenService).revokeAllFor(7L);
        assertThatThrownBy(() -> service.reset("raw-token", "another-pass1"))
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.RESET_TOKEN_INVALID);
    }

    @Test
    void expiredTokenIsRejectedAndPasswordStays() {
        PasswordResetToken token = tokenExpiringAt(NOW.minusSeconds(1));
        given(tokenRepository.findByTokenHash(OpaqueTokens.hash("raw-token"))).willReturn(Optional.of(token));

        assertThatThrownBy(() -> service.reset("raw-token", "newpassword1"))
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.RESET_TOKEN_INVALID);
        assertThat(encoder.matches("oldpassword", user.getPasswordHash())).isTrue();
        verifyNoInteractions(refreshTokenService);
    }

    private PasswordResetToken tokenExpiringAt(Instant expiresAt) {
        return PasswordResetToken.issue(user, OpaqueTokens.hash("raw-token"), expiresAt, NOW);
    }
}
