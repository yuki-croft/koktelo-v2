package com.koktelo.support;

import static org.mockito.BDDMockito.given;

import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import com.koktelo.user.repository.UserRepository;
import java.time.Instant;
import java.util.Optional;
import org.springframework.test.util.ReflectionTestUtils;

/** @WebMvcTest에서 Bearer 토큰의 sub로 조회될 사용자를 대역 저장소에 등록한다. */
public final class TestUsers {

    private TestUsers() {
    }

    public static User activeMember(UserRepository userRepository, long id) {
        User user = User.register("user" + id + "@example.com", "{bcrypt}x", "user" + id, UserRole.MEMBER,
                Instant.parse("2026-12-01T00:00:00Z"));
        ReflectionTestUtils.setField(user, "id", id);
        given(userRepository.findById(id)).willReturn(Optional.of(user));
        return user;
    }
}
