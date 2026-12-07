package com.koktelo.auth.web;

import com.koktelo.auth.dto.AuthRequests;
import com.koktelo.auth.dto.AuthResponse;
import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.auth.service.AuthService;
import com.koktelo.auth.service.AuthTokenService;
import com.koktelo.auth.service.AuthTokenService.IssuedTokens;
import com.koktelo.auth.service.LoginService;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.dto.MeResponse;
import com.koktelo.user.service.ProfileService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 계약 AUTH_ACCOUNT_NOTIFICATIONS(JWT, ADR-002).
 * 비밀번호 재설정은 PasswordResetController에 있다.
 * 가입 · 로그인 · 갱신은 AuthResponse + 갱신 쿠키 + no-store. 쿠키를 쓰는 네 요청은 먼저 Origin을 검사한다.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final LoginService loginService;
    private final AuthTokenService authTokenService;
    private final ProfileService profileService;
    private final AuthWeb web;

    public AuthController(
            AuthService authService,
            LoginService loginService,
            AuthTokenService authTokenService,
            ProfileService profileService,
            AuthWeb web) {
        this.authService = authService;
        this.loginService = loginService;
        this.authTokenService = authTokenService;
        this.profileService = profileService;
        this.web = web;
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> signup(@Valid @RequestBody AuthRequests.Signup body,
            HttpServletRequest request, HttpServletResponse response) {
        web.origins().check(request);
        web.captcha().requireForSignup(body.captchaToken(), request);
        var user = authService.signup(body.email(), body.nickname(), body.password(), body.marketingAgreed());
        return respond(authTokenService.signIn(user), response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthRequests.Login body,
            HttpServletRequest request, HttpServletResponse response) {
        web.origins().check(request);
        web.captcha().checkLogin(body.captchaToken(), request);
        User user;
        try {
            user = loginService.authenticate(body.email(), body.password());
        } catch (ApiException exception) {
            if (exception.errorCode() == ErrorCode.INVALID_CREDENTIALS) {
                web.captcha().recordLoginFailure(request);
            }
            throw exception;
        }
        return respond(authTokenService.signIn(user), response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
        web.origins().check(request);
        try {
            return respond(authTokenService.refresh(web.cookies().read(request)), response);
        } catch (ApiException exception) {
            web.cookies().clear(response);
            throw exception;
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        web.origins().check(request);
        authTokenService.logout(web.cookies().read(request));
        web.cookies().clear(response);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public MeResponse me(@AuthenticationPrincipal AuthenticatedUser user) {
        return profileService.me(user.getId());
    }

    private ResponseEntity<AuthResponse> respond(IssuedTokens tokens, HttpServletResponse response) {
        web.cookies().write(response, tokens.refreshToken());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new AuthResponse(tokens.accessToken(), MeResponse.from(tokens.user())));
    }
}
