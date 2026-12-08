package com.koktelo.auth.service;

import com.koktelo.auth.repository.PasswordResetTokenRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.AccountInputs;
import java.time.Clock;
import java.time.Instant;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 재설정 토큰으로 비밀번호를 바꾼다. 한 번 쓰거나 만료된 토큰은 거부한다.
 * 같은 트랜잭션에서 그 사용자의 갱신 토큰을 모두 폐기한다(다른 기기의 로그인도 끊김, ADR-002).
 * 요청(메일 발송)은 PasswordResetRequestService가 맡는다.
 */
@Service
@Transactional
public class PasswordResetService {

    private final PasswordResetTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final Clock clock;

    public PasswordResetService(
            PasswordResetTokenRepository tokenRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            RefreshTokenService refreshTokenService,
            Clock clock) {
        this.tokenRepository = tokenRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
        this.clock = clock;
    }

    public void reset(String rawToken, String newPassword) {
        AccountInputs.requirePasswordWithinLimit(newPassword);
        String encoded = passwordEncoder.encode(newPassword);
        Instant now = clock.instant();
        String hash = OpaqueTokens.hash(rawToken);
        Long userId = tokenRepository.findUserIdByTokenHash(hash).orElseThrow(PasswordResetService::invalid);
        User user = userRepository.findByIdForUpdate(userId).orElseThrow(PasswordResetService::invalid);
        if (tokenRepository.markUsedIfUsable(hash, now) == 0) {
            throw invalid();
        }
        user.changePasswordHash(encoded, now);
        refreshTokenService.revokeAllFor(user.getId());
    }

    private static ApiException invalid() {
        return new ApiException(ErrorCode.RESET_TOKEN_INVALID);
    }
}
