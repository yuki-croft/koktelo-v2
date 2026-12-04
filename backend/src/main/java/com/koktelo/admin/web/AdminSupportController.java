package com.koktelo.admin.web;

import com.koktelo.auth.security.AuthenticatedUser;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageDefaults;
import com.koktelo.common.web.PageResponse;
import com.koktelo.community.dto.CommunityResponses.IdResponse;
import com.koktelo.helpdesk.dto.SupportDtos;
import com.koktelo.helpdesk.dto.SupportDtos.StaffReplyInput;
import com.koktelo.helpdesk.dto.SupportDtos.TicketDetail;
import com.koktelo.helpdesk.dto.SupportDtos.TicketStateInput;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.service.AdminSupportService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.net.URI;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 /admin/support/tickets(관리자 · 마스터). 통계(/admin/support/stats)는 4단계에서 만든다. */
@RestController
@RequestMapping("/api/v1/admin/support/tickets")
public class AdminSupportController {

    private final AdminSupportService supportService;

    public AdminSupportController(AdminSupportService supportService) {
        this.supportService = supportService;
    }

    @GetMapping
    public PageResponse<TicketSummary> list(@Valid @ModelAttribute TicketQuery query) {
        return supportService.list(query.stateOrNull(), KstDateRange.of(query.from(), query.to()),
                query.pageOrDefault(), query.sizeOrDefault());
    }

    @GetMapping("/{id}")
    public TicketDetail detail(@PathVariable Long id) {
        return supportService.detail(id);
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<IdResponse> reply(@AuthenticationPrincipal AuthenticatedUser staff, @PathVariable Long id,
            @Valid @RequestBody StaffReplyInput input) {
        Long commentId = supportService.reply(staff.getId(), id, input.body());
        return ResponseEntity.created(URI.create("/api/v1/admin/support/tickets/" + id))
                .body(new IdResponse(String.valueOf(commentId)));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<Void> changeState(@PathVariable Long id, @Valid @RequestBody TicketStateInput input) {
        supportService.changeState(id, input.state());
        return ResponseEntity.noContent().build();
    }

    /** state · from · to(YYYY-MM-DD, 한국 시간, 양 끝 포함) · page · size. 빈 state는 전체다. */
    public record TicketQuery(
            @Pattern(regexp = "|" + SupportDtos.TICKET_STATES, message = "알 수 없는 처리 상태예요.")
            String state,
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate from,
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate to,
            @Min(value = 0, message = "page는 0 이상이어야 해요.")
            Integer page,
            @Min(value = 1, message = "size는 1 이상이어야 해요.")
            @Max(value = PageDefaults.MAX_SIZE, message = "size는 100 이하여야 해요.")
            Integer size) {

        String stateOrNull() {
            return state == null || state.isBlank() ? null : state;
        }

        int pageOrDefault() {
            return page == null ? 0 : page;
        }

        int sizeOrDefault() {
            return size == null ? PageDefaults.SIZE : size;
        }
    }
}
