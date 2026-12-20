package com.civiclens.ai.controller;

import com.civiclens.ai.dto.ApiResponse;
import com.civiclens.ai.dto.AuthDtos.*;
import com.civiclens.ai.security.JwtAuthenticationFilter;
import com.civiclens.ai.security.UserPrincipal;
import com.civiclens.ai.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<RegisterResponse>> register(@Valid @RequestBody RegisterRequest req) {
        RegisterResponse res = authService.register(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Account created. Please verify both your email and phone OTPs to activate.", res));
    }

    @PostMapping("/verify-otp")
    public ApiResponse<VerificationStatusResponse> verifyOtp(@Valid @RequestBody VerifyOtpRequest req) {
        VerificationStatusResponse res = authService.verifyRegistrationOtp(req);
        return ApiResponse.ok(res.message(), res);
    }

    @PostMapping("/resend-otp")
    public ApiResponse<OtpDeliveryInfo> resendOtp(@Valid @RequestBody ResendOtpRequest req) {
        OtpDeliveryInfo info = authService.resendOtp(req);
        String msg = "SENT".equals(info.deliveryStatus())
                ? "A new OTP has been sent to " + info.targetMasked()
                : info.deliveryMessage();
        return ApiResponse.ok(msg, info);
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return ApiResponse.ok("Signed in successfully", authService.loginWithPassword(req));
    }

    @PostMapping("/otp-login/request")
    public ApiResponse<OtpDeliveryInfo> requestOtpLogin(@Valid @RequestBody OtpLoginRequestDto req) {
        OtpDeliveryInfo info = authService.requestLoginOtp(req);
        String msg = "SENT".equals(info.deliveryStatus())
                ? "Login OTP sent to " + info.targetMasked()
                : info.deliveryMessage();
        return ApiResponse.ok(msg, info);
    }

    @PostMapping("/otp-login/verify")
    public ApiResponse<AuthResponse> verifyOtpLogin(@Valid @RequestBody OtpLoginVerifyDto req) {
        return ApiResponse.ok("Signed in via OTP", authService.verifyLoginOtp(req));
    }

    @PostMapping("/forgot-password")
    public ApiResponse<OtpDeliveryInfo> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        OtpDeliveryInfo info = authService.requestPasswordReset(req);
        String msg = "SENT".equals(info.deliveryStatus())
                ? "Password reset OTP sent to " + info.targetMasked()
                : info.deliveryMessage();
        return ApiResponse.ok(msg, info);
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        return ApiResponse.ok("Password updated successfully. Please sign in with your new password.", null);
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletRequest request) {
        authService.logout(JwtAuthenticationFilter.extractBearer(request));
        return ApiResponse.ok("Logged out successfully", null);
    }

    @GetMapping("/me")
    public ApiResponse<UserSummary> me(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ApiResponse.error("Not authenticated");
        }
        return ApiResponse.ok(authService.getCurrentUser(principal.getId()));
    }

    @PutMapping("/profile")
    public ApiResponse<UserSummary> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest req
    ) {
        return ApiResponse.ok("Profile updated", authService.updateProfile(principal.getId(), req));
    }

    @PostMapping("/change-password")
    public ApiResponse<Void> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest req
    ) {
        authService.changePassword(principal.getId(), req);
        return ApiResponse.ok("Password changed successfully", null);
    }
}

