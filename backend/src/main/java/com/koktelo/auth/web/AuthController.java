package com.koktelo.auth.web;

import com.koktelo.auth.dto.AuthRequests;
import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.auth.security.SessionAuthenticator;
import com.koktelo.auth.service.AuthService;
import com.koktelo.auth.service.PasswordResetService;
import com.koktelo.user.domain.User;
import com.koktelo.user.dto.MeResponse;
import com.koktelo.user.service.ProfileService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 SECTION AUTH_ACCOUNT_NOTIFICATIONS의 인증 경로. GET /auth/csrf는 CsrfController에 있다. */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final ProfileService profileService;
    private final SessionAuthenticator sessionAuthenticator;

    public AuthController(
            AuthService authService,
            PasswordResetService passwordResetService,
            ProfileService profileService,
            SessionAuthenticator sessionAuthenticator) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.profileService = profileService;
        this.sessionAuthenticator = sessionAuthenticator;
    }

    @PostMapping("/signup")
    public MeResponse signup(
            @Valid @RequestBody AuthRequests.Signup body, HttpServletRequest request, HttpServletResponse response) {
        User user = authService.signup(body.email(), body.nickname(), body.password());
        sessionAuthenticator.loginAs(user, request, response);
        return MeResponse.from(user);
    }

    @PostMapping("/login")
    public MeResponse login(
            @Valid @RequestBody AuthRequests.Login body, HttpServletRequest request, HttpServletResponse response) {
        AuthenticatedUser user = sessionAuthenticator.login(body.email(), body.password(), request, response);
        return profileService.me(user.getId());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        sessionAuthenticator.logout(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public MeResponse me(@AuthenticationPrincipal AuthenticatedUser user) {
        return profileService.me(user.getId());
    }

    @PostMapping("/password-reset-requests")
    public ResponseEntity<Void> requestPasswordReset(@Valid @RequestBody AuthRequests.PasswordResetRequest body) {
        passwordResetService.request(body.email());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/password-resets")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody AuthRequests.PasswordReset body) {
        passwordResetService.reset(body.token(), body.password());
        return ResponseEntity.noContent().build();
    }
}
