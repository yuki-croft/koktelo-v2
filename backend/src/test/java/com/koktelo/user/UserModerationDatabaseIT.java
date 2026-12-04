package com.koktelo.user;

import static org.assertj.core.api.Assertions.assertThat;

import com.koktelo.auth.service.AuthService;
import com.koktelo.auth.service.RefreshTokenService;
import com.koktelo.user.domain.User;
import com.koktelo.user.repository.UserRepository;
import com.koktelo.user.service.UserModerationService;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** 실제 DB로 권한 부여 → 관리자가 정지(갱신 토큰 폐기 · 로그인 차단) → 해제 → 내역 3건(최신순)을 확인한다. */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class UserModerationDatabaseIT {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserModerationService moderationService;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JdbcTemplate jdbc;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void grantSuspendRestoreLifecycle() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User staff = authService.signup("st-" + suffix + "@example.com", "st_" + suffix, "secret123");
        User member = authService.signup("mb-" + suffix + "@example.com", "mb_" + suffix, "secret123");
        // 권한 변경의 마스터 확인은 경로 규칙(SecurityConfig)이 하므로 서비스에는 실제 사용자 ID만 넘긴다.
        User grantor = authService.signup("gr-" + suffix + "@example.com", "gr_" + suffix, "secret123");
        moderationService.changeRole(grantor.getId(), staff.getId(), "admin");
        refreshTokenService.startFamily(member);

        Instant until = Instant.now().plus(3, ChronoUnit.DAYS);
        moderationService.moderate(staff.getId(), member.getId(), "suspended", "욕설", until);
        assertThat(userRepository.findById(member.getId()).orElseThrow().isLoginBlocked(Instant.now())).isTrue();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM koktelo.refresh_tokens "
                + "WHERE user_id = ? AND revoked_at IS NULL", Integer.class, member.getId())).isZero();

        moderationService.moderate(staff.getId(), member.getId(), "active", "해제", null);
        assertThat(userRepository.findById(member.getId()).orElseThrow().isLoginBlocked(Instant.now())).isFalse();
        assertThat(moderationService.history(member.getId()))
                .extracting(a -> a.action())
                .containsExactly("정지 해제", "임시 정지(" + until.atZone(java.time.ZoneId.of("Asia/Seoul"))
                        .format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")) + " KST까지)");
        assertThat(moderationService.history(staff.getId())).extracting(a -> a.action())
                .containsExactly("일반 관리자 권한 부여");
    }
}
