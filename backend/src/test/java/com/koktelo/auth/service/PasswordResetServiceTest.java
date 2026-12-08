package com.koktelo.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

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
import org.springframework.context.ApplicationEventPublisher;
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
    private ApplicationEventPublisher events;

    @Mock
    private RefreshTokenService refreshTokenService;

    private final PasswordEncoder encoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
    private PasswordResetRequestService requestService;
    private PasswordResetService service;
    private User user;

    @BeforeEach
    void setUp() {
        PasswordResetProperties properties = new PasswordResetProperties(TTL, "http://localhost:3200", false, "", false);
        requestService = new PasswordResetRequestService(userRepository, tokenRepository, events, properties, clock);
        service = new PasswordResetService(tokenRepository, userRepository, encoder, refreshTokenService, clock);
        user = User.register("a@b.com", encoder.encode("oldpassword"), "칵테일러", UserRole.MEMBER, NOW);
        ReflectionTestUtils.setField(user, "id", 7L);
    }

    @Test
    void requestStoresOnlyHashAndSendsRawTokenInLink() {
        given(userRepository.findByEmailForUpdate("a@b.com")).willReturn(Optional.of(user));

        requestService.request("  A@B.com ");

        ArgumentCaptor<PasswordResetToken> saved = ArgumentCaptor.forClass(PasswordResetToken.class);
        ArgumentCaptor<PasswordResetMailRequested> event = ArgumentCaptor.forClass(PasswordResetMailRequested.class);
        verify(tokenRepository).deleteByUserAndUsedAtIsNull(user);
        verify(tokenRepository).save(saved.capture());
        verify(events).publishEvent(event.capture());
        assertThat(event.getValue().email()).isEqualTo("a@b.com");
        String link = event.getValue().link();
        assertThat(link).startsWith("http://localhost:3200/password/reset?token=");
        String rawToken = link.substring(link.indexOf("token=") + "token=".length());
        assertThat(saved.getValue().getTokenHash()).isEqualTo(OpaqueTokens.hash(rawToken)).isNotEqualTo(rawToken);
        assertThat(saved.getValue().getExpiresAt()).isEqualTo(NOW.plus(TTL));
    }

    @Test
    void unknownEmailLooksTheSameButDoesNothing() {
        given(userRepository.findByEmailForUpdate(any())).willReturn(Optional.empty());

        requestService.request("nobody@example.com");

        verifyNoInteractions(tokenRepository, events);
    }

    @Test
    void validTokenChangesPasswordOnceAndLogsOutEverywhere() {
        String hash = stubTokenOwner();
        given(tokenRepository.markUsedIfUsable(hash, NOW)).willReturn(1, 0);

        service.reset("raw-token", "newpassword1");

        assertThat(encoder.matches("newpassword1", user.getPasswordHash())).isTrue();
        verify(tokenRepository).markUsedIfUsable(hash, NOW);
        assertThat(user.getAuthVersion()).isEqualTo(1);
        verify(refreshTokenService).revokeAllFor(7L);
        assertThatThrownBy(() -> service.reset("raw-token", "another-pass1"))
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.RESET_TOKEN_INVALID);
    }

    @Test
    void expiredTokenIsRejectedAndPasswordStays() {
        String hash = stubTokenOwner();
        given(tokenRepository.markUsedIfUsable(hash, NOW)).willReturn(0);

        assertThatThrownBy(() -> service.reset("raw-token", "newpassword1"))
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.RESET_TOKEN_INVALID);
        assertThat(encoder.matches("oldpassword", user.getPasswordHash())).isTrue();
        verifyNoInteractions(refreshTokenService);
    }

    @Test
    void encodingFailureDoesNotConsumeToken() {
        PasswordEncoder brokenEncoder = mock(PasswordEncoder.class);
        when(brokenEncoder.encode("newpassword1")).thenThrow(new IllegalStateException("encoding failed"));
        var reset = new PasswordResetService(tokenRepository, userRepository, brokenEncoder, refreshTokenService, clock);

        assertThatThrownBy(() -> reset.reset("raw-token", "newpassword1")).isInstanceOf(IllegalStateException.class);
        verifyNoInteractions(tokenRepository, userRepository, refreshTokenService);
    }

    private String stubTokenOwner() {
        String hash = OpaqueTokens.hash("raw-token");
        given(tokenRepository.findUserIdByTokenHash(hash)).willReturn(Optional.of(7L));
        given(userRepository.findByIdForUpdate(7L)).willReturn(Optional.of(user));
        return hash;
    }
}
