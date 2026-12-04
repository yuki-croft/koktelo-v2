package com.koktelo.helpdesk.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.KstDateRange;
import com.koktelo.helpdesk.dto.SupportDtos.GroupStat;
import com.koktelo.helpdesk.repository.StatsStore;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SupportStatsServiceTest {

    private static final KstDateRange RANGE = new KstDateRange(Instant.parse("2026-12-01T15:00:00Z"),
            Instant.parse("2026-12-04T15:00:00Z"));

    @Mock
    private StatsStore store;

    @InjectMocks
    private SupportStatsService service;

    @Test
    void statisticsUseSameRangeForEveryCount() {
        given(store.totalTickets(RANGE.start(), RANGE.end())).willReturn(3L);
        given(store.unclassified(RANGE.start(), RANGE.end())).willReturn(1L);
        given(store.groups(RANGE.start(), RANGE.end())).willReturn(List.of(new GroupStat("902", "앱 안정성", "꺼짐", 2)));

        var stats = service.statistics(RANGE);

        assertThat(stats.totalTickets()).isEqualTo(3);
        assertThat(stats.unclassifiedCount()).isEqualTo(1);
        assertThat(stats.groups()).extracting(GroupStat::ticketCount).containsExactly(2L);
    }

    @Test
    void unknownGroupIs404() {
        given(store.groupExists(5L)).willReturn(false);

        assertThatThrownBy(() -> service.groupTickets(5L, RANGE, 0, 20))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.OPINION_GROUP_NOT_FOUND));
    }
}
