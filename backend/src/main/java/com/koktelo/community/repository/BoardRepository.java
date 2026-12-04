package com.koktelo.community.repository;

import com.koktelo.community.domain.Board;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BoardRepository extends JpaRepository<Board, Long> {

    List<Board> findAllByOrderBySortOrderAsc();

    Optional<Board> findByKey(String key);

    boolean existsByKey(String key);

    @Query("SELECT COALESCE(MAX(b.sortOrder), 0) FROM Board b")
    int maxSortOrder();
}
