package com.koktelo.auth.service;

import com.koktelo.auth.domain.PasswordResetToken;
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
 * 비밀번호 재설정. 요청은 가입 여부와 관계없이 같은 결과(204)를 돌려준다(계약).
 * 토큰 원문은 링크로만 전달하고 DB에는 해시만 저장한다. 한 번 쓰거나 만료되면 거부한다.
 */
@Service
@Transactional
public class PasswordResetService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetMailer mailer;
    private final PasswordResetProperties properties;
    private final Clock clock;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            PasswordResetMailer mailer,
            PasswordResetProperties properties,
            Clock clock) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailer = mailer;
        this.properties = properties;
        this.clock = clock;
    }

    public void request(String rawEmail) {
        userRepository.findByEmail(AccountInputs.normalizeEmail(rawEmail)).ifPresent(this::issue);
    }

    public void reset(String rawToken, String newPassword) {
        AccountInputs.requirePasswordWithinLimit(newPassword);
        Instant now = clock.instant();
        PasswordResetToken token = tokenRepository.findByTokenHash(ResetTokens.hash(rawToken))
                .filter(candidate -> candidate.isUsable(now))
                .orElseThrow(() -> new ApiException(ErrorCode.RESET_TOKEN_INVALID));
        token.getUser().changePasswordHash(passwordEncoder.encode(newPassword), now);
        token.markUsed(now);
    }

    private void issue(User user) {
        Instant now = clock.instant();
        tokenRepository.deleteByUserAndUsedAtIsNull(user);
        String rawToken = ResetTokens.generate();
        tokenRepository.save(PasswordResetToken.issue(user, ResetTokens.hash(rawToken),
                now.plus(properties.tokenTtl()), now));
        mailer.send(user.getEmail(), properties.linkFor(rawToken));
    }
}
