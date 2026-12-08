package com.koktelo.community.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.koktelo.catalog.repository.CocktailRepository;
import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koktelo.community.repository.PostModerationStore;
import com.koktelo.community.repository.PostRepository;
import com.koktelo.community.repository.ReportStore;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/** 신고 조치 → 글 숨김, 기각 → 글 그대로, 없는 신고 · 삭제 글 404, 검색어 패턴(1-Pager 010). */
@ExtendWith(MockitoExtension.class)
class CommunityModerationServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");

    @Mock
    private PostRepository postRepository;

    @Mock
    private CocktailRepository cocktailRepository;

    @Mock
    private ReportStore reportStore;

    @Mock
    private PostModerationStore moderationStore;

    private CommunityModerationService service;

    @BeforeEach
    void setUp() {
        service = new CommunityModerationService(postRepository, cocktailRepository, reportStore, moderationStore,
                new ObjectMapper(),
                Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void actionedReportHidesPost() {
        given(reportStore.postIdOf(31L)).willReturn(Optional.of(5L));
        given(reportStore.decide(31L, "actioned", 8L, NOW)).willReturn(true);

        service.changeReportState(8L, 31L, "actioned");

        verify(moderationStore).setHidden(5L, true);
    }

    @Test
    void dismissedReportLeavesPostAlone() {
        given(reportStore.postIdOf(31L)).willReturn(Optional.of(5L));
        given(reportStore.decide(31L, "dismissed", 8L, NOW)).willReturn(true);

        service.changeReportState(8L, 31L, "dismissed");

        verify(moderationStore, never()).setHidden(anyLong(), Mockito.anyBoolean());
    }

    @Test
    void missingReportIs404() {
        given(reportStore.postIdOf(99L)).willReturn(Optional.empty());

        assertError(() -> service.changeReportState(8L, 99L, "open"), ErrorCode.REPORT_NOT_FOUND);
    }

    @Test
    void hidingDeletedPostIs404() {
        given(moderationStore.setHidden(5L, true)).willReturn(false);

        assertError(() -> service.setHidden(5L, true), ErrorCode.POST_NOT_FOUND);
    }

    @Test
    void blankQueryListsAllAndKeywordIsEscaped() {
        given(postRepository.findForAdmin(any(), any(Pageable.class))).willReturn(Page.empty());

        service.posts("  ", 0, 20);
        service.posts("50%_진", 0, 20);

        verify(postRepository).findForAdmin(Mockito.eq("%"), any(Pageable.class));
        verify(postRepository).findForAdmin(Mockito.eq("%50\\%\\_진%"), any(Pageable.class));
    }

    private static void assertError(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(e.errorCode()).isEqualTo(code));
    }
}
