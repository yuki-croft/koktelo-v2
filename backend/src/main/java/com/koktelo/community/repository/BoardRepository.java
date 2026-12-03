package com.koktelo.community.repository;

import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.BoardKey;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoardRepository extends JpaRepository<Board, Long> {

    List<Board> findAllByOrderBySortOrderAsc();

    Optional<Board> findByKey(BoardKey key);
}
