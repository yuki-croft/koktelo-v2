package com.koktelo.community.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.community.domain.Board;
import com.koktelo.community.domain.BoardKey;
import com.koktelo.community.repository.BoardRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class BoardAdminServiceTest {

    @Mock
    private BoardRepository boardRepository;

    @InjectMocks
    private BoardAdminService service;

    @Test
    void updatesExistingBoard() {
        Board board = Mockito.mock(Board.class);
        given(boardRepository.findByKey(BoardKey.QUESTIONS)).willReturn(Optional.of(board));

        service.update("questions", "질문", "물어보세요", false);

        verify(board).update("질문", "물어보세요", false);
    }

    @Test
    void unknownKeyIs404WithoutQuery() {
        assertThatThrownBy(() -> service.update("notice", "공지", "", true))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.NOT_FOUND));
        verifyNoInteractions(boardRepository);
    }
}
