package com.koktelo.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.notification.dto.NotificationResponse;
import com.koktelo.notification.repository.NotificationStore;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");

    @Mock
    private NotificationStore store;

    private NotificationService service;

    @BeforeEach
    void setUp() {
        service = new NotificationService(store, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void markReadUsesClockAndSucceedsWhenRowUpdated() {
        given(store.markRead(7L, 3L, NOW)).willReturn(1);

        service.markRead(7L, 3L);

        verify(store).markRead(7L, 3L, NOW);
    }

    @Test
    void markReadOfOthersOrMissingIs404() {
        given(store.markRead(7L, 9L, NOW)).willReturn(0);

        assertThatThrownBy(() -> service.markRead(7L, 9L))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.NOTIFICATION_NOT_FOUND));
    }

    @Test
    void listComputesPagesAndOffset() {
        var item = new NotificationResponse("5", "새 댓글", "", null, NOW.toString(), false);
        given(store.count(7L)).willReturn(41L);
        given(store.page(7L, 40L, 20)).willReturn(List.of(item));

        var page = service.list(7L, 2, 20);

        assertThat(page.items()).containsExactly(item);
        assertThat(page.totalElements()).isEqualTo(41);
        assertThat(page.totalPages()).isEqualTo(3);
    }

    @Test
    void emptyListSkipsPageQuery() {
        given(store.count(7L)).willReturn(0L);

        var page = service.list(7L, 0, 20);

        assertThat(page.items()).isEmpty();
        assertThat(page.totalPages()).isZero();
        verify(store, never()).page(anyLong(), anyLong(), anyInt());
    }
}
