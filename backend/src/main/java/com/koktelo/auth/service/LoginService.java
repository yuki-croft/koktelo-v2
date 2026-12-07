package com.koktelo.auth.service;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import org.springframework.security.authentication.AccountStatusException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 이메일 · 비밀번호 확인(BCrypt, DaoAuthenticationProvider).
 * 틀리면 ApiException(INVALID_CREDENTIALS)을 던지고 컨트롤러가 실패를 집계한다.
 * 정지 계정은 비밀번호가 맞을 때만 정지 안내(403, 남은 날 포함)를
 * 보여 주고, 틀리면 일반 로그인 실패와 똑같이 답한다 — 비밀번호를 모르는 사람에게 계정 상태를 알려 주지 않는다.
 */
@Service
@Transactional(readOnly = true)
public class LoginService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public LoginService(AuthenticationManager authenticationManager, UserRepository userRepository,
            PasswordEncoder passwordEncoder, Clock clock) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    public User authenticate(String email, String password) {
        try {
            AuthenticatedUser principal = (AuthenticatedUser) authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(email, password)).getPrincipal();
            return userRepository.findById(principal.getId())
                    .orElseThrow(() -> new ApiException(ErrorCode.INVALID_CREDENTIALS));
        } catch (AccountStatusException blocked) {
            throw blockedLogin(email, password);
        } catch (BadCredentialsException wrong) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS);
        }
    }

    private ApiException blockedLogin(String email, String password) {
        return userRepository.findByEmail(email)
                .filter(user -> passwordEncoder.matches(password, user.getPasswordHash()))
                .map(user -> SuspensionNotice.of(user, clock.instant()))
                .orElseGet(() -> new ApiException(ErrorCode.INVALID_CREDENTIALS));
    }
}
