package com.civiclens.ai.controller;

import com.civiclens.ai.dto.AdminDtos.*;
import com.civiclens.ai.dto.ApiResponse;
import com.civiclens.ai.dto.AuthDtos.UserSummary;
import com.civiclens.ai.dto.ComplaintDtos.*;
import com.civiclens.ai.security.UserPrincipal;
import com.civiclens.ai.service.AdminService;
import com.civiclens.ai.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private final AdminService adminService;
    private final ComplaintService complaintService;

    public AdminController(AdminService adminService, ComplaintService complaintService) {
        this.adminService = adminService;
        this.complaintService = complaintService;
    }

    @GetMapping("/stats")
    public ApiResponse<AdminStatsDto> stats() {
        return ApiResponse.ok(adminService.getStatistics());
    }

    @GetMapping("/complaints")
    public ApiResponse<List<ComplaintDto>> allComplaints(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q
    ) {
        return ApiResponse.ok(complaintService.getAllComplaintsFiltered(status, categoryId, fromDate, toDate, q));
    }

    @PostMapping("/complaints/{id}/assign")
    public ApiResponse<ComplaintDto> assignOfficer(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AssignOfficerRequest req
    ) {
        return ApiResponse.ok("Officer assigned successfully",
                complaintService.assignOfficer(id, principal.getId(), req));
    }

    @PatchMapping("/complaints/{id}/status")
    public ApiResponse<ComplaintDto> updateStatus(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateStatusRequest req
    ) {
        return ApiResponse.ok("Status updated successfully",
                complaintService.updateStatus(id, principal.getId(), principal.getRole(), req));
    }

    @GetMapping("/citizens")
    public ApiResponse<List<UserSummary>> citizens() {
        return ApiResponse.ok(adminService.getCitizens());
    }

    @GetMapping("/officers")
    public ApiResponse<List<UserSummary>> officers() {
        return ApiResponse.ok(adminService.getOfficers());
    }

    @PostMapping("/officers")
    public ResponseEntity<ApiResponse<UserSummary>> createOfficer(@Valid @RequestBody CreateOfficerRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Officer account created", adminService.createOfficer(req)));
    }

    @PatchMapping("/users/{id}/status")
    public ApiResponse<UserSummary> toggleUserStatus(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ToggleUserStatusRequest req
    ) {
        return ApiResponse.ok(
                req.active() ? "User account activated" : "User account deactivated",
                adminService.setUserActive(id, principal.getId(), req.active())
        );
    }
}

