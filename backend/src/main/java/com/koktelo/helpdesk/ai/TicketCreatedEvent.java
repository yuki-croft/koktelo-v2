package com.koktelo.helpdesk.ai;

/** 문의가 저장됐다. 커밋 뒤 자동 답변 작업이 받는다. */
public record TicketCreatedEvent(Long ticketId) {
}
