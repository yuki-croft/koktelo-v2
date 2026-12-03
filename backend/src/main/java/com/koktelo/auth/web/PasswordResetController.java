package com.koktelo.auth.web;

import com.koktelo.auth.dto.AuthRequests;
import com.koktelo.auth.service.PasswordResetRequestService;
import com.koktelo.auth.service.PasswordResetService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 비밀번호 재설정(PUBLIC, 쿠키 · Bearer 없음). 성공하면 그 사용자의 갱신 토큰을 모두 폐기한다. */
@RestController
@RequestMapping("/api/v1/auth")
public class PasswordResetController {

    private final PasswordResetRequestService requestService;
    private final PasswordResetService passwordResetService;

    public PasswordResetController(
            PasswordResetRequestService requestService, PasswordResetService passwordResetService) {
        this.requestService = requestService;
        this.passwordResetService = passwordResetService;
    }

    @PostMapping("/password-reset-requests")
    public ResponseEntity<Void> requestPasswordReset(@Valid @RequestBody AuthRequests.PasswordResetRequest body) {
        requestService.request(body.email());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/password-resets")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody AuthRequests.PasswordReset body) {
        passwordResetService.reset(body.token(), body.password());
        return ResponseEntity.noContent().build();
    }
}
