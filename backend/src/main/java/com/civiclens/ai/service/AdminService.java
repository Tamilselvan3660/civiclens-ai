package com.civiclens.ai.service;

import com.civiclens.ai.dto.AdminDtos.CreateOfficerRequest;
import com.civiclens.ai.dto.AuthDtos.UserSummary;
import com.civiclens.ai.dto.ComplaintDtos.*;
import com.civiclens.ai.entity.*;
import com.civiclens.ai.exception.ApiException;
import com.civiclens.ai.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AdminService {
    private final ComplaintRepository complaintRepo;
    private final UserRepository userRepo;
    private final RoleRepository roleRepo;
    private final DepartmentRepository departmentRepo;
    private final PasswordEncoder passwordEncoder;

    public AdminService(
            ComplaintRepository complaintRepo,
            UserRepository userRepo,
            RoleRepository roleRepo,
            DepartmentRepository departmentRepo,
            PasswordEncoder passwordEncoder
    ) {
        this.complaintRepo = complaintRepo;
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.departmentRepo = departmentRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public AdminStatsDto getStatistics() {
        long total = complaintRepo.count();
        long submitted = complaintRepo.countByStatus(ComplaintStatus.SUBMITTED);
        long open = complaintRepo.countByStatus(ComplaintStatus.OPEN);
        long assigned = complaintRepo.countByStatus(ComplaintStatus.ASSIGNED);
        long inProgress = complaintRepo.countByStatus(ComplaintStatus.IN_PROGRESS);
        long resolved = complaintRepo.countByStatus(ComplaintStatus.RESOLVED);
        long rejected = complaintRepo.countByStatus(ComplaintStatus.REJECTED);

        long citizens = userRepo.countByRole_Name(RoleName.CITIZEN);
        long officers = userRepo.countByRole_Name(RoleName.OFFICER);
        long activeOfficers = userRepo.countByRole_NameAndActiveTrue(RoleName.OFFICER);

        List<CategoryCountDto> byCategory = complaintRepo.countGroupedByCategory().stream()
                .map(row -> new CategoryCountDto(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();

        List<StatusCountDto> byStatus = complaintRepo.countGroupedByStatus().stream()
                .map(row -> new StatusCountDto(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();

        return new AdminStatsDto(
                total, submitted, open, assigned, inProgress, resolved, rejected,
                citizens, officers, activeOfficers, byCategory, byStatus
        );
    }

    public List<UserSummary> getCitizens() {
        return userRepo.findByRole_NameOrderByCreatedAtDesc(RoleName.CITIZEN).stream()
                .map(AuthService::toSummary)
                .toList();
    }

    public List<UserSummary> getOfficers() {
        return userRepo.findByRole_NameOrderByCreatedAtDesc(RoleName.OFFICER).stream()
                .map(AuthService::toSummary)
                .toList();
    }

    @Transactional
    public UserSummary createOfficer(CreateOfficerRequest req) {
        AuthService.validatePasswordStrength(req.password());
        String email = req.email().trim().toLowerCase();
        String phone = AuthService.normalizePhone(req.phone());

        if (userRepo.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        if (userRepo.existsByPhone(phone)) {
            throw new ApiException(HttpStatus.CONFLICT, "Phone number already registered");
        }

        Role officerRole = roleRepo.findByName(RoleName.OFFICER)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "OFFICER role missing"));
        Department dept = null;
        if (req.departmentId() != null) {
            dept = departmentRepo.findById(req.departmentId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Department not found"));
        }

        User officer = new User();
        officer.setFullName(req.fullName().trim());
        officer.setEmail(email);
        officer.setPhone(phone);
        officer.setPasswordHash(passwordEncoder.encode(req.password()));
        officer.setRole(officerRole);
        officer.setDepartment(dept);
        officer.setAddress(req.address());
        officer.setEmailVerified(true);
        officer.setPhoneVerified(true);
        officer.setActive(true);
        return AuthService.toSummary(userRepo.save(officer));
    }

    @Transactional
    public UserSummary setUserActive(Long userId, Long adminId, boolean active) {
        if (userId.equals(adminId) && !active) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot deactivate your own admin account");
        }
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        user.setActive(active);
        return AuthService.toSummary(userRepo.save(user));
    }
}

