package com.koktelo.auth.service;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 이메일 · 비밀번호 확인(BCrypt, DaoAuthenticationProvider).
 * 실패하면 BadCredentials(→ 401 INVALID_CREDENTIALS) · AccountStatus(→ 403 ACCOUNT_SUSPENDED) 예외가 난다.
 */
@Service
@Transactional(readOnly = true)
public class LoginService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;

    public LoginService(AuthenticationManager authenticationManager, UserRepository userRepository) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
    }

    public User authenticate(String email, String password) {
        AuthenticatedUser principal = (AuthenticatedUser) authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(email, password)).getPrincipal();
        return userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_CREDENTIALS));
    }
}
