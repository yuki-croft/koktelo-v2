package com.koktelo.helpdesk.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.AiStreamIncompleteException;
import com.koktelo.helpdesk.ai.ExaoneStreamClient;
import com.koktelo.helpdesk.service.ChatService.SavedTurn;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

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
        given(chatService.saveTurn(7L, 3L, "안녕", "안녕하세요", null)).willReturn(new SavedTurn("10", "11", "안녕"));

        assertThat(service.start(7L, 3L, "안녕", null)).isNotNull();

        verify(chatService).saveTurn(7L, 3L, "안녕", "안녕하세요", null);
        assertThat(service.isBusy(3L)).isFalse();
    }

    @Test
    void aiFailureSavesNothing() {
        ChatStreamService service = new ChatStreamService(chatService, client, Runnable::run);
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());
        given(client.stream(anyList(), any())).willThrow(new AiReplyException("exaone_stream_timeout", true));

        service.start(7L, 3L, "안녕", null);

        verify(chatService, never()).saveTurn(any(), any(), any(), any(), any());
        assertThat(service.isBusy(3L)).isFalse();
    }

    @Test
    void secondMessageWhileAnsweringIs409() {
        Executor holdForever = task -> { };
        ChatStreamService service = new ChatStreamService(chatService, client, holdForever);
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());

        service.start(7L, 3L, "첫 질문", null);

        assertThatThrownBy(() -> service.start(7L, 3L, "또 질문", null))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.CHAT_BUSY));
    }

    @Test
    void fullPoolIs503AndReleasesChat() {
        Executor full = task -> {
            throw new RejectedExecutionException("full");
        };
        ChatStreamService service = new ChatStreamService(chatService, client, full);
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());

        assertThatThrownBy(() -> service.start(7L, 3L, "질문", null))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.CHAT_SERVER_BUSY));
        assertThat(service.isBusy(3L)).isFalse();
    }

    @Test
    void incompleteStreamEmitsErrorWithoutSaving() throws Exception {
        UUID requestId = UUID.randomUUID();
        var service = new ChatStreamService(chatService, client, Runnable::run);
        given(chatService.findSavedTurn(7L, 3L, requestId)).willReturn(Optional.empty());
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());
        given(client.stream(anyList(), any())).willThrow(new AiStreamIncompleteException());

        assertThat(streamBody(service, requestId)).contains("event:error", "\"code\":\"AI_INCOMPLETE\"")
                .doesNotContain("event:done");
        verify(chatService, never()).saveTurn(any(), any(), any(), any(), any());
        assertThat(service.isBusy(3L)).isFalse();
    }

    @Test
    void savedTurnEmitsDoneWithoutCallingAi() throws Exception {
        UUID requestId = UUID.randomUUID();
        var executor = mock(Executor.class);
        var service = new ChatStreamService(chatService, client, executor);
        given(chatService.findSavedTurn(7L, 3L, requestId))
                .willReturn(Optional.of(new SavedTurn("10", "11", "안녕")));

        assertThat(streamBody(service, requestId)).contains("event:done", "\"userMessageId\":\"10\"",
                "\"messageId\":\"11\"");
        verifyNoInteractions(client, executor);
        verify(chatService, never()).saveTurn(any(), any(), any(), any(), any());
    }

    @Test
    void duplicateDuringSaveEmitsDoneForExistingTurn() throws Exception {
        UUID requestId = UUID.randomUUID();
        var service = new ChatStreamService(chatService, client, Runnable::run);
        given(chatService.findSavedTurn(7L, 3L, requestId))
                .willReturn(Optional.empty(), Optional.of(new SavedTurn("10", "11", "안녕")));
        given(chatService.historyForNewQuestion(7L, 3L)).willReturn(List.of());
        given(client.stream(anyList(), any())).willReturn("새 답");
        given(chatService.saveTurn(7L, 3L, "안녕", "새 답", requestId))
                .willThrow(new DuplicateKeyException("duplicate requestId"));

        assertThat(streamBody(service, requestId)).contains("event:done", "\"messageId\":\"11\"")
                .doesNotContain("event:error");
        assertThat(service.isBusy(3L)).isFalse();
    }

    private static String streamBody(ChatStreamService service, UUID requestId) throws Exception {
        var mvc = MockMvcBuilders.standaloneSetup(new StreamEndpoint(service, requestId)).build();
        var started = mvc.perform(get("/test-stream")).andExpect(request().asyncStarted()).andReturn();
        return mvc.perform(asyncDispatch(started)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    @RestController
    record StreamEndpoint(ChatStreamService service, UUID requestId) {
        @GetMapping("/test-stream")
        SseEmitter stream() {
            return service.start(7L, 3L, "안녕", requestId);
        }
    }
}
