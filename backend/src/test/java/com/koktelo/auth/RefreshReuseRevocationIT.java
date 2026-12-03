package com.koktelo.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.koktelo.auth.service.AuthService;
import com.koktelo.auth.service.AuthTokenService;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.user.domain.User;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * 회귀(2026-12-04): 재사용 탐지로 401을 던질 때 계열 폐기가 롤백되지 않아야 한다.
 * 바깥 서비스(AuthTokenService)에 트랜잭션이 있으면 예외와 함께 폐기도 사라진다. 실제 트랜잭션 프록시로만 확인할 수 있다.
 */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class RefreshReuseRevocationIT {

    @Autowired
    private AuthService authService;

    @Autowired
    private AuthTokenService authTokenService;

    @Autowired
    private JdbcTemplate jdbc;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void reuseAfterGraceRevokesFamilyAndRevocationIsCommitted() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User user = authService.signup("reuse-" + suffix + "@example.com", "re_" + suffix, "secret123");
        String first = authTokenService.signIn(user).refreshToken();
        authTokenService.refresh(first);
        jdbc.update("update koktelo.refresh_tokens set rotated_at = now() - interval '1 minute' "
                + "where user_id = ? and rotated_at is not null", user.getId());

        assertThatThrownBy(() -> authTokenService.refresh(first))
                .extracting(exception -> ((ApiException) exception).errorCode())
                .isEqualTo(ErrorCode.SESSION_EXPIRED);

        Integer live = jdbc.queryForObject(
                "select count(*) from koktelo.refresh_tokens where user_id = ? and revoked_at is null",
                Integer.class, user.getId());
        assertThat(live).isZero();
    }
}
