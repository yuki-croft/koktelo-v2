package com.koktelo.helpdesk.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.helpdesk.repository.TicketAiStore;
import com.koktelo.helpdesk.repository.TicketAiStore.Claim;
import com.koktelo.notification.repository.NotificationStore;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class TicketReplyWriterTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");

    @Mock
    private TicketAiStore store;

    @Mock
    private NotificationStore notifications;

    @InjectMocks
    private TicketReplyWriter writer;

    @Test
    void newReplyCompletesAndNotifiesAuthor() {
        given(store.insertReply(12L, "답변", NOW)).willReturn(true);

        writer.complete(new Claim(12L, 7L, "로그인 문의", "내용", 1), "답변", NOW);

        verify(store).markState(12L, "complete", NOW);
        verify(notifications).add(7L, "ticket_reply", "문의 답변", "'로그인 문의' 문의에 AI 답변이 등록됐어요.",
                "/support/12");
    }

    @Test
    void existingReplyCompletesWithoutSecondNotification() {
        given(store.insertReply(12L, "답변", NOW)).willReturn(false);

        writer.complete(new Claim(12L, 7L, "로그인 문의", "내용", 2), "답변", NOW);

        verify(store).markState(12L, "complete", NOW);
        verifyNoInteractions(notifications);
    }

    @Test
    void longTitleIsShortenedInNotification() {
        assertThat(TicketReplyWriter.description("가".repeat(45))).isEqualTo("'" + "가".repeat(40) + "…' 문의에 AI 답변이 등록됐어요.");
    }
}
