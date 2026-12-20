package com.civiclens.ai.dto;

import com.civiclens.ai.entity.NotificationType;
import java.time.LocalDateTime;

public class NotificationDtos {
    public record NotificationDto(
            Long id,
            Long complaintId,
            String complaintTrackingId,
            String title,
            String message,
            NotificationType type,
            boolean read,
            LocalDateTime readAt,
            LocalDateTime createdAt
    ) {}
}

