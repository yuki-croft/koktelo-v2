package com.koktelo.auth.repository;

import com.koktelo.auth.domain.PasswordResetToken;
import com.koktelo.user.domain.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    @EntityGraph(attributePaths = "user")
    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    /** 새 토큰을 내기 전에 아직 쓰지 않은 이전 토큰을 지운다(가장 최근 링크만 유효). */
    void deleteByUserAndUsedAtIsNull(User user);
}
