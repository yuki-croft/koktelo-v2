package com.koktelo.auth.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.domain.UserStatus;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

/** 정지 안내: 남은 날 올림, 종료 시각(한국 시간) 문구, 영구 정지 구분. */
class SuspensionNoticeTest {

    private static final Instant NOW = Instant.parse("2026-12-04T03:00:00Z");

    @Test
    void remainingDaysRoundUp() {
        assertThat(SuspensionNotice.remainingDays(NOW, NOW.plus(Duration.ofHours(1)))).isEqualTo(1);
        assertThat(SuspensionNotice.remainingDays(NOW, NOW.plus(Duration.ofDays(2)))).isEqualTo(2);
        assertThat(SuspensionNotice.remainingDays(NOW, NOW.plus(Duration.ofDays(2).plusMinutes(1)))).isEqualTo(3);
    }

    @Test
    void temporarySuspensionTellsUntilAndDaysLeft() {
        User user = User.register("a@example.com", "hash", "민트", UserRole.MEMBER, NOW);
        user.moderate(UserStatus.SUSPENDED, Instant.parse("2026-12-10T06:30:00Z"), NOW);

        var notice = SuspensionNotice.of(user, NOW);

        assertThat(notice.errorCode()).isEqualTo(ErrorCode.ACCOUNT_SUSPENDED);
        assertThat(notice.getMessage()).contains("2026년 12월 10일 오후 3시 30분까지").contains("7일 남았어요");
        assertThat(notice.properties()).containsEntry("remainingDays", 7)
                .containsEntry("suspendedUntil", "2026-12-10T06:30:00Z");
    }

    @Test
    void bannedAccountGetsBannedCode() {
        User user = User.register("a@example.com", "hash", "민트", UserRole.MEMBER, NOW);
        user.moderate(UserStatus.BANNED, null, NOW);

        assertThat(SuspensionNotice.of(user, NOW).errorCode()).isEqualTo(ErrorCode.ACCOUNT_BANNED);
    }
}
