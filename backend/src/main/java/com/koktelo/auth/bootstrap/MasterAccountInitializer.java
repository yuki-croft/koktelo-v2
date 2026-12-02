package com.koktelo.auth.bootstrap;

import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.AccountInputs;
import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 서버 시작 시 마스터 계정이 없으면 한 번 만든다. 비밀번호가 코드 · 마이그레이션에 남지 않게 환경변수로 받는다.
 * 이미 같은 이메일의 계정이 있으면 아무것도 바꾸지 않는다. 로그에는 이메일 · 비밀번호를 남기지 않는다.
 */
@Component
public class MasterAccountInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MasterAccountInitializer.class);
    private final MasterAccountProperties properties;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public MasterAccountInitializer(
            MasterAccountProperties properties,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            Clock clock) {
        this.properties = properties;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.isConfigured()) {
            return;
        }
        String email = AccountInputs.normalizeEmail(properties.email());
        String nickname = AccountInputs.normalizeNickname(properties.nickname());
        if (userRepository.existsByEmail(email)) {
            log.info("event=master_account.exists");
            return;
        }
        if (userRepository.existsByNicknameIgnoreCase(nickname)) {
            log.warn("event=master_account.skipped reason=nickname_taken");
            return;
        }
        if (properties.password().length() < AccountInputs.PASSWORD_MIN_LENGTH) {
            log.warn("event=master_account.skipped reason=password_too_short");
            return;
        }
        AccountInputs.requirePasswordWithinLimit(properties.password());
        User master = userRepository.save(User.register(
                email, passwordEncoder.encode(properties.password()), nickname, UserRole.MASTER, clock.instant()));
        log.info("event=master_account.created userId={}", master.getId());
    }
}
