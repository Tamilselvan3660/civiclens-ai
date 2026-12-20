package com.civiclens.ai.controller;

import com.civiclens.ai.dto.ApiResponse;
import com.civiclens.ai.dto.ComplaintDtos.*;
import com.civiclens.ai.entity.MediaType;
import com.civiclens.ai.security.UserPrincipal;
import com.civiclens.ai.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {
    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ComplaintDto>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateComplaintRequest req
    ) {
        ComplaintDto created = complaintService.createComplaint(principal.getId(), req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Complaint submitted successfully! Tracking ID: " + created.trackingId(), created));
    }

    @PostMapping("/{id}/media")
    public ApiResponse<List<MediaDto>> uploadMedia(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "ISSUE_PHOTO") MediaType mediaType,
            @RequestParam("files") List<MultipartFile> files
    ) {
        return ApiResponse.ok("Media uploaded successfully",
                complaintService.uploadMedia(id, principal.getId(), principal.getRole(), mediaType, files));
    }

    @GetMapping("/my")
    public ApiResponse<List<ComplaintDto>> myComplaints(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q
    ) {
        return ApiResponse.ok(complaintService.getCitizenComplaints(principal.getId(), status, q));
    }

    @GetMapping("/my/stats")
    public ApiResponse<CitizenStatsDto> myStats(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(complaintService.getCitizenStats(principal.getId()));
    }

    @GetMapping("/{id}")
    public ApiResponse<ComplaintDto> getById(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ApiResponse.ok(complaintService.getByIdAuthorized(id, principal.getId(), principal.getRole()));
    }

    @PostMapping("/{id}/rate")
    public ApiResponse<ComplaintDto> rate(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody RateComplaintRequest req
    ) {
        return ApiResponse.ok("Thank you for your feedback!", complaintService.rateComplaint(id, principal.getId(), req));
    }

    // Public tracking endpoints (used by Track Complaint / Token Search screen)
    @GetMapping("/track")
    public ApiResponse<List<ComplaintDto>> trackList(@RequestParam(required = false) String q) {
        return ApiResponse.ok(complaintService.getPublicRecent(q));
    }

    @GetMapping("/track/{trackingId}")
    public ApiResponse<ComplaintDto> trackByToken(@PathVariable String trackingId) {
        return ApiResponse.ok(complaintService.trackByTrackingId(trackingId));
    }

    @GetMapping("/similar/{trackingId}")
    public ApiResponse<List<ComplaintDto>> similar(@PathVariable String trackingId) {
        return ApiResponse.ok(complaintService.getSimilarComplaints(trackingId));
    }
}

