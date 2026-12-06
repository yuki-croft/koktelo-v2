package com.koktelo.community.opinion;

import com.koktelo.community.opinion.OpinionDtos.SentimentCount;
import com.koktelo.community.opinion.OpinionDtos.TopicPost;
import com.koktelo.community.opinion.OpinionDtos.TopicStat;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 여론 통계 집계(1-Pager 023). 모든 쿼리가 같은 기간 [start, end)(null이면 제한 없음)과
 * 같은 대상(숨김 · 삭제되지 않은 글)을 쓴다. 화제 글 수는 고유 글 ID로 센다.
 */
@Repository
public class OpinionStatsStore {

    private static final String VISIBLE = "p.deleted_at IS NULL AND NOT p.hidden "
            + "AND (CAST(:start AS TIMESTAMPTZ) IS NULL OR p.created_at >= :start) "
            + "AND (CAST(:end AS TIMESTAMPTZ) IS NULL OR p.created_at < :end)";
    private static final String SENTIMENT_COUNTS =
            "count(DISTINCT p.id) FILTER (WHERE p.sentiment = 'positive') AS pos, "
            + "count(DISTINCT p.id) FILTER (WHERE p.sentiment = 'neutral') AS neu, "
            + "count(DISTINCT p.id) FILTER (WHERE p.sentiment = 'negative') AS neg";
    static final int MAX_TOPICS = 100;

    private final NamedParameterJdbcTemplate jdbc;

    public OpinionStatsStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public long totalPosts(Instant start, Instant end) {
        return count("SELECT count(*) FROM koktelo.posts p WHERE " + VISIBLE, range(start, end));
    }

    public long unclassified(Instant start, Instant end) {
        return count("SELECT count(*) FROM koktelo.posts p WHERE " + VISIBLE
                + " AND NOT EXISTS (SELECT 1 FROM koktelo.post_topic_links l WHERE l.post_id = p.id)",
                range(start, end));
    }

    public SentimentCount sentiment(Instant start, Instant end) {
        return jdbc.queryForObject("SELECT " + SENTIMENT_COUNTS + " FROM koktelo.posts p WHERE " + VISIBLE,
                range(start, end), (rs, rowNum) -> new SentimentCount(rs.getLong("pos"), rs.getLong("neu"),
                        rs.getLong("neg")));
    }

    public List<TopicStat> topics(Instant start, Instant end) {
        return jdbc.query("SELECT t.id, t.title, t.summary, count(DISTINCT p.id) AS post_count, " + SENTIMENT_COUNTS
                        + " FROM koktelo.board_topics t JOIN koktelo.post_topic_links l ON l.topic_id = t.id "
                        + "JOIN koktelo.posts p ON p.id = l.post_id WHERE " + VISIBLE
                        + " GROUP BY t.id, t.title, t.summary ORDER BY post_count DESC, t.id DESC LIMIT :limit",
                range(start, end).addValue("limit", MAX_TOPICS),
                (rs, rowNum) -> new TopicStat(String.valueOf(rs.getLong("id")), rs.getString("title"),
                        rs.getString("summary"), rs.getLong("post_count"), rs.getLong("pos"), rs.getLong("neu"),
                        rs.getLong("neg")));
    }

    public boolean topicExists(Long topicId) {
        return count("SELECT count(*) FROM koktelo.board_topics WHERE id = :id",
                new MapSqlParameterSource("id", topicId)) > 0;
    }

    public List<TopicPost> topicPosts(Long topicId, Instant start, Instant end, long offset, int limit) {
        return jdbc.query("SELECT p.id, b.key AS board, p.title, u.nickname, p.sentiment, p.created_at "
                        + "FROM koktelo.posts p JOIN koktelo.post_topic_links l ON l.post_id = p.id "
                        + "JOIN koktelo.boards b ON b.id = p.board_id JOIN koktelo.users u ON u.id = p.author_id "
                        + "WHERE l.topic_id = :topicId AND " + VISIBLE
                        + " ORDER BY p.created_at DESC, p.id DESC LIMIT :limit OFFSET :offset",
                range(start, end).addValue("topicId", topicId).addValue("limit", limit).addValue("offset", offset),
                (rs, rowNum) -> new TopicPost(String.valueOf(rs.getLong("id")), rs.getString("board"),
                        rs.getString("title"), rs.getString("nickname"), rs.getString("sentiment"),
                        rs.getTimestamp("created_at").toInstant().toString()));
    }

    public long topicPostCount(Long topicId, Instant start, Instant end) {
        return count("SELECT count(*) FROM koktelo.posts p JOIN koktelo.post_topic_links l ON l.post_id = p.id "
                + "WHERE l.topic_id = :topicId AND " + VISIBLE, range(start, end).addValue("topicId", topicId));
    }

    private long count(String sql, MapSqlParameterSource params) {
        Long total = jdbc.queryForObject(sql, params, Long.class);
        return total == null ? 0 : total;
    }

    private static MapSqlParameterSource range(Instant start, Instant end) {
        return new MapSqlParameterSource()
                .addValue("start", start == null ? null : Timestamp.from(start), Types.TIMESTAMP)
                .addValue("end", end == null ? null : Timestamp.from(end), Types.TIMESTAMP);
    }
}
