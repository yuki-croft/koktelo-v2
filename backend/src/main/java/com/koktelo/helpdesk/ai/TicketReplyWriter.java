package com.koktelo.helpdesk.ai;

import com.koktelo.notification.repository.NotificationStore;
import com.koktelo.helpdesk.repository.TicketAiStore;
import com.koktelo.helpdesk.repository.TicketAiStore.Claim;
import java.time.Instant;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** AI 댓글 저장 · 상태 변경 · 알림을 한 트랜잭션으로 묶는다(계약 ai_worker_rules). */
@Component
public class TicketReplyWriter {

    static final String NOTIFICATION_TITLE = "문의 답변";
    private static final int TITLE_PREVIEW_CODE_POINTS = 40;

    private final TicketAiStore store;
    private final NotificationStore notifications;

    public TicketReplyWriter(TicketAiStore store, NotificationStore notifications) {
        this.store = store;
        this.notifications = notifications;
    }

    @Transactional
    public void complete(Claim claim, String reply, Instant now) {
        boolean inserted = store.insertReply(claim.ticketId(), reply, now);
        store.markState(claim.ticketId(), "complete", now);
        if (inserted) {
            notifications.add(claim.authorId(), "ticket_reply", NOTIFICATION_TITLE, description(claim.title()),
                    "/support/" + claim.ticketId());
        }
    }

    @Transactional
    public void fail(Long ticketId, Instant now) {
        store.markState(ticketId, "failed", now);
    }

    static String description(String title) {
        String preview = title.codePointCount(0, title.length()) <= TITLE_PREVIEW_CODE_POINTS
                ? title
                : title.substring(0, title.offsetByCodePoints(0, TITLE_PREVIEW_CODE_POINTS)) + "…";
        return "'" + preview + "' 문의에 AI 답변이 등록됐어요.";
    }
}
