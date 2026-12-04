package com.koktelo.helpdesk.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.web.PageQuery;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommunityResponses.IdResponse;
import com.koktelo.helpdesk.dto.SupportDtos.TicketDetail;
import com.koktelo.helpdesk.dto.SupportDtos.TicketInput;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.service.SupportTicketService;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 /support/tickets(JWT, 작성자 본인만). 관리자 경로는 관리자 단계에서 만든다. */
@RestController
@RequestMapping("/api/v1/support/tickets")
public class SupportTicketController {

    private final SupportTicketService ticketService;

    public SupportTicketController(SupportTicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping
    public PageResponse<TicketSummary> list(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @ModelAttribute PageQuery query) {
        return ticketService.list(user.getId(), query.pageOrDefault(), query.sizeOrDefault());
    }

    @PostMapping
    public ResponseEntity<IdResponse> create(
            @AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody TicketInput input) {
        Long id = ticketService.create(user.getId(), input.title(), input.body());
        return ResponseEntity.created(URI.create("/api/v1/support/tickets/" + id))
                .body(new IdResponse(String.valueOf(id)));
    }

    @GetMapping("/{id}")
    public TicketDetail detail(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return ticketService.detail(id, user.getId());
    }
}
