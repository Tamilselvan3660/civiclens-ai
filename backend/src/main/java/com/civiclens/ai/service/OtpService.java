package com.civiclens.ai.service;

import com.civiclens.ai.dto.AuthDtos.OtpDeliveryInfo;
import com.civiclens.ai.entity.*;
import com.civiclens.ai.exception.ApiException;
import com.civiclens.ai.repository.OtpVerificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class OtpService {
    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final OtpVerificationRepository otpRepo;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final SmsService smsService;
    private final int expirationMinutes;
    private final int resendCooldownSeconds;
    private final int maxAttempts;
    private final boolean logToConsoleWhenUnconfigured;

    public OtpService(
            OtpVerificationRepository otpRepo,
            PasswordEncoder passwordEncoder,
            EmailService emailService,
            SmsService smsService,
            @Value("${app.otp.expiration-minutes:5}") int expirationMinutes,
            @Value("${app.otp.resend-cooldown-seconds:60}") int resendCooldownSeconds,
            @Value("${app.otp.max-attempts:5}") int maxAttempts,
            @Value("${app.otp.log-to-console-when-unconfigured:false}") boolean logToConsoleWhenUnconfigured
    ) {
        this.otpRepo = otpRepo;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.smsService = smsService;
        this.expirationMinutes = expirationMinutes;
        this.resendCooldownSeconds = resendCooldownSeconds;
        this.maxAttempts = maxAttempts;
        this.logToConsoleWhenUnconfigured = logToConsoleWhenUnconfigured;
    }

    @Transactional
    public OtpDeliveryInfo issueOtp(User user, String target, OtpChannel channel, OtpPurpose purpose, boolean enforceCooldown) {
        String normalizedTarget = target.trim();

        if (enforceCooldown) {
            Optional<OtpVerification> latest = otpRepo
                    .findTopByTargetIgnoreCaseAndChannelAndPurposeOrderByCreatedAtDesc(normalizedTarget, channel, purpose);
            if (latest.isPresent()) {
                LocalDateTime cooldownEnd = latest.get().getResendAvailableAt();
                if (cooldownEnd != null && cooldownEnd.isAfter(LocalDateTime.now())) {
                    long waitSec = Math.max(1, Duration.between(LocalDateTime.now(), cooldownEnd).getSeconds());
                    throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                            "Please wait " + waitSec + " seconds before requesting another OTP.");
                }
            }
        }

        // Invalidate previous unverified OTPs for same target/channel/purpose
        List<OtpVerification> existing = otpRepo
                .findByTargetIgnoreCaseAndChannelAndPurposeAndVerifiedFalseAndInvalidatedFalse(normalizedTarget, channel, purpose);
        for (OtpVerification old : existing) {
            old.setInvalidated(true);
        }
        otpRepo.saveAll(existing);

        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        LocalDateTime now = LocalDateTime.now();

        String subject = "CivicLens AI Verification Code (" + purpose.name().replace('_', ' ') + ")";
        String text = "Your CivicLens AI verification code is: " + code
                + "\nThis code expires in " + expirationMinutes + " minutes. Do not share it with anyone.";

        String deliveryStatus;
        String deliveryMessage;
        if (channel == OtpChannel.EMAIL) {
            EmailService.DeliveryResult res = emailService.sendEmail(normalizedTarget, subject, text);
            deliveryStatus = res.status();
            deliveryMessage = res.message();
        } else {
            SmsService.DeliveryResult res = smsService.sendSms(normalizedTarget, text);
            deliveryStatus = res.status();
            deliveryMessage = res.message();
        }

        if ("NOT_CONFIGURED".equals(deliveryStatus) && logToConsoleWhenUnconfigured) {
            log.warn("[DEV-ONLY OTP] channel={} purpose={} target={} code={} (Provider unconfigured; never returned via API)",
                    channel, purpose, normalizedTarget, code);
        }

        OtpVerification entity = new OtpVerification();
        entity.setUser(user);
        entity.setTarget(normalizedTarget);
        entity.setChannel(channel);
        entity.setPurpose(purpose);
        entity.setOtpHash(passwordEncoder.encode(code));
        entity.setExpiresAt(now.plusMinutes(expirationMinutes));
        entity.setResendAvailableAt(now.plusSeconds(resendCooldownSeconds));
        entity.setMaxAttempts(maxAttempts);
        entity.setDeliveryStatus(deliveryStatus);
        entity.setDeliveryMessage(deliveryMessage);
        otpRepo.save(entity);

        return new OtpDeliveryInfo(
                channel,
                maskTarget(normalizedTarget, channel),
                deliveryStatus,
                deliveryMessage,
                expirationMinutes * 60,
                resendCooldownSeconds
        );
    }

    @Transactional
    public OtpVerification verifyOtp(String target, OtpChannel channel, OtpPurpose purpose, String rawOtp) {
        String normalizedTarget = target.trim();
        OtpVerification record = otpRepo
                .findTopByTargetIgnoreCaseAndChannelAndPurposeAndVerifiedFalseAndInvalidatedFalseOrderByCreatedAtDesc(
                        normalizedTarget, channel, purpose)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                        "No active OTP found for this " + channel.name().toLowerCase() + ". Please request a new OTP."));

        if (record.getExpiresAt().isBefore(LocalDateTime.now())) {
            record.setInvalidated(true);
            otpRepo.save(record);
            throw new ApiException(HttpStatus.BAD_REQUEST, "OTP has expired. Please request a new code.");
        }

        if (record.getAttempts() >= record.getMaxAttempts()) {
            record.setInvalidated(true);
            otpRepo.save(record);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Maximum verification attempts exceeded. Please request a new OTP.");
        }

        if (!passwordEncoder.matches(rawOtp, record.getOtpHash())) {
            record.setAttempts(record.getAttempts() + 1);
            int remaining = record.getMaxAttempts() - record.getAttempts();
            if (remaining <= 0) {
                record.setInvalidated(true);
            }
            otpRepo.save(record);
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    remaining > 0
                            ? "Invalid OTP. " + remaining + " attempt(s) remaining."
                            : "Invalid OTP. Maximum attempts reached; please request a new OTP.");
        }

        record.setVerified(true);
        record.setInvalidated(true);
        record.setVerifiedAt(LocalDateTime.now());
        return otpRepo.save(record);
    }

    public static String maskTarget(String target, OtpChannel channel) {
        if (target == null || target.isBlank()) return "";
        if (channel == OtpChannel.EMAIL && target.contains("@")) {
            String[] parts = target.split("@", 2);
            String local = parts[0];
            String visible = local.length() <= 2 ? local.substring(0, 1) : local.substring(0, 2);
            return visible + "***@" + parts[1];
        }
        if (target.length() <= 4) return "****";
        return "*".repeat(Math.max(0, target.length() - 4)) + target.substring(target.length() - 4);
    }
}

