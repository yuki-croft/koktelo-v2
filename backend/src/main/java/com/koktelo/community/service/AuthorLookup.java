package com.koktelo.community.service;

import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import org.springframework.stereotype.Component;

/** 작성자 참조(추가 조회 없이 FK만 쓰는 프록시)와 현재 시각. PostCommandService의 생성자 인자를 줄이려고 묶었다. */
@Component
public class AuthorLookup {

    private final UserRepository userRepository;
    private final Clock clock;

    public AuthorLookup(UserRepository userRepository, Clock clock) {
        this.userRepository = userRepository;
        this.clock = clock;
    }

    User reference(Long userId) {
        return userRepository.getReferenceById(userId);
    }

    Instant now() {
        return clock.instant();
    }
}
