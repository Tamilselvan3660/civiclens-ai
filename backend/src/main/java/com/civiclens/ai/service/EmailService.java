package com.civiclens.ai.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    public record DeliveryResult(String status, String message) {}

    private final JavaMailSender mailSender;
    private final boolean enabled;
    private final String host;
    private final String from;

    public EmailService(
            @Autowired(required = false) JavaMailSender mailSender,
            @Value("${app.mail.enabled:false}") boolean enabled,
            @Value("${spring.mail.host:}") String host,
            @Value("${app.mail.from:no-reply@civiclens.local}") String from
    ) {
        this.mailSender = mailSender;
        this.enabled = enabled;
        this.host = host;
        this.from = from;
    }

    public boolean isConfigured() {
        return enabled && mailSender != null && StringUtils.hasText(host);
    }

    public DeliveryResult sendEmail(String to, String subject, String body) {
        if (!isConfigured()) {
            log.info("SMTP email not configured (MAIL_ENABLED={}, MAIL_HOST set={}). Skipping email delivery to {}.",
                    enabled, StringUtils.hasText(host), to);
            return new DeliveryResult(
                    "NOT_CONFIGURED",
                    "SMTP email provider is not configured. Set MAIL_ENABLED=true, MAIL_HOST, MAIL_USERNAME, and MAIL_PASSWORD in backend environment variables."
            );
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(from);
            msg.setTo(to);
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.send(msg);
            return new DeliveryResult("SENT", "Email sent via configured SMTP server.");
        } catch (Exception ex) {
            log.error("Failed to send email via SMTP to {}: {}", to, ex.getMessage());
            return new DeliveryResult("FAILED", "Email delivery failed: " + ex.getMessage());
        }
    }
}

