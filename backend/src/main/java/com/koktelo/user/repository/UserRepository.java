package com.koktelo.user.repository;

import com.koktelo.user.domain.User;
import com.koktelo.user.domain.UserRole;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

    /** email은 소문자로 정규화한 값을 넘긴다. */
    Optional<User> findByEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.email = :email")
    Optional<User> findByEmailForUpdate(@Param("email") String email);

    boolean existsByEmail(String email);

    boolean existsByNicknameIgnoreCase(String nickname);

    boolean existsByNicknameIgnoreCaseAndIdNot(String nickname, Long id);

    /** 관리자 사용자 목록. pattern은 LikePattern.contains로 만든 소문자 패턴("%"면 전체). */
    @Query("select u from User u where u.role in :roles "
            + "and (lower(u.email) like :pattern escape '\\' or lower(u.nickname) like :pattern escape '\\')")
    Page<User> searchForAdmin(@Param("pattern") String pattern, @Param("roles") Collection<UserRole> roles,
            Pageable pageable);
}
