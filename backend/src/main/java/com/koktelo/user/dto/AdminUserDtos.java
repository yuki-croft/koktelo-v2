package com.koktelo.user.dto;

import com.koktelo.user.domain.User;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/** 관리자 사용자 관리 응답 · 입력(1-Pager 011). 응답 모양은 types.ts의 ManagedUser · ModerationAction과 같다. */
public final class AdminUserDtos {

    private AdminUserDtos() {
    }

    /** ManagedUser = Me { id, nickname, email, role, joinedAt } + status, suspendedUntil(평면 JSON). */
    public record ManagedUser(String id, String nickname, String email, String role, String joinedAt, String status,
            String suspendedUntil) {

        public static ManagedUser from(User user) {
            MeResponse me = MeResponse.from(user);
            return new ManagedUser(me.id(), me.nickname(), me.email(), me.role(), me.joinedAt(),
                    user.getStatus().value(),
                    user.getSuspendedUntil() == null ? null : user.getSuspendedUntil().toString());
        }
    }

    public record ModerationAction(String id, String action, String reason, String createdAt) {
    }

    public record ModerationInput(
            @NotNull(message = "변경할 상태를 선택해 주세요.")
            @Pattern(regexp = "active|suspended|banned", message = "알 수 없는 상태예요.")
            String status,
            @NotBlank(message = "조치 사유를 입력해 주세요.")
            @Size(max = 240, message = "조치 사유는 240자 이하로 입력해 주세요.")
            String reason,
            Instant suspendedUntil) {

        public ModerationInput {
            reason = reason == null ? null : reason.strip();
        }
    }

    public record RoleInput(
            @NotNull(message = "변경할 권한을 선택해 주세요.")
            @Pattern(regexp = "member|admin", message = "일반 사용자 또는 일반 관리자만 지정할 수 있어요.")
            String role) {
    }
}
