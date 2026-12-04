package com.koktelo.helpdesk.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.community.dto.CommunityResponses.Author;
import com.koktelo.helpdesk.dto.SupportDtos.TicketDetail;
import com.koktelo.helpdesk.repository.AdminTicketStore;
import com.koktelo.helpdesk.repository.TicketStore;
import com.koktelo.notification.repository.NotificationStore;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** 운영팀 답변 알림(본인 문의면 생략), 없는 문의 404, KST 기간 변환(1-Pager 012). */
@ExtendWith(MockitoExtension.class)
class AdminSupportServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");

    @Mock
    private TicketStore tickets;

    @Mock
    private AdminTicketStore adminTickets;

    @Mock
    private NotificationStore notifications;

    private AdminSupportService service;

    @BeforeEach
    void setUp() {
        service = new AdminSupportService(tickets, adminTickets, notifications, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void replyNotifiesAuthor() {
        given(tickets.findAny(12L)).willReturn(Optional.of(ticket("7")));
        given(adminTickets.addStaffComment(12L, 8L, "확인했어요.", NOW)).willReturn(41L);

        assertThat(service.reply(8L, 12L, "확인했어요.")).isEqualTo(41L);
        verify(notifications).add(7L, "ticket_reply", "문의 답변", "운영팀이 '로그인 문의' 문의에 답변했어요.",
                "/support/12");
    }

    @Test
    void replyToOwnTicketSkipsNotification() {
        given(tickets.findAny(12L)).willReturn(Optional.of(ticket("8")));
        given(adminTickets.addStaffComment(12L, 8L, "메모", NOW)).willReturn(42L);

        service.reply(8L, 12L, "메모");

        verifyNoInteractions(notifications);
    }

    @Test
    void missingTicketIs404() {
        given(tickets.findAny(99L)).willReturn(Optional.empty());
        given(adminTickets.changeState(99L, "open", NOW)).willReturn(0);

        assertError(() -> service.reply(8L, 99L, "x"));
        assertError(() -> service.changeState(99L, "open"));
    }

    @Test
    void kstRangeIncludesBothDays() {
        KstDateRange range = KstDateRange.of(LocalDate.parse("2026-12-02"), LocalDate.parse("2026-12-04"));

        assertThat(range.start()).isEqualTo(Instant.parse("2026-12-01T15:00:00Z"));
        assertThat(range.end()).isEqualTo(Instant.parse("2026-12-04T15:00:00Z"));
        assertThat(KstDateRange.of(null, null)).isEqualTo(new KstDateRange(null, null));
        assertThatThrownBy(() -> KstDateRange.of(LocalDate.parse("2026-12-05"), LocalDate.parse("2026-12-04")))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.DATE_RANGE_INVALID));
    }

    private static TicketDetail ticket(String authorId) {
        return new TicketDetail("12", "로그인 문의", "open", "complete", NOW.toString(), "본문",
                new Author(authorId, "민트"), List.of());
    }

    private static void assertError(org.assertj.core.api.ThrowableAssert.ThrowingCallable call) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.TICKET_NOT_FOUND));
    }
}
