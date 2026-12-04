package com.koktelo.community.service;

import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import org.springframework.stereotype.Component;

/** 작성자 참조(추가 조회 없이 FK만 쓰는 프록시) · 닉네임 · 현재 시각. 서비스의 생성자 인자를 줄이려고 묶었다. */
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

    /** 알림 문구용 닉네임(현재 사용자 1건, PK 조회). */
    String nickname(Long userId) {
        return userRepository.findById(userId).map(User::getNickname).orElse("알 수 없음");
    }

    Instant now() {
        return clock.instant();
    }
}
