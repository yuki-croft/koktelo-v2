package com.koktelo.community.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Board;
import com.koktelo.community.dto.ModerationDtos.BoardCreateInput;
import com.koktelo.community.repository.BoardRepository;
import java.util.Optional;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

@ExtendWith(MockitoExtension.class)
class BoardAdminServiceTest {

    @Mock
    private BoardRepository boardRepository;

    @InjectMocks
    private BoardAdminService service;

    @Test
    void updatesExistingBoard() {
        Board board = Mockito.mock(Board.class);
        given(boardRepository.findByKey("questions")).willReturn(Optional.of(board));

        service.update("questions", "질문", "물어보세요", false);

        verify(board).update("질문", "물어보세요", false);
    }

    @Test
    void unknownKeyIs404() {
        given(boardRepository.findByKey("notice")).willReturn(Optional.empty());
        assertCode(() -> service.update("notice", "공지", "", true), ErrorCode.NOT_FOUND);
    }

    @Test
    void createsBoardAtTheEndWithTrimmedText() {
        given(boardRepository.existsByKey("free")).willReturn(false);
        given(boardRepository.maxSortOrder()).willReturn(2);

        var created = service.create(new BoardCreateInput("free", "general", " 자유 ", null));

        ArgumentCaptor<Board> saved = ArgumentCaptor.forClass(Board.class);
        verify(boardRepository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getSortOrder()).isEqualTo(3);
        assertThat(saved.getValue().isRecipe()).isFalse();
        assertThat(saved.getValue().isEnabled()).isTrue();
        assertThat(created.name()).isEqualTo("자유");
        assertThat(created.description()).isEmpty();
        assertThat(created.kind()).isEqualTo("general");
    }

    @Test
    void recipeKindBoardIsRecipe() {
        given(boardRepository.maxSortOrder()).willReturn(0);

        assertThat(service.create(new BoardCreateInput("homebar", "recipe", "홈바", "설명")).kind())
                .isEqualTo("recipe");
    }

    @Test
    void rejectsUnknownKindAndTakenKey() {
        assertCode(() -> service.create(new BoardCreateInput("free", "notice", "자유", "")),
                ErrorCode.BOARD_KIND_INVALID);
        given(boardRepository.existsByKey("recipes")).willReturn(true);
        assertCode(() -> service.create(new BoardCreateInput("recipes", "recipe", "레시피", "")),
                ErrorCode.BOARD_KEY_TAKEN);
        verify(boardRepository, never()).saveAndFlush(any());
    }

    @Test
    void concurrentDuplicateBecomesKeyTaken() {
        given(boardRepository.maxSortOrder()).willReturn(2);
        given(boardRepository.saveAndFlush(any())).willThrow(new DataIntegrityViolationException("uk_boards_key"));

        assertCode(() -> service.create(new BoardCreateInput("free", "general", "자유", "")),
                ErrorCode.BOARD_KEY_TAKEN);
    }

    private static void assertCode(ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.errorCode()).isEqualTo(code));
    }
}
