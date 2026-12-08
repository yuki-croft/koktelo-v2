package com.koktelo.user.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import com.koktelo.user.dto.MeResponse;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 로그인한 사용자 본인의 정보 조회 · 닉네임 변경. */
@Service
@Transactional
public class ProfileService {

    private final UserRepository userRepository;
    private final Clock clock;

    public ProfileService(UserRepository userRepository, Clock clock) {
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public MeResponse me(Long userId) {
        return MeResponse.from(load(userId));
    }

    public MeResponse changeNickname(Long userId, String rawNickname) {
        String nickname = AccountInputs.normalizeNickname(rawNickname);
        User user = load(userId);
        if (userRepository.existsByNicknameIgnoreCaseAndIdNot(nickname, userId)) {
            throw new ApiException(ErrorCode.NICKNAME_TAKEN);
        }
        user.changeNickname(nickname, clock.instant());
        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            // 확인과 저장 사이에 같은 닉네임이 먼저 저장된 경우. DB 유일 제약이 최종 판단이다.
            throw new ApiException(ErrorCode.NICKNAME_TAKEN);
        }
        return MeResponse.from(user);
    }

    public MeResponse changeMarketing(Long userId, boolean agreed) {
        User user = load(userId);
        user.changeMarketing(agreed, clock.instant());
        return MeResponse.from(user);
    }

    /** 세션은 남아 있지만 계정이 지워진 경우는 비로그인으로 본다. */
    private User load(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
    }
}
