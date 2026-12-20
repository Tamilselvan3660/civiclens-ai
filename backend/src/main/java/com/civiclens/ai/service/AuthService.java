package com.civiclens.ai.service;

import com.civiclens.ai.dto.AuthDtos.*;
import com.civiclens.ai.entity.*;
import com.civiclens.ai.exception.ApiException;
import com.civiclens.ai.repository.RevokedTokenRepository;
import com.civiclens.ai.repository.RoleRepository;
import com.civiclens.ai.repository.UserRepository;
import com.civiclens.ai.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.regex.Pattern;

@Service
public class AuthService {
    private static final Pattern STRONG_PWD = Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,100}$");

    private final UserRepository userRepo;
    private final RoleRepository roleRepo;
    private final RevokedTokenRepository revokedTokenRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OtpService otpService;

    public AuthService(
            UserRepository userRepo,
            RoleRepository roleRepo,
            RevokedTokenRepository revokedTokenRepo,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            OtpService otpService
    ) {
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.revokedTokenRepo = revokedTokenRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.otpService = otpService;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest req) {
        if (!req.password().equals(req.confirmPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Passwords do not match");
        }
        validatePasswordStrength(req.password());

        String email = req.email().trim().toLowerCase();
        String phone = normalizePhone(req.phone());

        if (userRepo.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        if (userRepo.existsByPhone(phone)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this phone number already exists");
        }

        Role citizenRole = roleRepo.findByName(RoleName.CITIZEN)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "CITIZEN role is not initialized"));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(citizenRole);
        user.setEmailVerified(false);
        user.setPhoneVerified(false);
        user.setActive(false); // Activated only after BOTH email and phone OTPs are verified
        user = userRepo.save(user);

        OtpDeliveryInfo emailOtp = otpService.issueOtp(user, email, OtpChannel.EMAIL, OtpPurpose.REGISTRATION, false);
        OtpDeliveryInfo phoneOtp = otpService.issueOtp(user, phone, OtpChannel.PHONE, OtpPurpose.REGISTRATION, false);

        return new RegisterResponse(
                user.getId(),
                user.getEmail(),
                user.getPhone(),
                user.isEmailVerified(),
                user.isPhoneVerified(),
                user.isActive(),
                emailOtp,
                phoneOtp
        );
    }

    @Transactional
    public VerificationStatusResponse verifyRegistrationOtp(VerifyOtpRequest req) {
        if (req.purpose() != OtpPurpose.REGISTRATION) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Use the dedicated endpoint for this OTP purpose");
        }
        String target = req.channel() == OtpChannel.EMAIL
                ? req.target().trim().toLowerCase()
                : normalizePhone(req.target());

        OtpVerification otp = otpService.verifyOtp(target, req.channel(), OtpPurpose.REGISTRATION, req.otp());
        User user = otp.getUser();
        if (user == null) {
            user = userRepo.findByEmailOrPhone(target)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        }

        if (req.channel() == OtpChannel.EMAIL) {
            user.setEmailVerified(true);
        } else {
            user.setPhoneVerified(true);
        }

        boolean activatedNow = false;
        if (user.isEmailVerified() && user.isPhoneVerified()) {
            user.setActive(true);
            activatedNow = true;
        }
        userRepo.save(user);

        String msg = activatedNow
                ? "Both email and phone are verified. Your account is now active — you can sign in."
                : req.channel().name() + " verified successfully. Please verify your "
                + (req.channel() == OtpChannel.EMAIL ? "phone number" : "email address") + " to activate your account.";

        return new VerificationStatusResponse(user.isEmailVerified(), user.isPhoneVerified(), user.isActive(), msg);
    }

    @Transactional
    public OtpDeliveryInfo resendOtp(ResendOtpRequest req) {
        String target = req.channel() == OtpChannel.EMAIL
                ? req.target().trim().toLowerCase()
                : normalizePhone(req.target());

        User user = userRepo.findByEmailOrPhone(target)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No registered account found for this contact"));

        if (req.purpose() == OtpPurpose.REGISTRATION) {
            if (req.channel() == OtpChannel.EMAIL && user.isEmailVerified()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Email is already verified");
            }
            if (req.channel() == OtpChannel.PHONE && user.isPhoneVerified()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Phone number is already verified");
            }
        }

        return otpService.issueOtp(user, target, req.channel(), req.purpose(), true);
    }

    @Transactional
    public AuthResponse loginWithPassword(LoginRequest req) {
        String identifier = normalizeIdentifier(req.identifier());
        User user = userRepo.findByEmailOrPhone(identifier)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email/phone or password"));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email/phone or password");
        }

        ensureAccountUsable(user);
        user.setLastLoginAt(LocalDateTime.now());
        userRepo.save(user);

        String token = jwtService.generateToken(user, req.rememberMe());
        return new AuthResponse(token, "Bearer", toSummary(user));
    }

    @Transactional
    public OtpDeliveryInfo requestLoginOtp(OtpLoginRequestDto req) {
        String identifier = normalizeIdentifier(req.identifier());
        User user = userRepo.findByEmailOrPhone(identifier)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No account found with that email or phone number"));

        ensureAccountUsable(user);

        OtpChannel channel = req.channel() != null ? req.channel() : (identifier.contains("@") ? OtpChannel.EMAIL : OtpChannel.PHONE);
        if (channel == OtpChannel.EMAIL && !user.isEmailVerified()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email is not verified yet. Please complete verification first.");
        }
        if (channel == OtpChannel.PHONE && !user.isPhoneVerified()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Phone number is not verified yet. Please complete verification first.");
        }
        String target = channel == OtpChannel.EMAIL ? user.getEmail() : user.getPhone();
        return otpService.issueOtp(user, target, channel, OtpPurpose.LOGIN, true);
    }

    @Transactional
    public AuthResponse verifyLoginOtp(OtpLoginVerifyDto req) {
        String identifier = normalizeIdentifier(req.identifier());
        User user = userRepo.findByEmailOrPhone(identifier)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No account found with that email or phone number"));

        ensureAccountUsable(user);

        String target = req.channel() == OtpChannel.EMAIL ? user.getEmail() : user.getPhone();
        otpService.verifyOtp(target, req.channel(), OtpPurpose.LOGIN, req.otp());

        user.setLastLoginAt(LocalDateTime.now());
        userRepo.save(user);

        String token = jwtService.generateToken(user, req.rememberMe());
        return new AuthResponse(token, "Bearer", toSummary(user));
    }

    @Transactional
    public OtpDeliveryInfo requestPasswordReset(ForgotPasswordRequest req) {
        String identifier = normalizeIdentifier(req.identifier());
        User user = userRepo.findByEmailOrPhone(identifier)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No account found with that email or phone number"));

        OtpChannel channel = req.channel() != null ? req.channel() : (identifier.contains("@") ? OtpChannel.EMAIL : OtpChannel.PHONE);
        String target = channel == OtpChannel.EMAIL ? user.getEmail() : user.getPhone();
        return otpService.issueOtp(user, target, channel, OtpPurpose.PASSWORD_RESET, true);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New passwords do not match");
        }
        validatePasswordStrength(req.newPassword());

        String identifier = normalizeIdentifier(req.identifier());
        User user = userRepo.findByEmailOrPhone(identifier)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found"));

        String target = req.channel() == OtpChannel.EMAIL ? user.getEmail() : user.getPhone();
        otpService.verifyOtp(target, req.channel(), OtpPurpose.PASSWORD_RESET, req.otp());

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepo.save(user);
    }

    @Transactional
    public void logout(String bearerToken) {
        if (bearerToken != null && jwtService.isValid(bearerToken)) {
            String jti = jwtService.getJti(bearerToken);
            if (jti != null && !revokedTokenRepo.existsByJti(jti)) {
                revokedTokenRepo.save(new RevokedToken(jti, jwtService.getExpiration(bearerToken)));
            }
            revokedTokenRepo.deleteByExpiresAtBefore(LocalDateTime.now());
        }
    }

    public UserSummary getCurrentUser(Long userId) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        return toSummary(user);
    }

    @Transactional
    public UserSummary updateProfile(Long userId, UpdateProfileRequest req) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        user.setFullName(req.fullName().trim());
        user.setAddress(req.address() != null ? req.address().trim() : null);
        return toSummary(userRepo.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New passwords do not match");
        }
        validatePasswordStrength(req.newPassword());

        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepo.save(user);
    }

    private void ensureAccountUsable(User user) {
        if (!user.isEmailVerified() || !user.isPhoneVerified()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Account verification incomplete. Please verify both your email and phone OTPs before signing in.");
        }
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your account is deactivated. Please contact an administrator.");
        }
    }

    public static void validatePasswordStrength(String password) {
        if (password == null || !STRONG_PWD.matcher(password).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Password must be at least 8 characters and include uppercase, lowercase, a digit, and a special character.");
        }
    }

    public static String normalizePhone(String phone) {
        if (phone == null) return "";
        return phone.replaceAll("[\\s()-]", "").trim();
    }

    public static String normalizeIdentifier(String identifier) {
        String s = identifier.trim();
        return s.contains("@") ? s.toLowerCase() : normalizePhone(s);
    }

    public static UserSummary toSummary(User u) {
        return new UserSummary(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getPhone(),
                u.getRole().getName(),
                u.getDepartment() != null ? u.getDepartment().getId() : null,
                u.getDepartment() != null ? u.getDepartment().getName() : null,
                u.getAddress(),
                u.getAvatarUrl(),
                u.isEmailVerified(),
                u.isPhoneVerified(),
                u.isActive(),
                u.getLastLoginAt(),
                u.getCreatedAt()
        );
    }
}

