package com.koktelo.auth.security;

import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.AccountInputs;
import java.time.Clock;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** 로그인 시 이메일로 사용자를 읽는다. 정지 여부는 이 시점의 시각으로 판단한다. */
@Component
public class KokteloUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final Clock clock;

    public KokteloUserDetailsService(UserRepository userRepository, Clock clock) {
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) {
        return userRepository.findByEmail(AccountInputs.normalizeEmail(username))
                .map(user -> AuthenticatedUser.from(user, clock.instant()))
                // 메시지는 응답에 나가지 않는다. 없는 계정은 BadCredentials로 바뀐다(가입 여부 노출 방지).
                .orElseThrow(() -> new UsernameNotFoundException("user not found"));
    }
}
