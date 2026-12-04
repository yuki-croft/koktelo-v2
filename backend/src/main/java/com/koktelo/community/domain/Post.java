package com.koktelo.community.domain;

import com.koktelo.user.domain.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * 게시글. 삭제는 deleted_at만 기록한다(신고 · 연결 도감 동기화 때 원본이 필요, 1-Pager 003 §2-C).
 * 레시피는 연관을 두지 않고 PostRecipeRepository로 따로 읽는다(목록 N+1 방지, 1-Pager 005 §2-B).
 */
@Entity
@Table(name = "posts")
public class Post {

    private static final String TIMESTAMPTZ = "timestamptz";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "board_id", nullable = false)
    private Board board;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "text")
    private String body;

    @Column(name = "image_media_id")
    private Long imageMediaId;

    @Column(nullable = false)
    private boolean hidden;

    /** 개수는 SQL로만 원자적으로 증감한다(1-Pager 006 A1). 엔티티 저장이 옛 값을 덮어쓰지 않게 막는다. */
    @Column(name = "like_count", nullable = false, insertable = false, updatable = false)
    private int likeCount;

    @Column(name = "comment_count", nullable = false, insertable = false, updatable = false)
    private int commentCount;

    @Column(name = "deleted_at", columnDefinition = TIMESTAMPTZ)
    private Instant deletedAt;

    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = TIMESTAMPTZ)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, columnDefinition = TIMESTAMPTZ)
    private Instant updatedAt;

    protected Post() {
    }

    public static Post write(Board board, User author, PostContent content, Instant now) {
        Post post = new Post();
        post.board = board;
        post.author = author;
        post.apply(content);
        post.createdAt = now;
        post.updatedAt = now;
        return post;
    }

    public void edit(PostContent content, Instant now) {
        apply(content);
        this.updatedAt = now;
    }

    public void delete(Instant now) {
        this.deletedAt = now;
        this.updatedAt = now;
    }

    /** 관리자 숨김 · 공개 복원(1-Pager 010). 연결 유저 도감의 공개 여부도 이 값을 따른다. */
    public void moderate(boolean hidden) {
        this.hidden = hidden;
    }

    public boolean isHidden() {
        return hidden;
    }

    public boolean isVisible() {
        return !hidden && deletedAt == null;
    }

    /** 지연 로딩 프록시에서도 id만 읽으므로 사용자 행을 추가로 조회하지 않는다. */
    public boolean isWrittenBy(Long userId) {
        return userId != null && userId.equals(author.getId());
    }

    private void apply(PostContent content) {
        this.title = content.title();
        this.body = content.body();
        this.imageMediaId = content.imageMediaId();
    }

    public Long getId() {
        return id;
    }

    public Board getBoard() {
        return board;
    }

    public User getAuthor() {
        return author;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public Long getImageMediaId() {
        return imageMediaId;
    }

    public int getLikeCount() {
        return likeCount;
    }

    public int getCommentCount() {
        return commentCount;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    /** 글의 사용자 입력 부분(제목 · 본문 · 이미지). */
    public record PostContent(String title, String body, Long imageMediaId) {
    }
}
