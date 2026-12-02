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
import java.time.Instant;

/** 비밀번호 재설정 토큰. 원문은 메일 링크에만 있고 DB에는 SHA-256 해시만 둔다. 한 번 쓰면 끝난다. */
@Entity
@Table(name = "password_reset_tokens")
public class PasswordResetToken {

    private static final String TIMESTAMPTZ = "timestamptz";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "token_hash", nullable = false, unique = true)
    private String tokenHash;

    @Column(name = "expires_at", nullable = false, columnDefinition = TIMESTAMPTZ)
    private Instant expiresAt;

    @Column(name = "used_at", columnDefinition = TIMESTAMPTZ)
    private Instant usedAt;

    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = TIMESTAMPTZ)
    private Instant createdAt;

    protected PasswordResetToken() {
    }

    public static PasswordResetToken issue(User user, String tokenHash, Instant expiresAt, Instant now) {
        PasswordResetToken token = new PasswordResetToken();
        token.user = user;
        token.tokenHash = tokenHash;
        token.expiresAt = expiresAt;
        token.createdAt = now;
        return token;
    }

    public boolean isUsable(Instant now) {
        return usedAt == null && expiresAt.isAfter(now);
    }

    public void markUsed(Instant now) {
        this.usedAt = now;
    }

    public User getUser() {
        return user;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getUsedAt() {
        return usedAt;
    }
}
