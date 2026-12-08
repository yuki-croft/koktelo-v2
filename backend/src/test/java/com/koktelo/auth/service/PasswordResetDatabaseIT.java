package com.koktelo.auth.service;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.willThrow;

import com.koktelo.auth.domain.PasswordResetToken;
import com.koktelo.auth.domain.RefreshToken;
import com.koktelo.auth.repository.PasswordResetTokenRepository;
import com.koktelo.auth.repository.RefreshTokenRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.jobs.DailyHousekeeping;
import com.koktelo.user.domain.User;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.util.AopTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class PasswordResetDatabaseIT {

    @Autowired
    private AuthService auth;
    @Autowired
    private AuthTokenService authTokens;
    @Autowired
    private PasswordResetService reset;
    @Autowired
    private PasswordResetRequestService requests;
    @Autowired
    private PasswordResetTokenRepository resetTokens;
    @Autowired
    private RefreshTokenRepository refreshRepository;
    @Autowired
    private DailyHousekeeping housekeeping;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private Clock clock;
    @Autowired
    private PlatformTransactionManager transactions;
    @MockitoSpyBean
    private RefreshTokenService refreshTokens;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void concurrentConsumeSucceedsOnce() throws Exception {
        User user = user();
        String token = linkFor(user);
        var ready = new CountDownLatch(2);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var first = workers.submit(() -> consume(ready, token, "newpassword1"));
            var second = workers.submit(() -> consume(ready, token, "newpassword2"));
            assertThat(List.of(first.get(5, SECONDS), second.get(5, SECONDS))).containsExactlyInAnyOrder(true, false);
        }
        assertThat(jdbc.queryForObject("SELECT auth_version FROM koktelo.users WHERE id = ?",
                Integer.class, user.getId())).isEqualTo(1);
        assertThat(usedAt(token)).isNotNull();
    }

    @Test
    void reissueAndConsumeDoNotDeadlock() throws Exception {
        User user = user();
        try (var workers = Executors.newFixedThreadPool(2)) {
            for (int attempt = 0; attempt < 20; attempt++) {
                String token = linkFor(user);
                var ready = new CountDownLatch(2);
                var issue = workers.submit(() -> new TransactionTemplate(transactions).executeWithoutResult(status -> {
                    awaitBoth(ready);
                    requests.request(user.getEmail());
                }));
                var use = workers.submit(() -> consume(ready, token, "newpassword1"));
                issue.get(5, SECONDS);
                use.get(5, SECONDS);
                assertThat(jdbc.queryForObject("""
                        SELECT count(*) FROM koktelo.password_reset_tokens WHERE user_id = ? AND used_at IS NULL
                        """, Integer.class, user.getId())).isLessThanOrEqualTo(1);
            }
        }
    }

    @Test
    void revocationFailureRollsBackTokenConsumption() {
        User user = user();
        String token = linkFor(user);
        RefreshTokenService target = AopTestUtils.getUltimateTargetObject(refreshTokens);
        willThrow(new IllegalStateException("forced revocation failure")).given(target).revokeAllFor(user.getId());

        assertThatThrownBy(() -> reset.reset(token, "newpassword1"))
                .isInstanceOf(IllegalStateException.class).hasMessage("forced revocation failure");
        assertThat(usedAt(token)).isNull();
        assertThat(jdbc.queryForObject("SELECT auth_version FROM koktelo.users WHERE id = ?",
                Integer.class, user.getId())).isZero();
    }

    @Test
    void staleRefreshCannotRevive() {
        User user = user();
        String initial = authTokens.signIn(user).refreshToken();
        UUID family = refreshRepository.findByTokenHash(OpaqueTokens.hash(initial)).orElseThrow().getFamilyId();
        String resetLink = linkFor(user);
        reset.reset(resetLink, "newpassword1");

        String stale = OpaqueTokens.generate();
        Instant now = clock.instant();
        jdbc.update("""
                INSERT INTO koktelo.refresh_tokens (user_id, family_id, token_hash, expires_at, created_at, auth_version)
                VALUES (?, ?, ?, ?, ?, 0)
                """, user.getId(), family, OpaqueTokens.hash(stale),
                Timestamp.from(now.plus(1, ChronoUnit.DAYS)), Timestamp.from(now));

        assertThatThrownBy(() -> refreshTokens.rotate(stale)).isInstanceOfSatisfying(ApiException.class,
                error -> assertThat(error.errorCode()).isEqualTo(ErrorCode.SESSION_EXPIRED));
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM koktelo.refresh_tokens WHERE family_id = ? AND revoked_at IS NULL
                """, Integer.class, family)).isZero();
    }

    @Test
    void housekeepingRemovesExpiredTokens() {
        User user = user();
        Instant now = clock.instant();
        String oldRefresh = addRefresh(user, now.minus(8, ChronoUnit.DAYS));
        String recentRefresh = addRefresh(user, now.minus(6, ChronoUnit.DAYS));
        String liveRevoked = addRefresh(user, now.plus(1, ChronoUnit.DAYS));
        jdbc.update("UPDATE koktelo.refresh_tokens SET revoked_at = ? WHERE token_hash = ?",
                Timestamp.from(now), liveRevoked);
        String oldLink = addLink(user, now.minus(2, ChronoUnit.DAYS));
        String recentLink = addLink(user, now.minus(12, ChronoUnit.HOURS));

        assertThat(housekeeping.run().tokensRemoved()).isEqualTo(2);

        assertThat(refreshRepository.findByTokenHash(oldRefresh)).isEmpty();
        assertThat(refreshRepository.findByTokenHash(recentRefresh)).isPresent();
        assertThat(refreshRepository.findByTokenHash(liveRevoked)).isPresent();
        assertThat(resetTokens.findUserIdByTokenHash(OpaqueTokens.hash(oldLink))).isEmpty();
        assertThat(resetTokens.findUserIdByTokenHash(OpaqueTokens.hash(recentLink))).contains(user.getId());
    }

    private boolean consume(CountDownLatch ready, String token, String password) {
        try {
            new TransactionTemplate(transactions).executeWithoutResult(status -> {
                awaitBoth(ready);
                reset.reset(token, password);
            });
            return true;
        } catch (ApiException error) {
            assertThat(error.errorCode()).isEqualTo(ErrorCode.RESET_TOKEN_INVALID);
            return false;
        }
    }

    private Timestamp usedAt(String token) {
        return jdbc.queryForObject("SELECT used_at FROM koktelo.password_reset_tokens WHERE token_hash = ?",
                Timestamp.class, OpaqueTokens.hash(token));
    }

    private String linkFor(User user) {
        jdbc.update("DELETE FROM koktelo.password_reset_tokens WHERE user_id = ? AND used_at IS NULL", user.getId());
        return addLink(user, clock.instant().plus(1, ChronoUnit.HOURS));
    }

    private String addLink(User user, Instant expires) {
        String token = OpaqueTokens.generate();
        resetTokens.save(PasswordResetToken.issue(user, OpaqueTokens.hash(token), expires, clock.instant()));
        return token;
    }

    private String addRefresh(User user, Instant expires) {
        String hash = OpaqueTokens.hash(OpaqueTokens.generate());
        refreshRepository.save(RefreshToken.issue(user, UUID.randomUUID(), hash, expires, clock.instant()));
        return hash;
    }

    private User user() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        return auth.signup("reset-" + suffix + "@example.test", "reset_" + suffix, "secret123");
    }

    private static void awaitBoth(CountDownLatch ready) {
        ready.countDown();
        try {
            assertThat(ready.await(5, SECONDS)).as("계정 복구 트랜잭션이 모두 준비됨").isTrue();
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            throw new AssertionError(error);
        }
    }
}
