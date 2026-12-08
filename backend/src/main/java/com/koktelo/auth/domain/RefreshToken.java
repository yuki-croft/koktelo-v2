package com.koktelo.auth.domain;

import com.koktelo.user.domain.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.DynamicUpdate;

/**
 * 갱신 토큰(ADR-002). 원문은 쿠키에만 있고 DB에는 SHA-256 해시만 둔다.
 * 갱신하면 rotated_at을 남기고 같은 family_id로 새 행을 만든다. 로그아웃 · 탈취 탐지 시 family 전체에 revoked_at을 쓴다.
 */
@Entity
@Table(name = "refresh_tokens")
@DynamicUpdate
public class RefreshToken {

    private static final String TIMESTAMPTZ = "timestamptz";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "family_id", nullable = false, updatable = false)
    private UUID familyId;

    @Column(name = "token_hash", nullable = false, unique = true, updatable = false)
    private String tokenHash;

    @Column(name = "auth_version", nullable = false, updatable = false)
    private int authVersion;

    @Column(name = "expires_at", nullable = false, columnDefinition = TIMESTAMPTZ)
    private Instant expiresAt;

    @Column(name = "rotated_at", columnDefinition = TIMESTAMPTZ)
    private Instant rotatedAt;

    @Column(name = "revoked_at", columnDefinition = TIMESTAMPTZ)
    private Instant revokedAt;

    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = TIMESTAMPTZ)
    private Instant createdAt;

    protected RefreshToken() {
    }

    public static RefreshToken issue(User user, UUID familyId, String tokenHash, Instant expiresAt, Instant now) {
        RefreshToken token = new RefreshToken();
        token.user = user;
        token.familyId = familyId;
        token.tokenHash = tokenHash;
        token.authVersion = user.getAuthVersion();
        token.expiresAt = expiresAt;
        token.createdAt = now;
        return token;
    }

    /** 갱신 요청에 대한 판정. 순서가 중요하다: 폐기 → 만료 → 회전 여부. */
    public State stateAt(Instant now, Duration reuseGrace) {
        if (revokedAt != null) {
            return State.REVOKED;
        }
        if (!expiresAt.isAfter(now)) {
            return State.EXPIRED;
        }
        if (rotatedAt == null) {
            return State.ACTIVE;
        }
        return rotatedAt.plus(reuseGrace).isAfter(now) ? State.ROTATED_WITHIN_GRACE : State.REUSED;
    }

    public void markRotated(Instant now) {
        if (rotatedAt == null) {
            rotatedAt = now;
        }
    }

    public User getUser() {
        return user;
    }

    public UUID getFamilyId() {
        return familyId;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public int getAuthVersion() {
        return authVersion;
    }

    public Instant getRevokedAt() {
        return revokedAt;
    }

    public Instant getRotatedAt() {
        return rotatedAt;
    }

    /** ROTATED_WITHIN_GRACE: 다른 탭이 방금 같은 쿠키로 갱신한 경우(1-Pager 002 탭 경합). REUSED: 탈취 의심. */
    public enum State {
        ACTIVE, ROTATED_WITHIN_GRACE, REUSED, EXPIRED, REVOKED
    }
}
