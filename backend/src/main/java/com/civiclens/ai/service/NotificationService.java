package com.civiclens.ai.service;

import com.civiclens.ai.dto.NotificationDtos.NotificationDto;
import com.civiclens.ai.entity.*;
import com.civiclens.ai.exception.ApiException;
import com.civiclens.ai.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {
    private final NotificationRepository notificationRepo;
    private final EmailService emailService;

    public NotificationService(NotificationRepository notificationRepo, EmailService emailService) {
        this.notificationRepo = notificationRepo;
        this.emailService = emailService;
    }

    @Transactional
    public void notify(User recipient, Complaint complaint, String title, String message, NotificationType type) {
        Notification n = new Notification();
        n.setUser(recipient);
        n.setComplaint(complaint);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        notificationRepo.save(n);

        // Send real email only if SMTP is explicitly enabled & configured
        if (emailService.isConfigured() && recipient.isEmailVerified()) {
            emailService.sendEmail(recipient.getEmail(), "CivicLens AI: " + title, message);
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> getForUser(Long userId) {
        return notificationRepo.findByUser_IdOrderByCreatedAtDesc(userId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notificationRepo.countByUser_IdAndReadFalse(userId);
    }

    @Transactional
    public NotificationDto markRead(Long notificationId, Long userId) {
        Notification n = notificationRepo.findById(notificationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (!n.getUser().getId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not authorized to access this notification");
        }
        n.setRead(true);
        n.setReadAt(LocalDateTime.now());
        return toDto(notificationRepo.save(n));
    }

    @Transactional
    public int markAllRead(Long userId) {
        List<Notification> list = notificationRepo.findByUser_IdOrderByCreatedAtDesc(userId);
        int count = 0;
        LocalDateTime now = LocalDateTime.now();
        for (Notification n : list) {
            if (!n.isRead()) {
                n.setRead(true);
                n.setReadAt(now);
                count++;
            }
        }
        notificationRepo.saveAll(list);
        return count;
    }

    private NotificationDto toDto(Notification n) {
        return new NotificationDto(
                n.getId(),
                n.getComplaint() != null ? n.getComplaint().getId() : null,
                n.getComplaint() != null ? n.getComplaint().getTrackingId() : null,
                n.getTitle(),
                n.getMessage(),
                n.getType(),
                n.isRead(),
                n.getReadAt(),
                n.getCreatedAt()
        );
    }
}

