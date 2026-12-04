package com.koktelo.helpdesk.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.helpdesk.ai.AiReplyException;
import com.koktelo.helpdesk.ai.ChatPrompt;
import com.koktelo.helpdesk.ai.ExaoneStreamClient;
import com.koktelo.helpdesk.dto.ChatDtos.ChatMessage;
import com.koktelo.helpdesk.service.ChatService.SavedTurn;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * 상담 메시지를 EXAONE 스트리밍으로 답한다(1-Pager 014 A1 · B1). 확인(404 · 409)은 스트림을 열기 전에 끝내 일반 JSON 오류로
 * 돌려주고, 이후 결과는 SSE 이벤트(thinking · delta · done · error)로 보낸다. 브라우저가 떠나도 끝까지 받아 저장한다.
 * 로그에는 상담 ID · 글자 수 · 소요 시간만 남긴다.
 */
@Service
public class ChatStreamService {

    private static final Logger log = LoggerFactory.getLogger(ChatStreamService.class);
    static final long EMITTER_TIMEOUT_MS = 300_000L;

    private final ChatService chatService;
    private final ExaoneStreamClient client;
    private final Executor executor;
    private final Set<Long> busyChats = ConcurrentHashMap.newKeySet();

    public ChatStreamService(ChatService chatService, ExaoneStreamClient client,
            @Qualifier("aiChatExecutor") Executor executor) {
        this.chatService = chatService;
        this.client = client;
        this.executor = executor;
    }

    public SseEmitter start(Long userId, Long chatId, String question) {
        List<ChatMessage> history = chatService.historyForNewQuestion(userId, chatId);
        if (!busyChats.add(chatId)) {
            throw new ApiException(ErrorCode.CHAT_BUSY);
        }
        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
        try {
            executor.execute(() -> run(userId, chatId, question, history, emitter));
        } catch (RejectedExecutionException e) {
            busyChats.remove(chatId);
            throw new ApiException(ErrorCode.CHAT_SERVER_BUSY);
        }
        return emitter;
    }

    boolean isBusy(Long chatId) {
        return busyChats.contains(chatId);
    }

    void run(Long userId, Long chatId, String question, List<ChatMessage> history, SseEmitter emitter) {
        long started = System.nanoTime();
        EventSink sink = new EventSink(emitter);
        try {
            String answer = client.stream(ChatPrompt.messages(history, question), new ExaoneStreamClient.Listener() {
                @Override
                public void onThinking() {
                    sink.send("thinking", Map.of());
                }

                @Override
                public void onDelta(String text) {
                    sink.send("delta", Map.of("text", text));
                }
            });
            SavedTurn saved = chatService.saveTurn(userId, chatId, question, answer);
            sink.send("done", Map.of("userMessageId", saved.userMessageId(), "messageId", saved.messageId(),
                    "title", saved.title()));
            log.info("chat_reply_complete chatId={} answerChars={} elapsedMs={}", chatId, answer.length(),
                    elapsedMs(started));
        } catch (AiReplyException e) {
            sink.send("error", Map.of("code", "AI_UNAVAILABLE",
                    "detail", "AI 상담사가 지금 답하지 못했어요. 잠시 뒤 다시 보내 주세요."));
            log.warn("chat_reply_failed chatId={} reason={} elapsedMs={}", chatId, e.getMessage(), elapsedMs(started));
        } catch (ApiException e) {
            sink.send("error", Map.of("code", e.errorCode().name(), "detail", e.errorCode().message()));
            log.warn("chat_reply_rejected chatId={} code={}", chatId, e.errorCode().name());
        } catch (RuntimeException e) {
            sink.send("error", Map.of("code", "INTERNAL_ERROR", "detail", "답변을 저장하지 못했어요."));
            log.error("chat_reply_error chatId={} type={}", chatId, e.getClass().getSimpleName());
        } finally {
            busyChats.remove(chatId);
            sink.complete();
        }
    }

    private static long elapsedMs(long started) {
        return (System.nanoTime() - started) / 1_000_000;
    }

    /** 브라우저가 떠나 보내기가 실패하면 그 뒤로는 조용히 버린다(답은 계속 받아 저장한다). */
    static final class EventSink {

        private final SseEmitter emitter;
        private volatile boolean gone;

        EventSink(SseEmitter emitter) {
            this.emitter = emitter;
        }

        void send(String name, Object data) {
            if (gone) {
                return;
            }
            try {
                emitter.send(SseEmitter.event().name(name).data(data, MediaType.APPLICATION_JSON));
            } catch (IOException | IllegalStateException e) {
                gone = true;
            }
        }

        void complete() {
            if (!gone) {
                try {
                    emitter.complete();
                } catch (IllegalStateException ignored) {
                    // 이미 끝난 연결
                }
            }
        }
    }
}
