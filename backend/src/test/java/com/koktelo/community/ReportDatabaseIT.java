package com.koktelo.community;

import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;

import com.koktelo.auth.service.AuthService;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Post.PostContent;
import com.koktelo.community.dto.PostInput;
import com.koktelo.community.dto.PostInput.RecipeInput;
import com.koktelo.community.dto.PostInput.RecipeLineInput;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReportStore;
import com.koktelo.community.service.CommunityModerationService;
import com.koktelo.community.service.PostCommandService;
import com.koktelo.community.service.ReportService;
import com.koktelo.media.MediaStore;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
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
class ReportDatabaseIT {

    @Autowired
    private AuthService auth;
    @Autowired
    private PostCommandService posts;
    @Autowired
    private PostRepository postRepository;
    @Autowired
    private ReportService reports;
    @Autowired
    private ReportStore reportStore;
    @Autowired
    private CommunityModerationService moderation;
    @Autowired
    private MediaStore media;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PlatformTransactionManager transactions;
    @Autowired
    private Clock clock;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("KOKTELO_IT_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("KOKTELO_IT_DB_USER"));
        registry.add("spring.datasource.password", () -> System.getenv("KOKTELO_IT_DB_PASSWORD"));
    }

    @Test
    void concurrentDecisionsOnSameReport() throws Exception {
        Long post = posts.create(user(), question());
        Long report = reports.report(user(), post, "광고");
        Long firstAdmin = user();
        Long secondAdmin = user();
        var decided = new CountDownLatch(1);
        var commitDecision = new CountDownLatch(1);
        var attemptingAction = new CountDownLatch(1);
        var actionPid = new AtomicInteger();

        try (var workers = Executors.newFixedThreadPool(2)) {
            var dismissal = workers.submit(() -> new TransactionTemplate(transactions).executeWithoutResult(status -> {
                moderation.changeReportState(firstAdmin, report, "dismissed");
                decided.countDown();
                await(commitDecision);
            }));
            try {
                await(decided);
                var action = workers.submit(() -> actionOutcome(secondAdmin, report, () -> {
                    actionPid.set(jdbc.queryForObject("SELECT pg_backend_pid()", Integer.class));
                    attemptingAction.countDown();
                }));
                await(attemptingAction);
                awaitPostgresLock(actionPid.get());
                commitDecision.countDown();
                assertThat(action.get(5, SECONDS)).isEqualTo("dismissed");
            } finally {
                commitDecision.countDown();
            }
            dismissal.get(5, SECONDS);
        }

        assertThat(reportStore.stateOf(report)).contains("dismissed");
        assertThat(hidden(post)).isFalse();
    }

    @Test
    void concurrentActionsOnSamePostDoNotDeadlock() throws Exception {
        Long post = posts.create(user(), question());
        Long first = reports.report(user(), post, "광고");
        Long second = reports.report(user(), post, "스팸");
        Long firstAdmin = user();
        Long secondAdmin = user();
        var ready = new CountDownLatch(2);

        try (var workers = Executors.newFixedThreadPool(2)) {
            Runnable startTogether = () -> {
                ready.countDown();
                await(ready);
            };
            var firstAction = workers.submit(() -> actionOutcome(firstAdmin, first, startTogether));
            var secondAction = workers.submit(() -> actionOutcome(secondAdmin, second, startTogether));
            assertThat(List.of(firstAction.get(5, SECONDS), secondAction.get(5, SECONDS)))
                    .containsExactlyInAnyOrder("success", "actioned");
        }

        assertThat(reportStore.stateOf(first)).contains("actioned");
        assertThat(reportStore.stateOf(second)).contains("actioned");
        assertThat(hidden(post)).isTrue();
    }

    @Test
    void actionClosesOtherOpenReports() {
        Long post = posts.create(user(), question());
        Long first = reports.report(user(), post, "광고");
        Long second = reports.report(user(), post, "스팸");
        Long dismissed = reports.report(user(), post, "기각할 사유");
        Long admin = user();
        moderation.changeReportState(admin, dismissed, "dismissed");

        moderation.changeReportState(admin, first, "actioned");

        assertThat(reportStore.stateOf(first)).contains("actioned");
        assertThat(reportStore.stateOf(second)).contains("actioned");
        assertThat(reportStore.stateOf(dismissed)).contains("dismissed");
    }

    @Test
    void authorEditDoesNotUnhide() throws Exception {
        Long post = posts.create(user(), question());
        var loaded = new CountDownLatch(1);
        var hidden = new CountDownLatch(1);

        try (var worker = Executors.newSingleThreadExecutor()) {
            var edit = worker.submit(() -> new TransactionTemplate(transactions).executeWithoutResult(status -> {
                var original = postRepository.findVisible(post).orElseThrow();
                loaded.countDown();
                await(hidden);
                original.edit(new PostContent("수정한 제목", "수정한 본문", null), clock.instant());
            }));
            try {
                await(loaded);
                moderation.setHidden(post, true);
            } finally {
                hidden.countDown();
            }
            edit.get(5, SECONDS);
        }

        assertThat(hidden(post)).isTrue();
        assertThat(postRepository.findById(post).orElseThrow().getTitle()).isEqualTo("수정한 제목");
    }

    @Test
    void snapshotSurvivesEditAndHide() {
        Long author = user();
        Long photo = media.insert(author, UUID.randomUUID().toString(), "image/png", 1);
        Long post = posts.create(author, recipe("원래 제목", "원래 본문", "원래 레시피", String.valueOf(photo)));
        Long legacy = jdbc.queryForObject("""
                INSERT INTO koktelo.reports (post_id, reporter_id, reason) VALUES (?, ?, ?) RETURNING id
                """, Long.class, post, user(), "기존 신고");
        Long report = reports.report(user(), post, "신고 사유");

        posts.update(author, post, recipe("수정한 제목", "수정한 본문", "수정한 레시피", null));
        moderation.changeReportState(user(), report, "actioned");

        var detail = moderation.reportDetail(report);
        assertThat(detail.currentTitle()).isEqualTo("수정한 제목");
        assertThat(detail.postStatus()).isEqualTo("hidden");
        assertThat(detail.snapshotStatus()).isEqualTo("captured");
        assertThat(detail.snapshot().title()).isEqualTo("원래 제목");
        assertThat(detail.snapshot().body()).isEqualTo("원래 본문");
        assertThat(detail.snapshot().imageMediaId()).isEqualTo(String.valueOf(photo));
        assertThat(detail.snapshot().recipe().name()).isEqualTo("원래 레시피");
        assertThat(detail.snapshot().recipe().ingredients()).hasSize(1);
        assertThat(detail.snapshot().recipe().instructions()).containsExactly("섞습니다.");
        assertThat(media.findVisible(photo)).isEmpty();
        assertThat(media.findForAdmin(photo)).isPresent();
        assertThat(moderation.reportDetail(legacy).snapshotStatus()).isEqualTo("missing");
        assertThat(moderation.reportDetail(legacy).snapshot()).isNull();
    }

    @Test
    void purgeAfterRetention() {
        Long author = user();
        Long photo = media.insert(author, UUID.randomUUID().toString(), "image/png", 1);
        Long post = posts.create(author, new PostInput("questions", "질문", "본문", String.valueOf(photo), null));
        Long expired = reports.report(user(), post, "오래된 신고");
        Long atCutoff = reports.report(user(), post, "경계일 신고");
        Long stillOpen = reports.report(user(), post, "처리 전 신고");
        Long admin = user();
        moderation.changeReportState(admin, expired, "dismissed");
        moderation.changeReportState(admin, atCutoff, "dismissed");
        Instant now = clock.instant().truncatedTo(ChronoUnit.SECONDS);
        Instant cutoff = now.minus(90, ChronoUnit.DAYS);
        jdbc.update("UPDATE koktelo.reports SET handled_at = ? WHERE id = ?",
                Timestamp.from(cutoff.minusSeconds(1)), expired);
        jdbc.update("UPDATE koktelo.reports SET handled_at = ? WHERE id = ?", Timestamp.from(cutoff), atCutoff);

        assertThat(reportStore.purgeSnapshots(cutoff, now)).isEqualTo(1);
        assertThat(reportStore.purgeSnapshots(cutoff, now)).isZero();

        assertThat(moderation.reportDetail(expired).snapshotStatus()).isEqualTo("purged");
        assertThat(moderation.reportDetail(expired).snapshot()).isNull();
        assertThat(jdbc.queryForObject("SELECT snapshot_media_id FROM koktelo.reports WHERE id = ?",
                Long.class, expired)).isNull();
        assertThat(moderation.reportDetail(atCutoff).snapshotStatus()).isEqualTo("captured");
        assertThat(moderation.reportDetail(stillOpen).snapshotStatus()).isEqualTo("captured");
    }

    private String actionOutcome(Long admin, Long report, Runnable beforeDecision) {
        try {
            new TransactionTemplate(transactions).executeWithoutResult(status -> {
                beforeDecision.run();
                moderation.changeReportState(admin, report, "actioned");
            });
            return "success";
        } catch (ApiException error) {
            assertThat(error.errorCode()).isEqualTo(ErrorCode.REPORT_ALREADY_HANDLED);
            return (String) error.properties().get("state");
        }
    }

    private void awaitPostgresLock(int pid) throws InterruptedException {
        long deadline = System.nanoTime() + SECONDS.toNanos(3);
        while (System.nanoTime() < deadline) {
            if (Boolean.TRUE.equals(jdbc.queryForObject(
                    "SELECT cardinality(pg_blocking_pids(?)) > 0", Boolean.class, pid))) {
                return;
            }
            Thread.sleep(10);
        }
        throw new AssertionError("두 번째 신고 처리가 첫 번째 트랜잭션의 잠금을 기다리지 않았습니다.");
    }

    private boolean hidden(Long post) {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT hidden FROM koktelo.posts WHERE id = ?",
                Boolean.class, post));
    }

    private Long user() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        return auth.signup("report-" + suffix + "@example.com", "report_" + suffix, "secret123").getId();
    }

    private static PostInput question() {
        return new PostInput("questions", "질문", "질문 본문", null, null);
    }

    private PostInput recipe(String title, String body, String name, String photo) {
        String ingredient = jdbc.queryForObject("SELECT slug FROM koktelo.ingredients ORDER BY id LIMIT 1", String.class);
        String category = jdbc.queryForObject(
                "SELECT slug FROM koktelo.cocktail_categories ORDER BY sort_order LIMIT 1", String.class);
        return new PostInput("recipes", title, body, photo, new RecipeInput(name, category, BigDecimal.TEN,
                List.of(new RecipeLineInput(ingredient, BigDecimal.TEN, "ml")), List.of("섞습니다.")));
    }

    private static void await(CountDownLatch latch) {
        try {
            assertThat(latch.await(5, SECONDS)).as("신고 경합의 스레드 동기화").isTrue();
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            throw new AssertionError(error);
        }
    }
}
