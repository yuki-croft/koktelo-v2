package com.koktelo.media;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.koktelo.auth.service.AuthService;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.service.CommunityModerationService;
import com.koktelo.community.service.PostCommandService;
import com.koktelo.community.service.ReportService;
import java.sql.Timestamp;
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
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "KOKTELO_IT_DB_URL", matches = ".+")
class MediaDatabaseIT {

    private static final Instant CLEANUP_TIME = Instant.parse("2000-01-02T12:00:00Z");

    @Autowired
    private MediaStore store;
    @Autowired
    private PostCommandService posts;
    @Autowired
    private CommunityModerationService moderation;
    @Autowired
    private ReportService reports;
    @Autowired
    private AuthService auth;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PlatformTransactionManager transactions;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void visibilityFollowsPostState() {
        Long author = author();
        Long photo = photo(author);
        assertThat(store.findVisible(photo)).isEmpty();

        Long post = posts.create(author, input(photo));
        assertThat(store.findVisible(photo)).isPresent();

        moderation.setHidden(post, true);
        assertThat(store.findVisible(photo)).isEmpty();
        assertThat(state(photo)).isEqualTo("attached");

        moderation.setHidden(post, false);
        posts.delete(author, post);
        assertThat(store.findVisible(photo)).isEmpty();
        assertThat(state(photo)).isEqualTo("attached");
    }

    @Test
    void attachAndClaimRace() throws Exception {
        Long author = author();
        Long attachmentWins = photo(author);
        age(attachmentWins, "pending", 25);
        CountDownLatch attached = new CountDownLatch(1);
        CountDownLatch commitAttachment = new CountDownLatch(1);
        var attachTransaction = new TransactionTemplate(transactions);
        var claimTransaction = new TransactionTemplate(transactions);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var attach = workers.submit(() -> attachTransaction.executeWithoutResult(status -> {
                assertThat(store.attach(attachmentWins, author, CLEANUP_TIME)).isTrue();
                attached.countDown();
                await(commitAttachment);
            }));
            try {
                await(attached);
                var claim = workers.submit(() -> claimTransaction.execute(status -> claimCleanup()));
                assertThat(claim.get(5, SECONDS)).isEmpty();
            } finally {
                commitAttachment.countDown();
            }
            attach.get(5, SECONDS);
        }
        assertThat(claimCleanup()).isEmpty();
        assertThat(state(attachmentWins)).isEqualTo("attached");

        Long cleanupWins = photo(author);
        age(cleanupWins, "pending", 25);
        assertThat(claimCleanup()).extracting(MediaStore.Claimed::id).containsExactly(cleanupWins);
        assertThat(store.attach(cleanupWins, author, CLEANUP_TIME)).isFalse();
        assertThat(state(cleanupWins)).isEqualTo("deleting");
    }

    @Test
    void mediaAttachesToOnePostOnly() {
        Long author = author();
        Long photo = photo(author);
        Long anotherAuthor = author();
        assertThatThrownBy(() -> posts.create(anotherAuthor, input(photo)))
                .isInstanceOfSatisfying(ApiException.class,
                        error -> assertThat(error.errorCode()).isEqualTo(ErrorCode.MEDIA_INVALID));

        posts.create(author, input(photo));
        assertThatThrownBy(() -> posts.create(author, input(photo)))
                .isInstanceOfSatisfying(ApiException.class,
                        error -> assertThat(error.errorCode()).isEqualTo(ErrorCode.MEDIA_INVALID));
    }

    @Test
    void replacingPhotoDetachesPrevious() {
        Long author = author();
        Long first = photo(author);
        Long replacement = photo(author);
        Long post = posts.create(author, input(first));

        assertThat(posts.update(author, post, input(first))).isEqualTo(post);
        assertThat(state(first)).isEqualTo("attached");
        posts.update(author, post, input(replacement));
        assertThat(state(first)).isEqualTo("pending");
        assertThat(state(replacement)).isEqualTo("attached");
    }

    @Test
    void staleClaimIsRetried() {
        Long photo = photo(author());
        age(photo, "deleting", 2);

        assertThat(claimCleanup()).extracting(MediaStore.Claimed::id).containsExactly(photo);
        assertThat(claimCleanup()).isEmpty();
        assertThat(store.deleteClaimed(photo)).isTrue();
    }

    @Test
    void snapshotPhotoIsKept() {
        Long author = author();
        Long original = photo(author);
        Long post = posts.create(author, input(original));
        reports.report(author(), post, "사진 신고");
        posts.update(author, post, input(photo(author)));
        assertThat(state(original)).isEqualTo("pending");
        Instant now = CLEANUP_TIME.minus(7, ChronoUnit.DAYS);
        jdbc.update("UPDATE koktelo.media SET state_changed_at = ? WHERE id = ?",
                Timestamp.from(now.minus(2, ChronoUnit.DAYS)), original);

        assertThat(store.claimForCleanup(now.minus(MediaCleanup.GRACE),
                now.minus(MediaCleanup.STALE_CLAIM), now, MediaCleanup.BATCH))
                .extracting(MediaStore.Claimed::id).doesNotContain(original);
        assertThat(state(original)).isEqualTo("pending");
        jdbc.update("UPDATE koktelo.media SET state_changed_at = CURRENT_TIMESTAMP WHERE id = ?", original);
    }

    private Long author() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        return auth.signup("media-" + suffix + "@example.com", "media_" + suffix, "secret123").getId();
    }

    private Long photo(Long author) {
        return store.insert(author, UUID.randomUUID().toString(), "image/png", 1);
    }

    private static PostInput input(Long photo) {
        return new PostInput("questions", "사진 질문", "사진과 함께 남긴 질문이에요.", String.valueOf(photo), null);
    }

    private String state(Long photo) {
        return jdbc.queryForObject("SELECT state FROM koktelo.media WHERE id = ?", String.class, photo);
    }

    private void age(Long photo, String state, int hours) {
        jdbc.update("UPDATE koktelo.media SET state = ?, state_changed_at = ? WHERE id = ?",
                state, Timestamp.from(CLEANUP_TIME.minus(hours, ChronoUnit.HOURS)), photo);
    }

    private List<MediaStore.Claimed> claimCleanup() {
        return store.claimForCleanup(CLEANUP_TIME.minus(MediaCleanup.GRACE),
                CLEANUP_TIME.minus(MediaCleanup.STALE_CLAIM), CLEANUP_TIME, MediaCleanup.BATCH);
    }

    private static void await(CountDownLatch latch) {
        try {
            assertThat(latch.await(5, SECONDS)).as("사진 정리 경합의 스레드 동기화").isTrue();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new AssertionError(exception);
        }
    }
}
