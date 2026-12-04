package com.koktelo.helpdesk.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.helpdesk.ai.TicketCreatedEvent;
import com.koktelo.helpdesk.dto.SupportDtos.TicketDetail;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.repository.TicketStore;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 내 문의 목록 · 접수 · 상세(1-Pager 009). 접수 성공 기준은 DB 저장이고, 자동 답변은 커밋 뒤 따로 돈다.
 * 남의 문의 · 없는 문의는 구분하지 않고 404다.
 */
@Service
public class SupportTicketService {

    private final TicketStore store;
    private final ApplicationEventPublisher events;

    public SupportTicketService(TicketStore store, ApplicationEventPublisher events) {
        this.store = store;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public PageResponse<TicketSummary> list(Long authorId, int page, int size) {
        long total = store.countByAuthor(authorId);
        List<TicketSummary> items = total == 0 ? List.of() : store.pageByAuthor(authorId, (long) page * size, size);
        int totalPages = (int) ((total + size - 1) / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }

    @Transactional
    public Long create(Long authorId, String title, String body) {
        Long id = store.create(authorId, title, body);
        events.publishEvent(new TicketCreatedEvent(id));
        return id;
    }

    @Transactional(readOnly = true)
    public TicketDetail detail(Long ticketId, Long viewerId) {
        return store.findOwned(ticketId, viewerId).orElseThrow(() -> new ApiException(ErrorCode.TICKET_NOT_FOUND));
    }
}
