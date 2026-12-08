package com.koktelo.auth.security;

import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;

/**
 * 서명 · 만료가 검증된 JWT의 sub로 사용자를 다시 읽는다(1-Pager 002 C1).
 * 역할 · 정지 상태는 토큰이 아니라 DB 값을 쓴다. 사용자가 없거나 이용 제한이면 401로 끝내
 * 프론트가 갱신을 시도하게 하고, 갱신도 같은 이유로 거부된다.
 * 컨트롤러는 지금처럼 @AuthenticationPrincipal AuthenticatedUser를 받는다.
 */
@Component
public class UserJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserRepository userRepository;
    private final Clock clock;

    public UserJwtAuthenticationConverter(UserRepository userRepository, Clock clock) {
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Instant now = clock.instant();
        Long userId = userId(jwt.getSubject());
        User user = userId == null ? null : userRepository.findById(userId).orElse(null);
        if (user == null || user.isLoginBlocked(now) || versionOf(jwt) != user.getAuthVersion()) {
            throw new InvalidBearerTokenException("사용할 수 없는 계정의 토큰");
        }
        AuthenticatedUser principal = AuthenticatedUser.from(user, now);
        principal.eraseCredentials();
        return UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());
    }

    /** 배포 이전 토큰의 버전은 0이다. 숫자가 아닌 값은 거절한다. */
    private static int versionOf(Jwt jwt) {
        Object value = jwt.getClaims().get("ver");
        if (value == null) {
            return 0;
        }
        return value instanceof Number number ? number.intValue() : -1;
    }

    private static Long userId(String subject) {
        try {
            return subject == null ? null : Long.valueOf(subject);
        } catch (NumberFormatException exception) {
            return null;
        }
    }
}
