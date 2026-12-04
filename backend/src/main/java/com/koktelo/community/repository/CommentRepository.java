package com.koktelo.community.repository;

import com.koktelo.community.domain.Comment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    @EntityGraph(attributePaths = "author")
    @Query("select c from Comment c where c.postId = :postId and c.deletedAt is null")
    Page<Comment> findVisibleByPost(@Param("postId") Long postId, Pageable pageable);
}
