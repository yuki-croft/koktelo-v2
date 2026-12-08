package com.koktelo.auth.repository;

import com.koktelo.auth.domain.PasswordResetToken;
import com.koktelo.user.domain.User;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    @Query("select t.user.id from PasswordResetToken t where t.tokenHash = :hash")
    Optional<Long> findUserIdByTokenHash(@Param("hash") String hash);

    /** 잠근 사용자를 영속성 컨텍스트에 남겨 같은 트랜잭션에서 비밀번호를 저장한다. */
    @Modifying(flushAutomatically = true)
    @Query("update PasswordResetToken t set t.usedAt = :now "
            + "where t.tokenHash = :hash and t.usedAt is null and t.expiresAt > :now")
    int markUsedIfUsable(@Param("hash") String hash, @Param("now") Instant now);

    @Transactional
    @Modifying
    @Query("delete from PasswordResetToken t where t.expiresAt < :before")
    int deleteExpiredBefore(@Param("before") Instant before);

    /** 새 토큰을 내기 전에 아직 쓰지 않은 이전 토큰을 지운다(가장 최근 링크만 유효). */
    void deleteByUserAndUsedAtIsNull(User user);
}
