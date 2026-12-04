package com.koktelo.notification.dto;

/** 계약 Notification { id, title, description, targetPath, createdAt, read }. targetPath는 null일 수 있다. */
public record NotificationResponse(
        String id, String title, String description, String targetPath, String createdAt, boolean read) {
}
