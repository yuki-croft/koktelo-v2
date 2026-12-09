package com.koktelo.community.service;

import com.koktelo.common.config.CacheConfig;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.BoardKind;
import com.koktelo.community.dto.CommunityResponses.BoardResponse;
import com.koktelo.community.dto.ModerationDtos.BoardCreateInput;
import com.koktelo.community.repository.BoardRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 관리자 게시판 설정(1-Pager 010 §3, 017). 이름 · 설명 · 사용 여부를 바꾸고, 새 게시판을 맨 뒤에 추가한다.
 * 키 · 종류는 만든 뒤 바꾸지 않는다(글 주소와 레시피 데이터가 키 · 종류에 묶여 있다).
 * 바꾸면 사용자용 게시판 목록 캐시를 커밋 뒤에 비운다(1-Pager 034). 운영자 목록(boards)은 캐시하지 않는다.
 */
@Service
public class BoardAdminService {

    private static final Logger log = LoggerFactory.getLogger(BoardAdminService.class);

    private final BoardRepository boardRepository;

    public BoardAdminService(BoardRepository boardRepository) {
        this.boardRepository = boardRepository;
    }

    @Transactional(readOnly = true)
    public List<BoardResponse> boards() {
        return boardRepository.findAllByOrderBySortOrderAsc().stream().map(BoardResponse::from).toList();
    }

    @Transactional
    @CacheEvict(cacheNames = CacheConfig.BOARDS, allEntries = true)
    public void update(String key, String name, String description, boolean enabled) {
        Board board = boardRepository.findByKey(key).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        board.update(name, description, enabled);
    }

    @Transactional
    @CacheEvict(cacheNames = CacheConfig.BOARDS, allEntries = true)
    public BoardResponse create(BoardCreateInput input) {
        BoardKind kind = BoardKind.parse(input.kind()).orElseThrow(() -> new ApiException(ErrorCode.BOARD_KIND_INVALID));
        if (boardRepository.existsByKey(input.key())) {
            throw new ApiException(ErrorCode.BOARD_KEY_TAKEN);
        }
        String description = input.description() == null ? "" : input.description().strip();
        Board board = Board.create(input.key(), kind, input.name().strip(), description,
                boardRepository.maxSortOrder() + 1);
        try {
            boardRepository.saveAndFlush(board);
        } catch (DataIntegrityViolationException exception) {
            // 같은 키로 동시에 두 번 만든 경우. uk_boards_key가 최종 판단이다.
            throw new ApiException(ErrorCode.BOARD_KEY_TAKEN);
        }
        log.info("board_created key={} kind={}", board.getKey(), kind.value());
        return BoardResponse.from(board);
    }
}
