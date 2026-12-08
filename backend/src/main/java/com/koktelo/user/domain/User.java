package com.koktelo.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * 회원 계정. 시각 칼럼은 TIMESTAMPTZ이며 columnDefinition으로 이름을 맞춰
 * ddl-auto=validate가 timestamptz와 Instant 매핑을 같은 형식으로 인식하게 한다.
 */
@Entity
@Table(name = "users")
public class User {

    private static final String TIMESTAMPTZ = "timestamptz";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "auth_version", nullable = false)
    private int authVersion;

    @Column(nullable = false)
    private String nickname;

    @Column(nullable = false)
    private UserRole role;

    @Column(nullable = false)
    private UserStatus status;

    @Column(name = "suspended_until", columnDefinition = TIMESTAMPTZ)
    private Instant suspendedUntil;

    /** 필수 약관 동의 시각 · 판(V13). 가입할 때 정해지고 바뀌지 않는다. */
    @Column(name = "terms_agreed_at", updatable = false, columnDefinition = TIMESTAMPTZ)
    private Instant termsAgreedAt;

    @Column(name = "terms_version", updatable = false)
    private String termsVersion;

    /** 마케팅 정보 수신 동의 시각(선택). 동의하지 않았으면 null */
    @Column(name = "marketing_agreed_at", columnDefinition = TIMESTAMPTZ)
    private Instant marketingAgreedAt;

    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = TIMESTAMPTZ)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, columnDefinition = TIMESTAMPTZ)
    private Instant updatedAt;

    protected User() {
    }

    /** 이메일 · 닉네임은 정규화된 값, 비밀번호는 해시가 들어온다. */
    public static User register(String email, String passwordHash, String nickname, UserRole role, Instant now) {
        User user = new User();
        user.email = email;
        user.passwordHash = passwordHash;
        user.nickname = nickname;
        user.role = role;
        user.status = UserStatus.ACTIVE;
        user.createdAt = now;
        user.updatedAt = now;
        return user;
    }

    /** 가입 약관 동의를 남긴다. 필수 약관은 가입 조건이라 항상 남고, 마케팅 수신은 고른 경우에만 남긴다. */
    public void agreeTerms(String version, boolean marketing, Instant now) {
        this.termsAgreedAt = now;
        this.termsVersion = version;
        this.marketingAgreedAt = marketing ? now : null;
    }

    public Instant getTermsAgreedAt() {
        return termsAgreedAt;
    }

    public String getTermsVersion() {
        return termsVersion;
    }

    public Instant getMarketingAgreedAt() {
        return marketingAgreedAt;
    }

    /** 수신 동의가 이미 있으면 최초 동의 시각을 유지한다. */
    public void changeMarketing(boolean agreed, Instant now) {
        if (agreed && marketingAgreedAt == null) {
            marketingAgreedAt = now;
        } else if (!agreed) {
            marketingAgreedAt = null;
        }
        updatedAt = now;
    }

    public void changeNickname(String nickname, Instant now) {
        this.nickname = nickname;
        this.updatedAt = now;
    }

    public void changePasswordHash(String passwordHash, Instant now) {
        this.passwordHash = passwordHash;
        this.updatedAt = now;
        this.authVersion++;
    }

    public int getAuthVersion() {
        return authVersion;
    }

    /** 관리자 조치(1-Pager 011). 정지가 아니면 종료 시각을 비운다. */
    public void moderate(UserStatus status, Instant suspendedUntil, Instant now) {
        this.status = status;
        this.suspendedUntil = status == UserStatus.SUSPENDED ? suspendedUntil : null;
        this.updatedAt = now;
    }

    /** 일반 관리자 부여 · 회수. 마스터 지정은 이 경로로 하지 않는다. */
    public void changeRole(UserRole role, Instant now) {
        this.role = role;
        this.updatedAt = now;
    }

    /** 로그인을 막아야 하는 상태인가. 기간이 지난 정지는 막지 않는다. */
    public boolean isLoginBlocked(Instant now) {
        return switch (status) {
            case ACTIVE -> false;
            case BANNED -> true;
            case SUSPENDED -> suspendedUntil == null || suspendedUntil.isAfter(now);
        };
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getNickname() {
        return nickname;
    }

    public UserRole getRole() {
        return role;
    }

    public UserStatus getStatus() {
        return status;
    }

    public Instant getSuspendedUntil() {
        return suspendedUntil;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
