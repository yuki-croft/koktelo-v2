package com.koktelo.community.opinion;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 게시판 여론 분류 작업(1-Pager 023, V17). 민원 OpinionStore와 같은 선점 방식:
 * FOR UPDATE SKIP LOCKED + 임대로 여러 서버가 같은 글을 함께 보내지 않는다. 링크는 (글, 화제) PK라 한 번만 저장된다.
 */
@Repository
public class PostOpinionStore {

    private final NamedParameterJdbcTemplate jdbc;

    public PostOpinionStore(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** 아직 화제가 없고 시도가 남은 공개 글을 오래된 순으로 선점하고 시도 횟수를 올린다. */
    public List<PendingPost> claim(Instant now, Duration lease, int maxAttempts, int limit) {
        return jdbc.query("UPDATE koktelo.posts p "
                        + "SET opinion_attempts = p.opinion_attempts + 1, opinion_updated_at = :now "
                        + "FROM koktelo.boards b WHERE b.id = p.board_id AND p.id IN (SELECT s.id FROM koktelo.posts s "
                        + "WHERE s.deleted_at IS NULL AND NOT s.hidden AND s.opinion_attempts < :maxAttempts "
                        + "AND (s.opinion_updated_at IS NULL OR s.opinion_updated_at < :leaseStart) "
                        + "AND NOT EXISTS (SELECT 1 FROM koktelo.post_topic_links l WHERE l.post_id = s.id) "
                        + "ORDER BY s.created_at LIMIT :limit FOR UPDATE SKIP LOCKED) "
                        + "RETURNING p.id, b.name AS board, p.title, p.body",
                new MapSqlParameterSource("now", Timestamp.from(now))
                        .addValue("leaseStart", Timestamp.from(now.minus(lease)))
                        .addValue("maxAttempts", maxAttempts)
                        .addValue("limit", limit),
                (rs, rowNum) -> new PendingPost(rs.getLong("id"), rs.getString("board"), rs.getString("title"),
                        rs.getString("body")));
    }

    /** 프롬프트에 넣을 기존 화제(글 수 많은 순). */
    public List<TopicRef> topicsForPrompt(int limit) {
        return jdbc.query("SELECT t.id, t.title, t.summary FROM koktelo.board_topics t "
                        + "LEFT JOIN koktelo.post_topic_links l ON l.topic_id = t.id "
                        + "GROUP BY t.id ORDER BY count(l.post_id) DESC, t.id DESC LIMIT :limit",
                new MapSqlParameterSource("limit", limit),
                (rs, rowNum) -> new TopicRef(rs.getLong("id"), rs.getString("title"), rs.getString("summary")));
    }

    public Long createTopic(String title, String summary, Instant now) {
        return jdbc.queryForObject("INSERT INTO koktelo.board_topics (title, summary, created_at, updated_at) "
                        + "VALUES (:title, :summary, :now, :now) RETURNING id",
                new MapSqlParameterSource("title", title).addValue("summary", summary)
                        .addValue("now", Timestamp.from(now)),
                Long.class);
    }

    public void link(Long postId, Long topicId, Instant now) {
        jdbc.update("INSERT INTO koktelo.post_topic_links (post_id, topic_id, created_at) "
                        + "VALUES (:postId, :topicId, :now) ON CONFLICT DO NOTHING",
                new MapSqlParameterSource("postId", postId).addValue("topicId", topicId)
                        .addValue("now", Timestamp.from(now)));
    }

    public void saveSentiment(Long postId, Sentiment sentiment) {
        jdbc.update("UPDATE koktelo.posts SET sentiment = :sentiment WHERE id = :id",
                new MapSqlParameterSource("id", postId).addValue("sentiment", sentiment.value()));
    }

    public record PendingPost(Long id, String board, String title, String body) {
    }

    public record TopicRef(Long id, String title, String summary) {
    }
}
