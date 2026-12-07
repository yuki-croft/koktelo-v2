package com.koktelo.common.ratelimit;

import java.sql.Timestamp;
import java.time.Instant;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 고정 창 카운터(V15). upsert 한 번으로 +1 하고 현재 횟수를 돌려받는다 — 동시 요청에도 행 잠금으로 정확하다. */
@Repository
public class RateLimitStore {

    private final NamedParameterJdbcTemplate jdbc;

    public RateLimitStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public int hit(String bucketKey, Instant windowStart) {
        Integer hits = jdbc.queryForObject("""
                        INSERT INTO koktelo.rate_limit_hits (bucket_key, window_start) VALUES (:key, :start)
                        ON CONFLICT (bucket_key, window_start)
                        DO UPDATE SET hits = koktelo.rate_limit_hits.hits + 1
                        RETURNING hits
                        """,
                new MapSqlParameterSource("key", bucketKey).addValue("start", Timestamp.from(windowStart)),
                Integer.class);
        return hits == null ? 1 : hits;
    }

    /** 올리지 않고 현재 횟수만 본다(로그인 실패 캡챠 기준, 1-Pager 025). */
    public int count(String bucketKey, Instant windowStart) {
        return jdbc.query("SELECT hits FROM koktelo.rate_limit_hits WHERE bucket_key = :key AND window_start = :start",
                        new MapSqlParameterSource("key", bucketKey).addValue("start", Timestamp.from(windowStart)),
                        (rs, rowNum) -> rs.getInt("hits"))
                .stream().findFirst().orElse(0);
    }

    public int deleteBefore(Instant before) {
        return jdbc.update("DELETE FROM koktelo.rate_limit_hits WHERE window_start < :before",
                new MapSqlParameterSource("before", Timestamp.from(before)));
    }
}
