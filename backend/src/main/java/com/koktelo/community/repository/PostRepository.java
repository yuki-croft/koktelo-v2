package com.koktelo.community.repository;

import com.koktelo.community.domain.Post;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** 공개 글 = 숨김 아님 + 삭제 안 됨. 목록은 작성자 · 게시판을 함께 읽는다(EntityGraph). */
public interface PostRepository extends JpaRepository<Post, Long> {

    @EntityGraph(attributePaths = {"author", "board"})
    @Query("select p from Post p where p.board.id = :boardId and p.hidden = false and p.deletedAt is null")
    Page<Post> findVisibleByBoard(@Param("boardId") Long boardId, Pageable pageable);

    @EntityGraph(attributePaths = {"author", "board"})
    @Query("select p from Post p where p.author.id = :authorId and p.hidden = false and p.deletedAt is null")
    Page<Post> findVisibleByAuthor(@Param("authorId") Long authorId, Pageable pageable);

    @EntityGraph(attributePaths = {"author", "board"})
    @Query("select p from Post p where p.id = :id and p.hidden = false and p.deletedAt is null")
    Optional<Post> findVisible(@Param("id") Long id);
}
