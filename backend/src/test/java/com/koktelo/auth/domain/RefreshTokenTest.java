package com.koktelo.auth.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.koktelo.auth.domain.RefreshToken.State;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

/** 갱신 판정 순서: 폐기 → 만료 → 회전(허용 시간 안 / 밖). */
class RefreshTokenTest {

    private static final Instant NOW = Instant.parse("2026-12-04T09:00:00Z");
    private static final Duration GRACE = Duration.ofSeconds(30);

    private final RefreshToken token = RefreshToken.issue(
            User.register("a@b.com", "{bcrypt}x", "칵테일러", UserRole.MEMBER, NOW),
            UUID.randomUUID(), "hash", NOW.plus(Duration.ofDays(14)), NOW);

    @Test
    void freshTokenIsActive() {
        assertThat(token.stateAt(NOW, GRACE)).isEqualTo(State.ACTIVE);
    }

    @Test
    void rotatedTokenIsToleratedOnlyWithinGrace() {
        token.markRotated(NOW);

        assertThat(token.stateAt(NOW.plusSeconds(29), GRACE)).isEqualTo(State.ROTATED_WITHIN_GRACE);
        assertThat(token.stateAt(NOW.plusSeconds(30), GRACE)).isEqualTo(State.REUSED);
    }

    @Test
    void secondRotationKeepsFirstTimestamp() {
        token.markRotated(NOW);
        token.markRotated(NOW.plusSeconds(20));

        assertThat(token.getRotatedAt()).isEqualTo(NOW);
    }

    @Test
    void expiryAndRevocationWinOverRotation() {
        token.markRotated(NOW);
        assertThat(token.stateAt(NOW.plus(Duration.ofDays(14)), GRACE)).isEqualTo(State.EXPIRED);

        ReflectionTestUtils.setField(token, "revokedAt", NOW);
        assertThat(token.stateAt(NOW, GRACE)).isEqualTo(State.REVOKED);
    }
}
