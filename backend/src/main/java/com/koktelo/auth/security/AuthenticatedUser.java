package com.koktelo.auth.security;

import com.koktelo.user.domain.User;
import java.io.Serial;
import java.io.Serializable;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.CredentialsContainer;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * 인증된 사용자(로그인 확인 · JWT 요청마다 생성). 비밀번호 해시는 인증 직후 지운다(eraseCredentials).
 * 닉네임처럼 바뀌는 값은 넣지 않고, 필요할 때 id로 DB에서 다시 읽는다.
 */
public class AuthenticatedUser implements UserDetails, CredentialsContainer, Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private final Long id;
    private final String email;
    private final String role;
    private final boolean locked;
    private String passwordHash;

    private AuthenticatedUser(Long id, String email, String passwordHash, String role, boolean locked) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.locked = locked;
    }

    public static AuthenticatedUser from(User user, Instant now) {
        return new AuthenticatedUser(
                user.getId(), user.getEmail(), user.getPasswordHash(), user.getRole().authority(),
                user.isLoginBlocked(now));
    }

    public Long getId() {
        return id;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority(role));
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonLocked() {
        return !locked;
    }

    @Override
    public void eraseCredentials() {
        passwordHash = null;
    }
}
