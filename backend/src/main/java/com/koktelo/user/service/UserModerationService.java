package com.koktelo.user.service;

import com.koktelo.auth.service.RefreshTokenService;
import com.koktelo.catalog.repository.LikePattern;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.domain.UserStatus;
import com.koktelo.user.dto.AdminUserDtos.ManagedUser;
import com.koktelo.user.dto.AdminUserDtos.ModerationAction;
import com.koktelo.user.repository.ModerationActionStore;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 관리자 사용자 관리(1-Pager 011). 위계는 마스터 > 관리자 > 일반이고 자기 자신 · 마스터는 바꿀 수 없다(§2A).
 * 정지 · 영구 정지는 갱신 토큰을 모두 폐기해 바로 로그아웃시킨다(§2B). 모든 변경은 조치 내역을 남긴다.
 */
@Service
public class UserModerationService {

    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
    private static final DateTimeFormatter KST = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")
            .withZone(ZoneId.of("Asia/Seoul"));

    private final UserRepository userRepository;
    private final ModerationActionStore actions;
    private final RefreshTokenService refreshTokens;
    private final Clock clock;

    public UserModerationService(UserRepository userRepository, ModerationActionStore actions,
            RefreshTokenService refreshTokens, Clock clock) {
        this.userRepository = userRepository;
        this.actions = actions;
        this.refreshTokens = refreshTokens;
        this.clock = clock;
    }

    /** role: "member" = 일반, "staff" = 관리자 + 마스터, null = 전체. */
    @Transactional(readOnly = true)
    public PageResponse<ManagedUser> list(String query, String role, int page, int size) {
        String pattern = query == null || query.isBlank() ? "%" : LikePattern.contains(query);
        Set<UserRole> roles = switch (role == null ? "" : role) {
            case "member" -> EnumSet.of(UserRole.MEMBER);
            case "staff" -> EnumSet.of(UserRole.ADMIN, UserRole.MASTER);
            default -> EnumSet.allOf(UserRole.class);
        };
        return PageResponse.from(userRepository.searchForAdmin(pattern, roles, PageRequest.of(page, size, NEWEST)),
                ManagedUser::from);
    }

    @Transactional
    public void moderate(Long actorId, Long targetId, String status, String reason, Instant suspendedUntil) {
        User actor = find(actorId);
        User target = find(targetId);
        requireCanManage(actor, target);
        Instant now = clock.instant();
        UserStatus next = UserStatus.fromValue(status);
        if (next == UserStatus.SUSPENDED && (suspendedUntil == null || !suspendedUntil.isAfter(now))) {
            throw new ApiException(ErrorCode.SUSPEND_UNTIL_INVALID);
        }
        target.moderate(next, suspendedUntil, now);
        actions.add(targetId, actorId, actionCode(next), reason, target.getSuspendedUntil(), now);
        if (next != UserStatus.ACTIVE) {
            refreshTokens.revokeAllFor(targetId);
        }
    }

    /** 마스터 전용(경로 규칙). member ↔ admin만, 같은 역할이면 아무것도 하지 않는다. */
    @Transactional
    public void changeRole(Long actorId, Long targetId, String role) {
        User target = find(targetId);
        if (actorId.equals(targetId) || target.getRole() == UserRole.MASTER) {
            throw new ApiException(ErrorCode.MODERATION_NOT_ALLOWED);
        }
        UserRole next = UserRole.fromValue(role);
        if (next == target.getRole()) {
            return;
        }
        Instant now = clock.instant();
        target.changeRole(next, now);
        boolean grant = next == UserRole.ADMIN;
        actions.add(targetId, actorId, grant ? "grant_admin" : "revoke_admin",
                grant ? "마스터가 일반 관리자 권한을 부여함" : "마스터가 일반 관리자 권한을 회수함", null, now);
    }

    @Transactional(readOnly = true)
    public List<ModerationAction> history(Long targetId) {
        find(targetId);
        return actions.history(targetId).stream()
                .map(row -> new ModerationAction(String.valueOf(row.id()), label(row.action(), row.suspendedUntil()),
                        row.reason(), row.createdAt().toString()))
                .toList();
    }

    /** 화면이 action을 그대로 보여 주므로 한국어 문구로 바꾼다(1-Pager 011 §3). */
    static String label(String action, Instant suspendedUntil) {
        return switch (action) {
            case "suspend" -> "임시 정지(" + KST.format(suspendedUntil) + " KST까지)";
            case "ban" -> "영구 정지";
            case "restore" -> "정지 해제";
            case "grant_admin" -> "일반 관리자 권한 부여";
            case "revoke_admin" -> "관리자 권한 회수";
            default -> action;
        };
    }

    private static void requireCanManage(User actor, User target) {
        boolean allowed = !actor.getId().equals(target.getId())
                && target.getRole() != UserRole.MASTER
                && (actor.getRole() == UserRole.MASTER || target.getRole() == UserRole.MEMBER);
        if (!allowed) {
            throw new ApiException(ErrorCode.MODERATION_NOT_ALLOWED);
        }
    }

    private static String actionCode(UserStatus status) {
        return switch (status) {
            case SUSPENDED -> "suspend";
            case BANNED -> "ban";
            case ACTIVE -> "restore";
        };
    }

    private User find(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
    }
}
