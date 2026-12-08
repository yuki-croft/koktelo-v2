package com.koktelo.user.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class UserTest {

    private static final Instant NOW = Instant.parse("2026-12-02T09:00:00Z");

    private static User userWith(UserStatus status, Instant suspendedUntil) {
        User user = User.register("a@b.com", "{bcrypt}hash", "칵테일러", UserRole.MEMBER, NOW);
        ReflectionTestUtils.setField(user, "status", status);
        ReflectionTestUtils.setField(user, "suspendedUntil", suspendedUntil);
        return user;
    }

    @Test
    void activeUserCanLogin() {
        assertThat(userWith(UserStatus.ACTIVE, null).isLoginBlocked(NOW)).isFalse();
    }

    @Test
    void suspensionBlocksUntilItEnds() {
        assertThat(userWith(UserStatus.SUSPENDED, NOW.plus(Duration.ofDays(1))).isLoginBlocked(NOW)).isTrue();
        assertThat(userWith(UserStatus.SUSPENDED, NOW.minusSeconds(1)).isLoginBlocked(NOW)).isFalse();
    }

    @Test
    void banAlwaysBlocks() {
        assertThat(userWith(UserStatus.BANNED, null).isLoginBlocked(NOW)).isTrue();
    }

    @Test
    void changeMarketing() {
        User user = userWith(UserStatus.ACTIVE, null);
        user.agreeTerms("2026-12-04", true, NOW);
        user.changeMarketing(false, NOW.plusSeconds(1));
        assertThat(user.getMarketingAgreedAt()).isNull();

        Instant newConsent = NOW.plusSeconds(2);
        user.changeMarketing(true, newConsent);
        assertThat(user.getMarketingAgreedAt()).isEqualTo(newConsent);
        user.changeMarketing(true, NOW.plusSeconds(3));
        assertThat(user.getMarketingAgreedAt()).isEqualTo(newConsent);
    }
}
