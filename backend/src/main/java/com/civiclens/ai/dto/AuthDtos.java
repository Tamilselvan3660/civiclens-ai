package com.civiclens.ai.dto;

import com.civiclens.ai.entity.OtpChannel;
import com.civiclens.ai.entity.OtpPurpose;
import com.civiclens.ai.entity.RoleName;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,

            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^\\+?[0-9]{10,15}$", message = "Enter a valid 10-15 digit phone number")
            String phone,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String password,

            @NotBlank(message = "Confirm password is required")
            String confirmPassword,

            @AssertTrue(message = "You must agree to the Terms and Conditions")
            boolean acceptTerms
    ) {}

    public record OtpDeliveryInfo(
            OtpChannel channel,
            String targetMasked,
            String deliveryStatus,
            String deliveryMessage,
            int expiresInSeconds,
            int resendCooldownSeconds
    ) {}

    public record RegisterResponse(
            Long userId,
            String email,
            String phone,
            boolean emailVerified,
            boolean phoneVerified,
            boolean active,
            OtpDeliveryInfo emailOtp,
            OtpDeliveryInfo phoneOtp
    ) {}

    public record VerifyOtpRequest(
            @NotBlank(message = "Target email or phone is required")
            String target,

            @NotNull(message = "OTP channel is required")
            OtpChannel channel,

            @NotNull(message = "OTP purpose is required")
            OtpPurpose purpose,

            @NotBlank(message = "6-digit OTP is required")
            @Pattern(regexp = "^[0-9]{6}$", message = "OTP must be exactly 6 digits")
            String otp
    ) {}

    public record ResendOtpRequest(
            @NotBlank(message = "Target email or phone is required")
            String target,

            @NotNull(message = "OTP channel is required")
            OtpChannel channel,

            @NotNull(message = "OTP purpose is required")
            OtpPurpose purpose
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email or phone number is required")
            String identifier,

            @NotBlank(message = "Password is required")
            String password,

            boolean rememberMe
    ) {}

    public record OtpLoginRequestDto(
            @NotBlank(message = "Registered email or phone number is required")
            String identifier,

            OtpChannel channel
    ) {}

    public record OtpLoginVerifyDto(
            @NotBlank(message = "Registered email or phone number is required")
            String identifier,

            @NotNull(message = "OTP channel is required")
            OtpChannel channel,

            @NotBlank(message = "6-digit OTP is required")
            @Pattern(regexp = "^[0-9]{6}$", message = "OTP must be exactly 6 digits")
            String otp,

            boolean rememberMe
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "Registered email or phone number is required")
            String identifier,

            OtpChannel channel
    ) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "Registered email or phone number is required")
            String identifier,

            @NotNull(message = "OTP channel is required")
            OtpChannel channel,

            @NotBlank(message = "6-digit OTP is required")
            @Pattern(regexp = "^[0-9]{6}$", message = "OTP must be exactly 6 digits")
            String otp,

            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String newPassword,

            @NotBlank(message = "Confirm password is required")
            String confirmPassword
    ) {}

    public record UserSummary(
            Long id,
            String fullName,
            String email,
            String phone,
            RoleName role,
            Long departmentId,
            String departmentName,
            String address,
            String avatarUrl,
            boolean emailVerified,
            boolean phoneVerified,
            boolean active,
            LocalDateTime lastLoginAt,
            LocalDateTime createdAt
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            UserSummary user
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @Size(max = 255)
            String address
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required")
            String currentPassword,

            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 100)
            String newPassword,

            @NotBlank(message = "Confirm password is required")
            String confirmPassword
    ) {}

    public record VerificationStatusResponse(
            boolean emailVerified,
            boolean phoneVerified,
            boolean accountActivated,
            String message
    ) {}
}

