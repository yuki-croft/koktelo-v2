package com.koktelo.notification.service;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.koktelo.common.web.PageResponse;
import com.koktelo.notification.dto.NotificationResponse;
import com.koktelo.notification.repository.NotificationStore;
import java.time.Clock;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 내 알림 목록과 읽음 처리(1-Pager 007). 남의 알림 · 없는 알림은 구분하지 않고 404다(§2B). */
@Service
public class NotificationService {

    private final NotificationStore store;
    private final Clock clock;

    public NotificationService(NotificationStore store, Clock clock) {
        this.store = store;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> list(Long userId, int page, int size) {
        long total = store.count(userId);
        List<NotificationResponse> items = total == 0 ? List.of() : store.page(userId, (long) page * size, size);
        int totalPages = (int) ((total + size - 1) / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }

    @Transactional
    public void markRead(Long userId, Long notificationId) {
        if (store.markRead(userId, notificationId, clock.instant()) == 0) {
            throw new ApiException(ErrorCode.NOTIFICATION_NOT_FOUND);
        }
    }
}
