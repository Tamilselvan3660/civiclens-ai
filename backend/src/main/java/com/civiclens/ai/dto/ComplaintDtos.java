package com.civiclens.ai.dto;

import com.civiclens.ai.entity.ComplaintStatus;
import com.civiclens.ai.entity.MediaType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class ComplaintDtos {

    public record CategoryDto(
            Long id,
            String code,
            String prefix,
            String name,
            String nameHi,
            String description,
            String iconName
    ) {}

    public record DepartmentDto(
            Long id,
            String code,
            String name,
            String nameHi,
            String description
    ) {}

    public record CreateComplaintRequest(
            @NotBlank(message = "Complaint title is required")
            @Size(min = 3, max = 180, message = "Title must be between 3 and 180 characters")
            String title,

            @NotBlank(message = "Description is required")
            @Size(min = 5, max = 3000, message = "Description must be between 5 and 3000 characters")
            String description,

            @NotNull(message = "Issue category is required")
            Long categoryId,

            Long departmentId,

            @Size(max = 120)
            String district,

            @NotBlank(message = "Location address is required")
            @Size(max = 400)
            String address,

            BigDecimal latitude,
            BigDecimal longitude,
            String priority
    ) {}

    public record UpdateStatusRequest(
            @NotNull(message = "Status is required")
            ComplaintStatus status,

            @Size(max = 2000)
            String remarks
    ) {}

    public record RateComplaintRequest(
            @NotNull(message = "Rating is required")
            @Min(1) @Max(5)
            Integer rating,

            @Size(max = 500)
            String feedback
    ) {}

    public record AssignOfficerRequest(
            @NotNull(message = "Officer ID is required")
            Long officerId,

            @Size(max = 500)
            String notes
    ) {}

    public record MediaDto(
            Long id,
            MediaType mediaType,
            String originalFilename,
            String contentType,
            long fileSize,
            String fileUrl,
            String uploadedByName,
            LocalDateTime createdAt
    ) {}

    public record StatusHistoryDto(
            Long id,
            ComplaintStatus previousStatus,
            ComplaintStatus newStatus,
            String remarks,
            String changedByName,
            String changedByRole,
            LocalDateTime createdAt
    ) {}

    public record BriefUserDto(
            Long id,
            String fullName,
            String email,
            String phone,
            String departmentName
    ) {}

    public record ComplaintDto(
            Long id,
            String trackingId,
            String title,
            String description,
            CategoryDto category,
            DepartmentDto department,
            BriefUserDto citizen,
            BriefUserDto assignedOfficer,
            ComplaintStatus status,
            String priority,
            String district,
            String address,
            BigDecimal latitude,
            BigDecimal longitude,
            String resolutionRemarks,
            Integer citizenRating,
            String citizenFeedback,
            LocalDateTime submittedAt,
            LocalDateTime startedAt,
            LocalDateTime resolvedAt,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            List<MediaDto> media,
            List<StatusHistoryDto> statusHistory
    ) {}

    public record CitizenStatsDto(
            long totalComplaints,
            long pendingComplaints,
            long inProgressComplaints,
            long resolvedComplaints,
            long rejectedComplaints
    ) {}

    public record CategoryCountDto(String categoryName, long count) {}
    public record StatusCountDto(String status, long count) {}

    public record AdminStatsDto(
            long totalComplaints,
            long submittedComplaints,
            long openComplaints,
            long assignedComplaints,
            long inProgressComplaints,
            long resolvedComplaints,
            long rejectedComplaints,
            long totalCitizens,
            long totalOfficers,
            long activeOfficers,
            List<CategoryCountDto> byCategory,
            List<StatusCountDto> byStatus
    ) {}
}

