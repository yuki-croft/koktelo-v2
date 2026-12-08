package com.koktelo.common.jobs;

import com.koktelo.auth.repository.PasswordResetTokenRepository;
import com.koktelo.auth.repository.RefreshTokenRepository;
import com.koktelo.common.ratelimit.RateLimiter;
import com.koktelo.community.repository.ReportStore;
import com.koktelo.media.MediaCleanup;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.function.IntSupplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** board-review 크론이 부르는 일일 정리(1-Pager 027). 한 단계가 실패해도 다음 정리를 실행한다. */
@Component
public class DailyHousekeeping {

    private static final Logger log = LoggerFactory.getLogger(DailyHousekeeping.class);
    static final int MEDIA_ROUNDS = 4;
    static final Duration SNAPSHOT_RETENTION = Duration.ofDays(90);
    private static final Duration REFRESH_TOKEN_RETENTION = Duration.ofDays(7);
    private static final Duration RESET_TOKEN_RETENTION = Duration.ofDays(1);

    private final MediaCleanup media;
    private final RateLimiter rateLimiter;
    private final ReportStore reportStore;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordResetTokenRepository resetTokens;
    private final Clock clock;

    public DailyHousekeeping(MediaCleanup media, RateLimiter rateLimiter, ReportStore reportStore,
            RefreshTokenRepository refreshTokens, PasswordResetTokenRepository resetTokens, Clock clock) {
        this.media = media;
        this.rateLimiter = rateLimiter;
        this.reportStore = reportStore;
        this.refreshTokens = refreshTokens;
        this.resetTokens = resetTokens;
        this.clock = clock;
    }

    public Summary run() {
        int mediaRemoved = step("media", () -> media.sweepRounds(MEDIA_ROUNDS));
        int rateLimitRows = step("rate_limit", rateLimiter::cleanup);
        Instant now = clock.instant();
        int snapshotsPurged = step("report_snapshot", () -> reportStore.purgeSnapshots(now.minus(SNAPSHOT_RETENTION), now));
        int tokensRemoved = step("auth_tokens", () -> refreshTokens.deleteExpiredBefore(now.minus(REFRESH_TOKEN_RETENTION))
                + resetTokens.deleteExpiredBefore(now.minus(RESET_TOKEN_RETENTION)));
        return new Summary(mediaRemoved, rateLimitRows, snapshotsPurged, tokensRemoved);
    }

    private int step(String name, IntSupplier work) {
        try {
            return work.getAsInt();
        } catch (RuntimeException exception) {
            log.warn("event=housekeeping.step_failed step={} type={}", name, exception.getClass().getName());
            return -1;
        }
    }

    public record Summary(int mediaRemoved, int rateLimitRows, int snapshotsPurged, int tokensRemoved) {
    }
}
