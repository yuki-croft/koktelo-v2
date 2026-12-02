package com.koktelo.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-02T09:00:00Z");

    @Mock
    private UserRepository userRepository;

    private final PasswordEncoder encoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
    private AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(userRepository, encoder, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void signupNormalizesInputAndStoresBcryptHash() {
        given(userRepository.saveAndFlush(any(User.class))).willAnswer(invocation -> invocation.getArgument(0));

        User user = service.signup("  Bar@Example.com ", "칵테일러", "secret123");

        assertThat(user.getEmail()).isEqualTo("bar@example.com");
        assertThat(user.getRole()).isEqualTo(UserRole.MEMBER);
        assertThat(user.getPasswordHash()).startsWith("{bcrypt}").doesNotContain("secret123");
        assertThat(encoder.matches("secret123", user.getPasswordHash())).isTrue();
        assertThat(user.getCreatedAt()).isEqualTo(NOW);
    }

    @Test
    void duplicateEmailIsRejectedBeforeSaving() {
        given(userRepository.existsByEmail("bar@example.com")).willReturn(true);

        assertThatThrownBy(() -> service.signup("BAR@example.com", "칵테일러", "secret123"))
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.EMAIL_TAKEN);
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void duplicateNicknameIgnoresCase() {
        given(userRepository.existsByNicknameIgnoreCase("Mixer")).willReturn(true);

        assertThatThrownBy(() -> service.signup("a@b.com", "Mixer", "secret123"))
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.NICKNAME_TAKEN);
    }

    @Test
    void concurrentSignupConflictIsMappedByConstraintName() {
        DataIntegrityViolationException nickname = new DataIntegrityViolationException("dup",
                new SQLException("duplicate key value violates unique constraint \"uk_users_nickname_lower\""));
        DataIntegrityViolationException email = new DataIntegrityViolationException("dup",
                new SQLException("duplicate key value violates unique constraint \"uk_users_email\""));

        assertThat(AuthService.conflictCode(nickname)).isEqualTo(ErrorCode.NICKNAME_TAKEN);
        assertThat(AuthService.conflictCode(email)).isEqualTo(ErrorCode.EMAIL_TAKEN);
    }
}
