package com.koktelo.admin.web;

import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageDefaults;
import com.koktelo.common.web.PageResponse;
import com.koktelo.helpdesk.dto.SupportDtos.SupportStatistics;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.service.SupportStatsService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 계약 /admin/support/stats(관리자 · 마스터). 기간은 한국 날짜 · 양 끝 포함(1-Pager 012 A1). */
@RestController
@RequestMapping("/api/v1/admin/support/stats")
public class AdminSupportStatsController {

    private final SupportStatsService statsService;

    public AdminSupportStatsController(SupportStatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping
    public SupportStatistics statistics(@Valid @ModelAttribute StatsQuery query) {
        return statsService.statistics(KstDateRange.of(query.from(), query.to()));
    }

    @GetMapping("/groups/{id}/tickets")
    public PageResponse<TicketSummary> groupTickets(@PathVariable Long id, @Valid @ModelAttribute StatsQuery query) {
        return statsService.groupTickets(id, KstDateRange.of(query.from(), query.to()), query.pageOrDefault(),
                query.sizeOrDefault());
    }

    /** from · to(YYYY-MM-DD) · page · size. */
    public record StatsQuery(
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate from,
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate to,
            @Min(value = 0, message = "page는 0 이상이어야 해요.")
            Integer page,
            @Min(value = 1, message = "size는 1 이상이어야 해요.")
            @Max(value = PageDefaults.MAX_SIZE, message = "size는 100 이하여야 해요.")
            Integer size) {

        int pageOrDefault() {
            return page == null ? 0 : page;
        }

        int sizeOrDefault() {
            return size == null ? PageDefaults.SIZE : size;
        }
    }
}
