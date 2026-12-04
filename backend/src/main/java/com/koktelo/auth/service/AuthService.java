package com.koktelo.auth.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.AccountInputs;
import java.time.Clock;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 회원 가입. 로그인은 LoginService, 토큰 발급은 AuthTokenService가 맡는다. */
@Service
@Transactional
public class AuthService {

    private static final String NICKNAME_CONSTRAINT = "uk_users_nickname_lower";
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, Clock clock) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    /** 지금 가입 화면이 보여 주는 약관 판. 약관 문구를 바꾸면 함께 올린다(frontend TERMS_VERSION과 같다). */
    public static final String TERMS_VERSION = "2026-12-04";

    public User signup(String rawEmail, String rawNickname, String password) {
        return signup(rawEmail, rawNickname, password, false);
    }

    /** 필수 약관 동의는 요청 검증(@AssertTrue)이 보장한다. 마케팅 수신 동의는 선택이다. */
    public User signup(String rawEmail, String rawNickname, String password, boolean marketingAgreed) {
        String email = AccountInputs.normalizeEmail(rawEmail);
        String nickname = AccountInputs.normalizeNickname(rawNickname);
        AccountInputs.requirePasswordWithinLimit(password);
        if (userRepository.existsByEmail(email)) {
            throw new ApiException(ErrorCode.EMAIL_TAKEN);
        }
        if (userRepository.existsByNicknameIgnoreCase(nickname)) {
            throw new ApiException(ErrorCode.NICKNAME_TAKEN);
        }
        User user = User.register(email, passwordEncoder.encode(password), nickname, UserRole.MEMBER, clock.instant());
        user.agreeTerms(TERMS_VERSION, marketingAgreed, clock.instant());
        try {
            return userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            // 위의 확인과 저장 사이에 같은 값이 먼저 저장된 경우(동시 가입). DB 유일 제약이 최종 판단이다.
            throw new ApiException(conflictCode(exception));
        }
    }

    static ErrorCode conflictCode(DataIntegrityViolationException exception) {
        String message = String.valueOf(exception.getMostSpecificCause().getMessage());
        return message.contains(NICKNAME_CONSTRAINT) ? ErrorCode.NICKNAME_TAKEN : ErrorCode.EMAIL_TAKEN;
    }
}
