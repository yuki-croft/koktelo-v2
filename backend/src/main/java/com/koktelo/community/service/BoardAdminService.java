package com.koktelo.community.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.BoardKey;
import com.koktelo.community.dto.CommunityResponses.BoardResponse;
import com.koktelo.community.repository.BoardRepository;
import java.util.Arrays;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 관리자 게시판 설정(1-Pager 010 §3). 키 · 순서는 고정이고 이름 · 설명 · 사용 여부만 바꾼다. */
@Service
public class BoardAdminService {

    private final BoardRepository boardRepository;

    public BoardAdminService(BoardRepository boardRepository) {
        this.boardRepository = boardRepository;
    }

    /** ManagedBoard는 공개 게시판 응답과 모양이 같다({ key, name, description, enabled }). */
    @Transactional(readOnly = true)
    public List<BoardResponse> boards() {
        return boardRepository.findAllByOrderBySortOrderAsc().stream()
                .map(b -> new BoardResponse(b.getKey().value(), b.getName(), b.getDescription(), b.isEnabled()))
                .toList();
    }

    @Transactional
    public void update(String key, String name, String description, boolean enabled) {
        BoardKey boardKey = Arrays.stream(BoardKey.values())
                .filter(k -> k.value().equals(key))
                .findFirst()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        Board board = boardRepository.findByKey(boardKey).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        board.update(name, description, enabled);
    }
}
