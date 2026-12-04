package com.koktelo.helpdesk.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageResponse;
import com.koktelo.helpdesk.dto.SupportDtos.TicketDetail;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.repository.AdminTicketStore;
import com.koktelo.helpdesk.repository.TicketStore;
import com.koktelo.notification.repository.NotificationStore;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 운영팀 문의 관리(1-Pager 012). 운영팀 답변은 댓글 저장과 작성자 알림을 한 트랜잭션으로 묶는다.
 * 처리 상태(open · in_progress · resolved)는 AI 답변 상태와 따로 움직이고, 어느 방향으로든 바꿀 수 있다(재개방 허용).
 */
@Service
public class AdminSupportService {

    static final String NOTIFICATION_TITLE = "문의 답변";
    private static final int TITLE_PREVIEW_CODE_POINTS = 40;

    private final TicketStore tickets;
    private final AdminTicketStore adminTickets;
    private final NotificationStore notifications;
    private final Clock clock;

    public AdminSupportService(TicketStore tickets, AdminTicketStore adminTickets, NotificationStore notifications,
            Clock clock) {
        this.tickets = tickets;
        this.adminTickets = adminTickets;
        this.notifications = notifications;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<TicketSummary> list(String state, KstDateRange range, int page, int size) {
        long total = adminTickets.count(state, range.start(), range.end());
        List<TicketSummary> items = total == 0 ? List.of()
                : adminTickets.page(state, range.start(), range.end(), (long) page * size, size);
        int totalPages = (int) ((total + size - 1) / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }

    @Transactional(readOnly = true)
    public TicketDetail detail(Long ticketId) {
        return find(ticketId);
    }

    /** 운영팀 답변을 남기고, 작성자가 본인이 아니면 알림을 보낸다. */
    @Transactional
    public Long reply(Long staffId, Long ticketId, String body) {
        TicketDetail ticket = find(ticketId);
        Instant now = clock.instant();
        Long commentId = adminTickets.addStaffComment(ticketId, staffId, body, now);
        Long authorId = Long.valueOf(ticket.author().id());
        if (!authorId.equals(staffId)) {
            notifications.add(authorId, "ticket_reply", NOTIFICATION_TITLE, description(ticket.title()),
                    "/support/" + ticketId);
        }
        return commentId;
    }

    @Transactional
    public void changeState(Long ticketId, String state) {
        if (adminTickets.changeState(ticketId, state, clock.instant()) == 0) {
            throw new ApiException(ErrorCode.TICKET_NOT_FOUND);
        }
    }

    static String description(String title) {
        String preview = title.codePointCount(0, title.length()) <= TITLE_PREVIEW_CODE_POINTS
                ? title
                : title.substring(0, title.offsetByCodePoints(0, TITLE_PREVIEW_CODE_POINTS)) + "…";
        return "운영팀이 '" + preview + "' 문의에 답변했어요.";
    }

    private TicketDetail find(Long ticketId) {
        return tickets.findAny(ticketId).orElseThrow(() -> new ApiException(ErrorCode.TICKET_NOT_FOUND));
    }
}
