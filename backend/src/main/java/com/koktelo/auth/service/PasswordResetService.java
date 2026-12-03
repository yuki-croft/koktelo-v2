package com.koktelo.auth.service;

import com.koktelo.auth.domain.PasswordResetToken;
import com.koktelo.auth.repository.PasswordResetTokenRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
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
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final Clock clock;

    public PasswordResetService(
            PasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            RefreshTokenService refreshTokenService,
            Clock clock) {
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
        this.clock = clock;
    }

    public void reset(String rawToken, String newPassword) {
        AccountInputs.requirePasswordWithinLimit(newPassword);
        Instant now = clock.instant();
        PasswordResetToken token = tokenRepository.findByTokenHash(OpaqueTokens.hash(rawToken))
                .filter(candidate -> candidate.isUsable(now))
                .orElseThrow(() -> new ApiException(ErrorCode.RESET_TOKEN_INVALID));
        User user = token.getUser();
        user.changePasswordHash(passwordEncoder.encode(newPassword), now);
        token.markUsed(now);
        refreshTokenService.revokeAllFor(user.getId());
    }
}
