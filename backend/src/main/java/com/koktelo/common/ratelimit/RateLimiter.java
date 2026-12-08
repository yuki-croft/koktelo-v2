package com.koktelo.common.ratelimit;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 요청 한도 판단(1-Pager 021). 규칙에 맞는 요청만 카운터를 올리고, 한도를 넘으면 남은 시간을 돌려준다.
 * 저장소 오류면 통과시킨다(fail-open): 한도 저장소 장애가 서비스 전체 장애가 되지 않게.
 */
@Component
public class RateLimiter {

    private static final Duration RETENTION = Duration.ofDays(1);
    private static final Logger log = LoggerFactory.getLogger(RateLimiter.class);

    private final RateLimitStore store;
    private final Clock clock;
    private final boolean enabled;

    public RateLimiter(RateLimitStore store, Clock clock, @Value("${koktelo.rate-limit.enabled:true}") boolean enabled) {
        this.store = store;
        this.clock = clock;
        this.enabled = enabled;
    }

    /** 막아야 하면 Retry-After 초, 통과면 비어 있다. identity는 "user:{id}" 또는 "ip:{address}". */
    public Optional<Long> check(String method, String path, String identity) {
        if (!enabled) {
            return Optional.empty();
        }
        Optional<RateRule> rule = RateRules.find(method, path);
        if (rule.isEmpty()) {
            return Optional.empty();
        }
        return check(rule.get(), identity);
    }

    private Optional<Long> check(RateRule rule, String identity) {
        Instant now = clock.instant();
        long windowMillis = rule.window().toMillis();
        Instant windowStart = Instant.ofEpochMilli(now.toEpochMilli() / windowMillis * windowMillis);
        try {
            int hits = store.hit(hash(rule.name() + ":" + identity), windowStart);
            if (hits <= rule.limit()) {
                return Optional.empty();
            }
            long retryAfter = Math.max(1, Duration.between(now, windowStart.plus(rule.window())).toSeconds());
            log.info("event=rate_limit.blocked rule={} hits={}", rule.name(), hits);
            return Optional.of(retryAfter);
        } catch (DataAccessException exception) {
            log.warn("event=rate_limit.store_failed rule={} type={}", rule.name(), exception.getClass().getName());
            return Optional.empty();
        }
    }

    @Scheduled(fixedDelayString = "${koktelo.rate-limit.cleanup-interval-ms:3600000}", initialDelayString = "300000")
    public void scheduledCleanup() {
        cleanup();
    }

    public int cleanup() {
        if (!enabled) {
            return 0;
        }
        try {
            int removed = store.deleteBefore(clock.instant().minus(RETENTION));
            if (removed > 0) {
                log.info("event=rate_limit.cleanup removed={}", removed);
            }
            return removed;
        } catch (DataAccessException exception) {
            log.warn("event=rate_limit.cleanup_failed type={}", exception.getClass().getName());
            return -1;
        }
    }

    static String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
