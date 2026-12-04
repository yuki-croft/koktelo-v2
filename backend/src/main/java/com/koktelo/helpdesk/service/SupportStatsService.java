package com.koktelo.helpdesk.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.common.web.PageResponse;
import com.koktelo.helpdesk.dto.SupportDtos.SupportStatistics;
import com.koktelo.helpdesk.dto.SupportDtos.TicketSummary;
import com.koktelo.helpdesk.repository.StatsStore;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 민원 통계와 그룹별 근거 문의(1-Pager 013). 둘 다 같은 기간(KstDateRange)을 쓴다. */
@Service
@Transactional(readOnly = true)
public class SupportStatsService {

    private final StatsStore store;

    public SupportStatsService(StatsStore store) {
        this.store = store;
    }

    public SupportStatistics statistics(KstDateRange range) {
        return new SupportStatistics(store.totalTickets(range.start(), range.end()),
                store.unclassified(range.start(), range.end()), store.groups(range.start(), range.end()));
    }

    public PageResponse<TicketSummary> groupTickets(Long groupId, KstDateRange range, int page, int size) {
        if (!store.groupExists(groupId)) {
            throw new ApiException(ErrorCode.OPINION_GROUP_NOT_FOUND);
        }
        long total = store.groupTicketCount(groupId, range.start(), range.end());
        List<TicketSummary> items = total == 0 ? List.of()
                : store.groupTickets(groupId, range.start(), range.end(), (long) page * size, size);
        int totalPages = (int) ((total + size - 1) / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }
}
