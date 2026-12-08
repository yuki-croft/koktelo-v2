package com.koktelo.auth.service;

import com.koktelo.auth.domain.RefreshToken;
import com.koktelo.auth.repository.RefreshTokenRepository;
import com.koktelo.auth.token.JwtProperties;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 갱신 토큰 발급 · 회전 · 폐기(1-Pager 002 B1). 원문은 반환만 하고 저장하지 않는다.
 * 실패한 갱신은 모두 SESSION_EXPIRED(401)로 같게 응답한다. 이유는 로그에만 남긴다(토큰 값은 남기지 않음).
 */
@Service
@Transactional
public class RefreshTokenService {

    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);

    private final RefreshTokenRepository repository;
    private final JwtProperties properties;
    private final Clock clock;

    public RefreshTokenService(RefreshTokenRepository repository, JwtProperties properties, Clock clock) {
        this.repository = repository;
        this.properties = properties;
        this.clock = clock;
    }

    /** 새 로그인(가입 · 로그인): 새 family를 시작한다. */
    public String startFamily(User user) {
        return issue(user, UUID.randomUUID(), clock.instant());
    }

    /** 회전: 제시한 토큰을 소비하고 같은 family의 새 토큰을 돌려준다. */
    @Transactional(noRollbackFor = ApiException.class)
    public Rotation rotate(String rawToken) {
        Instant now = clock.instant();
        RefreshToken current = find(rawToken).orElseThrow(() -> expired("unknown"));
        User user = current.getUser();
        switch (current.stateAt(now, properties.refreshReuseGrace())) {
            case ACTIVE, ROTATED_WITHIN_GRACE -> {
                if (user.isLoginBlocked(now)) {
                    repository.revokeFamily(current.getFamilyId(), now);
                    throw expired("blocked");
                }
                if (current.getAuthVersion() != user.getAuthVersion()) {
                    repository.revokeFamily(current.getFamilyId(), now);
                    throw expired("auth_version");
                }
                current.markRotated(now);
                return new Rotation(user, issue(user, current.getFamilyId(), now));
            }
            case REUSED -> {
                repository.revokeFamily(current.getFamilyId(), now);
                log.warn("event=auth.refresh.reuse_detected userId={}", user.getId());
                throw expired("reused");
            }
            default -> throw expired(current.getRevokedAt() != null ? "revoked" : "expired");
        }
    }

    /** 로그아웃: 쿠키가 없거나 모르는 값이어도 조용히 끝낸다(계약: 반복 요청도 204). */
    public void revokeFamilyOf(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        find(rawToken).ifPresent(token -> repository.revokeFamily(token.getFamilyId(), clock.instant()));
    }

    /** 비밀번호 재설정 · 정지: 모든 기기의 로그인을 끊는다. 호출한 쪽 트랜잭션에 참여한다. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void revokeAllFor(Long userId) {
        repository.revokeAllForUser(userId, clock.instant());
    }

    private String issue(User user, UUID familyId, Instant now) {
        String raw = OpaqueTokens.generate();
        repository.save(RefreshToken.issue(user, familyId, OpaqueTokens.hash(raw), now.plus(properties.refreshTtl()), now));
        return raw;
    }

    private Optional<RefreshToken> find(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return Optional.empty();
        }
        return repository.findByTokenHash(OpaqueTokens.hash(rawToken));
    }

    private static ApiException expired(String reason) {
        log.info("event=auth.refresh.rejected reason={}", reason);
        return new ApiException(ErrorCode.SESSION_EXPIRED);
    }

    public record Rotation(User user, String refreshToken) {
    }
}
