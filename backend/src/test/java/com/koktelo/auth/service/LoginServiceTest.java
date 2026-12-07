package com.koktelo.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.domain.UserStatus;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.password.PasswordEncoder;

class LoginServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-07T00:00:00Z");
    private static final String EMAIL = "member@example.com";

    private final AuthenticationManager authenticationManager = mock(AuthenticationManager.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
    private final LoginService loginService =
            new LoginService(authenticationManager, userRepository, passwordEncoder, Clock.fixed(NOW, ZoneOffset.UTC));

    @Test
    void wrongPasswordBecomesInvalidCredentials() {
        given(authenticationManager.authenticate(any())).willThrow(new BadCredentialsException("wrong password"));

        assertThatThrownBy(() -> loginService.authenticate(EMAIL, "wrong"))
                .isInstanceOfSatisfying(ApiException.class, error ->
                        assertThat(error.errorCode()).isEqualTo(ErrorCode.INVALID_CREDENTIALS));
    }

    @Test
    void suspendedAccountWithCorrectPasswordKeepsSuspensionNotice() {
        Instant until = NOW.plusSeconds(3600);
        User user = User.register(EMAIL, "test-password-hash", "member", UserRole.MEMBER, NOW);
        user.moderate(UserStatus.SUSPENDED, until, NOW);
        given(authenticationManager.authenticate(any())).willThrow(new LockedException("suspended"));
        given(userRepository.findByEmail(EMAIL)).willReturn(Optional.of(user));
        given(passwordEncoder.matches("correct", user.getPasswordHash())).willReturn(true);

        assertThatThrownBy(() -> loginService.authenticate(EMAIL, "correct"))
                .isInstanceOfSatisfying(ApiException.class, error -> {
                    assertThat(error.errorCode()).isEqualTo(ErrorCode.ACCOUNT_SUSPENDED);
                    assertThat(error.properties())
                            .containsEntry("suspendedUntil", until.toString())
                            .containsEntry("remainingDays", 1);
                });
    }
}
