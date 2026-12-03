package com.koktelo.community.repository;

import com.koktelo.community.domain.PostRecipe;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PostRecipeRepository extends JpaRepository<PostRecipe, Long> {

    /** 상세용: 분류와 재료 줄을 함께 읽는다. 재료 행의 Ingredient는 default_batch_fetch_size로 묶어 읽는다. */
    @EntityGraph(attributePaths = {"category", "lines"})
    @Query("select r from PostRecipe r where r.postId = :postId")
    Optional<PostRecipe> findDetail(@Param("postId") Long postId);
}
