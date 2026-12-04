package com.koktelo.admin.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.web.PageDefaults;
import com.koktelo.common.web.PageResponse;
import com.koktelo.user.dto.AdminUserDtos.ManagedUser;
import com.koktelo.user.dto.AdminUserDtos.ModerationAction;
import com.koktelo.user.dto.AdminUserDtos.ModerationInput;
import com.koktelo.user.dto.AdminUserDtos.RoleInput;
import com.koktelo.user.service.UserModerationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 /admin/users. 경로 권한은 SecurityConfig(관리자 · 마스터, role 변경은 마스터), 대상별 위계는 서비스가 본다. */
@RestController
@RequestMapping("/api/v1/admin/users")
public class AdminUserController {

    private final UserModerationService moderationService;

    public AdminUserController(UserModerationService moderationService) {
        this.moderationService = moderationService;
    }

    @GetMapping
    public PageResponse<ManagedUser> list(@Valid @ModelAttribute UserQuery query) {
        return moderationService.list(query.q(), query.roleOrNull(), query.pageOrDefault(), query.sizeOrDefault());
    }

    @PatchMapping("/{id}/moderation")
    public ResponseEntity<Void> moderate(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable Long id,
            @Valid @RequestBody ModerationInput input) {
        moderationService.moderate(actor.getId(), id, input.status(), input.reason(), input.suspendedUntil());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/moderation-history")
    public List<ModerationAction> history(@PathVariable Long id) {
        return moderationService.history(id);
    }

    @PatchMapping("/{id}/role")
    public ResponseEntity<Void> changeRole(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable Long id,
            @Valid @RequestBody RoleInput input) {
        moderationService.changeRole(actor.getId(), id, input.role());
        return ResponseEntity.noContent().build();
    }

    /** q(닉네임 · 이메일) · role(member | staff) · page · size. */
    public record UserQuery(
            @Size(max = 100, message = "검색어는 100자 이하로 입력해 주세요.")
            String q,
            @Pattern(regexp = "|member|staff", message = "알 수 없는 계정 유형이에요.")
            String role,
            @Min(value = 0, message = "page는 0 이상이어야 해요.")
            Integer page,
            @Min(value = 1, message = "size는 1 이상이어야 해요.")
            @Max(value = PageDefaults.MAX_SIZE, message = "size는 100 이하여야 해요.")
            Integer size) {

        String roleOrNull() {
            return role == null || role.isBlank() ? null : role;
        }

        int pageOrDefault() {
            return page == null ? 0 : page;
        }

        int sizeOrDefault() {
            return size == null ? PageDefaults.SIZE : size;
        }
    }
}
