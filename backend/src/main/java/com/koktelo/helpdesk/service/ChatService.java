package com.koktelo.helpdesk.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.helpdesk.dto.ChatDtos.ChatDetail;
import com.koktelo.helpdesk.dto.ChatDtos.ChatMessage;
import com.koktelo.helpdesk.dto.ChatDtos.ChatSummary;
import com.koktelo.helpdesk.repository.ChatStore;
import com.koktelo.helpdesk.repository.ChatStore.ChatRow;
import com.koktelo.helpdesk.repository.TicketStore;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * AI 채팅 상담의 목록 · 생성 · 상세 · 저장 · 운영팀 넘기기(1-Pager 014). 남의 상담은 없는 것과 같다(404).
 * 넘긴 상담은 잠기고(C), 질문 · 답은 답이 끝난 뒤 한 트랜잭션으로 저장한다(B1).
 */
@Service
public class ChatService {

    static final int MAX_MESSAGES = 40;
    static final int HISTORY_FOR_PROMPT = 20;
    static final int TITLE_CODE_POINTS = 40;

    private final ChatStore chats;
    private final TicketStore tickets;
    private final Clock clock;

    public ChatService(ChatStore chats, TicketStore tickets, Clock clock) {
        this.chats = chats;
        this.tickets = tickets;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<ChatSummary> list(Long userId, int page, int size) {
        long total = chats.countByUser(userId);
        List<ChatSummary> items = total == 0 ? List.of() : chats.pageByUser(userId, (long) page * size, size);
        int totalPages = (int) ((total + size - 1) / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }

    @Transactional
    public Long create(Long userId) {
        return chats.create(userId, clock.instant());
    }

    @Transactional(readOnly = true)
    public ChatDetail detail(Long userId, Long chatId) {
        ChatRow chat = find(userId, chatId, false);
        return new ChatDetail(String.valueOf(chat.id()), chat.title(),
                chat.ticketId() == null ? null : String.valueOf(chat.ticketId()), chats.messages(chatId, MAX_MESSAGES));
    }

    /** 새 질문을 보내기 전 확인: 잠김 · 한도. 통과하면 프롬프트에 넣을 최근 대화를 돌려준다. */
    @Transactional(readOnly = true)
    public List<ChatMessage> historyForNewQuestion(Long userId, Long chatId) {
        ChatRow chat = find(userId, chatId, false);
        requireOpen(chat);
        return chats.messages(chatId, HISTORY_FOR_PROMPT);
    }

    /** 답이 끝난 뒤 질문 · 답을 함께 저장한다. 그사이 넘겨졌거나 한도를 넘었으면 저장하지 않는다. */
    @Transactional
    public SavedTurn saveTurn(Long userId, Long chatId, String question, String answer, UUID requestId) {
        ChatRow chat = find(userId, chatId, true);
        requireOpen(chat);
        Instant now = clock.instant();
        Long questionId = chats.addMessage(chatId, "user", question, now, requestId);
        Long answerId = chats.addMessage(chatId, "assistant", answer, now.plusMillis(1));
        String title = chat.messageCount() == 0 ? title(question) : chat.title();
        chats.touch(chatId, title, now);
        return new SavedTurn(String.valueOf(questionId), String.valueOf(answerId), title);
    }

    @Transactional(readOnly = true)
    public Optional<SavedTurn> findSavedTurn(Long userId, Long chatId, UUID requestId) {
        ChatRow chat = find(userId, chatId, false);
        return chats.findTurn(chatId, requestId).map(turn -> new SavedTurn(
                String.valueOf(turn.questionId()), String.valueOf(turn.answerId()), chat.title()));
    }

    /** 대화록을 담은 문의를 만들고 상담을 잠근다(문의 생성 · 연결 한 트랜잭션). */
    @Transactional
    public Long escalate(Long userId, Long chatId) {
        ChatRow chat = find(userId, chatId, true);
        if (chat.escalated()) {
            throw new ApiException(ErrorCode.CHAT_ESCALATED);
        }
        List<ChatMessage> messages = chats.messages(chatId, MAX_MESSAGES);
        if (messages.stream().noneMatch(m -> "user".equals(m.role()))) {
            throw new ApiException(ErrorCode.CHAT_EMPTY);
        }
        Instant now = clock.instant();
        Long ticketId = tickets.createEscalated(userId, chat.title(), ChatTranscript.of(messages), now);
        chats.linkTicket(chatId, ticketId, now);
        return ticketId;
    }

    static String title(String question) {
        String oneLine = question.replaceAll("\\s+", " ").strip();
        if (oneLine.codePointCount(0, oneLine.length()) <= TITLE_CODE_POINTS) {
            return oneLine;
        }
        return oneLine.substring(0, oneLine.offsetByCodePoints(0, TITLE_CODE_POINTS)) + "…";
    }

    private static void requireOpen(ChatRow chat) {
        if (chat.escalated()) {
            throw new ApiException(ErrorCode.CHAT_ESCALATED);
        }
        if (chat.messageCount() + 2 > MAX_MESSAGES) {
            throw new ApiException(ErrorCode.CHAT_LIMIT);
        }
    }

    private ChatRow find(Long userId, Long chatId, boolean forUpdate) {
        return chats.findOwned(chatId, userId, forUpdate).orElseThrow(() -> new ApiException(ErrorCode.CHAT_NOT_FOUND));
    }

    public record SavedTurn(String userMessageId, String messageId, String title) {
    }
}
