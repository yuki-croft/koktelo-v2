package com.koktelo.helpdesk.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.helpdesk.dto.ChatDtos.ChatMessage;
import com.koktelo.helpdesk.repository.ChatStore;
import com.koktelo.helpdesk.repository.ChatStore.ChatRow;
import com.koktelo.helpdesk.repository.TicketStore;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** 상담 규칙: 남의 상담 404, 잠김 · 한도 409, 첫 질문이 제목, 넘기기(빈 상담 400 · 두 번 409 · 대화록 · 잠금). */
@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");

    @Mock
    private ChatStore chats;

    @Mock
    private TicketStore tickets;

    private ChatService service;

    @BeforeEach
    void setUp() {
        service = new ChatService(chats, tickets, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void othersChatIs404() {
        given(chats.findOwned(3L, 8L, false)).willReturn(Optional.empty());

        assertError(() -> service.detail(8L, 3L), ErrorCode.CHAT_NOT_FOUND);
    }

    @Test
    void escalatedOrFullChatRejectsNewQuestion() {
        given(chats.findOwned(3L, 7L, false)).willReturn(Optional.of(new ChatRow(3L, "제목", 12L, 4)));
        given(chats.findOwned(4L, 7L, false)).willReturn(Optional.of(new ChatRow(4L, "제목", null, 40)));

        assertError(() -> service.historyForNewQuestion(7L, 3L), ErrorCode.CHAT_ESCALATED);
        assertError(() -> service.historyForNewQuestion(7L, 4L), ErrorCode.CHAT_LIMIT);
    }

    @Test
    void firstTurnSavesBothMessagesAndSetsTitle() {
        given(chats.findOwned(3L, 7L, true)).willReturn(Optional.of(new ChatRow(3L, "새 상담", null, 0)));
        given(chats.addMessage(3L, "user", "비밀번호를   잊었어요\n어떻게 하죠", NOW, null)).willReturn(10L);
        given(chats.addMessage(3L, "assistant", "메일을 보내 보세요.", NOW.plusMillis(1))).willReturn(11L);

        var saved = service.saveTurn(7L, 3L, "비밀번호를   잊었어요\n어떻게 하죠", "메일을 보내 보세요.", null);

        assertThat(saved.messageId()).isEqualTo("11");
        assertThat(saved.title()).isEqualTo("비밀번호를 잊었어요 어떻게 하죠");
        verify(chats).touch(3L, "비밀번호를 잊었어요 어떻게 하죠", NOW);
    }

    @Test
    void escalationNeedsQuestionAndHappensOnce() {
        given(chats.findOwned(3L, 7L, true)).willReturn(Optional.of(new ChatRow(3L, "제목", null, 0)));
        given(chats.messages(3L, ChatService.MAX_MESSAGES)).willReturn(List.of());
        given(chats.findOwned(4L, 7L, true)).willReturn(Optional.of(new ChatRow(4L, "제목", 12L, 2)));

        assertError(() -> service.escalate(7L, 3L), ErrorCode.CHAT_EMPTY);
        assertError(() -> service.escalate(7L, 4L), ErrorCode.CHAT_ESCALATED);
        verify(tickets, never()).createEscalated(any(), anyString(), anyString(), any());
    }

    @Test
    void escalationCreatesTicketWithTranscriptAndLinksChat() {
        given(chats.findOwned(3L, 7L, true)).willReturn(Optional.of(new ChatRow(3L, "환불 문의", null, 2)));
        given(chats.messages(3L, ChatService.MAX_MESSAGES)).willReturn(List.of(
                new ChatMessage("10", "user", "두 번 결제됐어요", NOW.toString()),
                new ChatMessage("11", "assistant", "운영팀 확인이 필요해요.", NOW.toString())));
        given(tickets.createEscalated(7L, "환불 문의", "사용자: 두 번 결제됐어요\n\nAI 상담사: 운영팀 확인이 필요해요.", NOW))
                .willReturn(12L);

        assertThat(service.escalate(7L, 3L)).isEqualTo(12L);
        verify(chats).linkTicket(3L, 12L, NOW);
    }

    private static void assertError(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.errorCode()).isEqualTo(code));
    }
}
