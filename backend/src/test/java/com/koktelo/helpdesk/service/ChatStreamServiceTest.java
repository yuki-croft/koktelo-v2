package com.koktelo.helpdesk.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.ExaoneStreamClient;
import com.koktelo.helpdesk.service.ChatService.SavedTurn;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** 스트리밍 상담: 성공 시 저장, AI 실패 시 저장 없음, 끝나면 바쁨 해제, 동시 전송 409, 풀 가득 503. */
@ExtendWith(MockitoExtension.class)
class ChatStreamServiceTest {

    @Mock
    private ChatService chatService;

    @Mock
    private ExaoneStreamClient client;

    @Test
    void successSavesTurnAndReleasesChat() {
        ChatStreamService service = new ChatStreamService(chatService, client, Runnable::run);
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());
        given(client.stream(anyList(), any())).willAnswer(call -> {
            ExaoneStreamClient.Listener listener = call.getArgument(1);
            listener.onThinking();
            listener.onDelta("안녕하세요");
            return "안녕하세요";
        });
        given(chatService.saveTurn(7L, 3L, "안녕", "안녕하세요")).willReturn(new SavedTurn("10", "11", "안녕"));

        assertThat(service.start(7L, 3L, "안녕")).isNotNull();

        verify(chatService).saveTurn(7L, 3L, "안녕", "안녕하세요");
        assertThat(service.isBusy(3L)).isFalse();
    }

    @Test
    void aiFailureSavesNothing() {
        ChatStreamService service = new ChatStreamService(chatService, client, Runnable::run);
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());
        given(client.stream(anyList(), any())).willThrow(new AiReplyException("exaone_stream_timeout", true));

        service.start(7L, 3L, "안녕");

        verify(chatService, never()).saveTurn(any(), any(), any(), any());
        assertThat(service.isBusy(3L)).isFalse();
    }

    @Test
    void secondMessageWhileAnsweringIs409() {
        Executor holdForever = task -> { };
        ChatStreamService service = new ChatStreamService(chatService, client, holdForever);
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());

        service.start(7L, 3L, "첫 질문");

        assertThatThrownBy(() -> service.start(7L, 3L, "또 질문"))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.CHAT_BUSY));
    }

    @Test
    void fullPoolIs503AndReleasesChat() {
        Executor full = task -> {
            throw new RejectedExecutionException("full");
        };
        ChatStreamService service = new ChatStreamService(chatService, client, full);
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());

        assertThatThrownBy(() -> service.start(7L, 3L, "질문"))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.CHAT_SERVER_BUSY));
        assertThat(service.isBusy(3L)).isFalse();
    }
}
