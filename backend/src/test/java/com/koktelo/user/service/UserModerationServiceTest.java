package com.koktelo.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.auth.service.RefreshTokenService;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.domain.UserStatus;
import com.koktelo.user.repository.ModerationActionStore;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/** 위계 · 정지 기한 · 갱신 토큰 폐기 · 같은 역할 no-op · 내역 문구(1-Pager 011). */
@ExtendWith(MockitoExtension.class)
class UserModerationServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");

    @Mock
    private UserRepository userRepository;

    @Mock
    private ModerationActionStore actions;

    @Mock
    private RefreshTokenService refreshTokens;

    private UserModerationService service;

    @BeforeEach
    void setUp() {
        service = new UserModerationService(userRepository, actions, refreshTokens, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void adminSuspendsMemberAndLogsOut() {
        user(8L, UserRole.ADMIN);
        User target = user(7L, UserRole.MEMBER);
        Instant until = NOW.plus(Duration.ofDays(3));

        service.moderate(8L, 7L, "suspended", "욕설", until);

        assertThat(target.getStatus()).isEqualTo(UserStatus.SUSPENDED);
        assertThat(target.getSuspendedUntil()).isEqualTo(until);
        verify(actions).add(7L, 8L, "suspend", "욕설", until, NOW);
        verify(refreshTokens).revokeAllFor(7L);
    }

    @Test
    void restoreClearsUntilWithoutRevokingTokens() {
        user(9L, UserRole.MASTER);
        User target = user(8L, UserRole.ADMIN);

        service.moderate(9L, 8L, "active", "해제", NOW.plusSeconds(60));

        assertThat(target.getSuspendedUntil()).isNull();
        verify(actions).add(8L, 9L, "restore", "해제", null, NOW);
        verifyNoInteractions(refreshTokens);
    }

    @Test
    void adminCannotTouchAdminSelfOrMaster() {
        user(8L, UserRole.ADMIN);
        user(10L, UserRole.ADMIN);
        user(9L, UserRole.MASTER);

        assertError(() -> service.moderate(8L, 10L, "banned", "x", null), ErrorCode.MODERATION_NOT_ALLOWED);
        assertError(() -> service.moderate(8L, 8L, "banned", "x", null), ErrorCode.MODERATION_NOT_ALLOWED);
        assertError(() -> service.moderate(8L, 9L, "banned", "x", null), ErrorCode.MODERATION_NOT_ALLOWED);
        verifyNoInteractions(actions, refreshTokens);
    }

    @Test
    void suspensionNeedsFutureEnd() {
        user(8L, UserRole.ADMIN);
        user(7L, UserRole.MEMBER);

        assertError(() -> service.moderate(8L, 7L, "suspended", "x", NOW), ErrorCode.SUSPEND_UNTIL_INVALID);
        assertError(() -> service.moderate(8L, 7L, "suspended", "x", null), ErrorCode.SUSPEND_UNTIL_INVALID);
    }

    @Test
    void roleChangeRecordsHistoryAndSameRoleIsNoOp() {
        User target = user(7L, UserRole.MEMBER);

        service.changeRole(9L, 7L, "admin");
        assertThat(target.getRole()).isEqualTo(UserRole.ADMIN);
        verify(actions).add(7L, 9L, "grant_admin", "마스터가 일반 관리자 권한을 부여함", null, NOW);

        service.changeRole(9L, 7L, "admin");
        verify(actions).add(anyLong(), anyLong(), any(), any(), any(), any());
    }

    @Test
    void masterRoleCannotBeChanged() {
        user(9L, UserRole.MASTER);

        assertError(() -> service.changeRole(9L, 9L, "member"), ErrorCode.MODERATION_NOT_ALLOWED);
        verify(actions, never()).add(anyLong(), anyLong(), any(), any(), any(), any());
    }

    @Test
    void labelsAreKorean() {
        assertThat(UserModerationService.label("suspend", Instant.parse("2026-12-10T09:00:00Z")))
                .isEqualTo("임시 정지(2026-12-10 18:00 KST까지)");
        assertThat(UserModerationService.label("ban", null)).isEqualTo("영구 정지");
        assertThat(UserModerationService.label("revoke_admin", null)).isEqualTo("관리자 권한 회수");
    }

    private User user(long id, UserRole role) {
        User user = User.register("u" + id + "@example.com", "{bcrypt}x", "u" + id, role, NOW.minusSeconds(3600));
        ReflectionTestUtils.setField(user, "id", id);
        given(userRepository.findById(id)).willReturn(Optional.of(user));
        return user;
    }

    private static void assertError(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.errorCode()).isEqualTo(code));
    }
}
