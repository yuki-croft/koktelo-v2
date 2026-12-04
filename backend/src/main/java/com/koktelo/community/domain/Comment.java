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

/** 댓글(V5 comments). 수정 · 삭제 API는 계약에 없어서 아직 없다(deleted_at 칼럼만 둠). */
@Entity
@Table(name = "comments")
public class Comment {

    private static final String TIMESTAMPTZ = "timestamptz";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "post_id", nullable = false, updatable = false)
    private Long postId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id", nullable = false, updatable = false)
    private User author;

    @Column(nullable = false)
    private String body;

    @Column(name = "deleted_at", columnDefinition = TIMESTAMPTZ)
    private Instant deletedAt;

    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = TIMESTAMPTZ)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, columnDefinition = TIMESTAMPTZ)
    private Instant updatedAt;

    protected Comment() {
    }

    public static Comment write(Long postId, User author, String body, Instant now) {
        Comment comment = new Comment();
        comment.postId = postId;
        comment.author = author;
        comment.body = body;
        comment.createdAt = now;
        comment.updatedAt = now;
        return comment;
    }

    public boolean isWrittenBy(Long userId) {
        return userId != null && userId.equals(author.getId());
    }

    public Long getId() {
        return id;
    }

    public User getAuthor() {
        return author;
    }

    public String getBody() {
        return body;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
