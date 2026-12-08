package com.koktelo.auth.service;

import com.koktelo.auth.domain.PasswordResetToken;
import com.koktelo.auth.repository.PasswordResetTokenRepository;
import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.AccountInputs;
import java.time.Clock;
import java.time.Instant;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 비밀번호 재설정 요청. 가입 여부와 관계없이 같은 결과(204)를 돌려준다(계약).
 * 토큰 원문은 링크로만 전달하고 DB에는 해시만 저장한다. 이전에 발급한 미사용 토큰은 지운다.
 */
@Service
@Transactional
public class PasswordResetRequestService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final ApplicationEventPublisher events;
    private final PasswordResetProperties properties;
    private final Clock clock;

    public PasswordResetRequestService(
            UserRepository userRepository,
            PasswordResetTokenRepository tokenRepository,
            ApplicationEventPublisher events,
            PasswordResetProperties properties,
            Clock clock) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.events = events;
        this.properties = properties;
        this.clock = clock;
    }

    public void request(String rawEmail) {
        userRepository.findByEmailForUpdate(AccountInputs.normalizeEmail(rawEmail)).ifPresent(this::issue);
    }

    private void issue(User user) {
        Instant now = clock.instant();
        tokenRepository.deleteByUserAndUsedAtIsNull(user);
        String rawToken = OpaqueTokens.generate();
        tokenRepository.save(PasswordResetToken.issue(user, OpaqueTokens.hash(rawToken),
                now.plus(properties.tokenTtl()), now));
        events.publishEvent(new PasswordResetMailRequested(user.getEmail(), properties.linkFor(rawToken)));
    }
}
