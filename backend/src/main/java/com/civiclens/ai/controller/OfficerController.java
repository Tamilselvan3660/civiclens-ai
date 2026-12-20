package com.civiclens.ai.controller;

import com.civiclens.ai.dto.ApiResponse;
import com.civiclens.ai.dto.ComplaintDtos.*;
import com.civiclens.ai.entity.MediaType;
import com.civiclens.ai.security.UserPrincipal;
import com.civiclens.ai.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/officer")
@PreAuthorize("hasAnyRole('OFFICER', 'ADMIN')")
public class OfficerController {
    private final ComplaintService complaintService;

    public OfficerController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @GetMapping("/complaints")
    public ApiResponse<List<ComplaintDto>> assignedComplaints(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q
    ) {
        return ApiResponse.ok(complaintService.getOfficerComplaints(principal.getId(), principal.getRole(), status, q));
    }

    @PatchMapping("/complaints/{id}/status")
    public ApiResponse<ComplaintDto> updateStatus(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateStatusRequest req
    ) {
        return ApiResponse.ok("Complaint status updated",
                complaintService.updateStatus(id, principal.getId(), principal.getRole(), req));
    }

    @PostMapping("/complaints/{id}/proof")
    public ApiResponse<List<MediaDto>> uploadProof(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam MediaType mediaType,
            @RequestParam("files") List<MultipartFile> files
    ) {
        return ApiResponse.ok("Proof uploaded successfully",
                complaintService.uploadMedia(id, principal.getId(), principal.getRole(), mediaType, files));
    }
}

