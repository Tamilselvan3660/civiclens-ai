package com.civiclens.ai.service;

import com.civiclens.ai.dto.ComplaintDtos.*;
import com.civiclens.ai.entity.*;
import com.civiclens.ai.exception.ApiException;
import com.civiclens.ai.repository.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class ComplaintService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Set<String> VALID_PRIORITIES = Set.of("LOW", "MEDIUM", "HIGH", "URGENT");

    private final ComplaintRepository complaintRepo;
    private final ComplaintCategoryRepository categoryRepo;
    private final DepartmentRepository departmentRepo;
    private final ComplaintImageRepository imageRepo;
    private final ComplaintStatusHistoryRepository historyRepo;
    private final OfficerAssignmentRepository assignmentRepo;
    private final UserRepository userRepo;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;

    public ComplaintService(
            ComplaintRepository complaintRepo,
            ComplaintCategoryRepository categoryRepo,
            DepartmentRepository departmentRepo,
            ComplaintImageRepository imageRepo,
            ComplaintStatusHistoryRepository historyRepo,
            OfficerAssignmentRepository assignmentRepo,
            UserRepository userRepo,
            FileStorageService fileStorageService,
            NotificationService notificationService
    ) {
        this.complaintRepo = complaintRepo;
        this.categoryRepo = categoryRepo;
        this.departmentRepo = departmentRepo;
        this.imageRepo = imageRepo;
        this.historyRepo = historyRepo;
        this.assignmentRepo = assignmentRepo;
        this.userRepo = userRepo;
        this.fileStorageService = fileStorageService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ComplaintDto createComplaint(Long citizenId, CreateComplaintRequest req) {
        User citizen = userRepo.findById(citizenId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        ComplaintCategory category = categoryRepo.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Selected category does not exist"));

        Department dept = null;
        if (req.departmentId() != null) {
            dept = departmentRepo.findById(req.departmentId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Selected department does not exist"));
        }

        String priority = (req.priority() != null && VALID_PRIORITIES.contains(req.priority().toUpperCase()))
                ? req.priority().toUpperCase()
                : "MEDIUM";

        Complaint c = new Complaint();
        c.setTrackingId(generateTrackingId(category.getPrefix()));
        c.setTitle(req.title().trim());
        c.setDescription(req.description().trim());
        c.setCategory(category);
        c.setDepartment(dept);
        c.setCitizen(citizen);
        c.setStatus(ComplaintStatus.OPEN);
        c.setPriority(priority);
        c.setDistrict(req.district() != null ? req.district().trim() : null);
        c.setAddress(req.address().trim());
        c.setLatitude(req.latitude());
        c.setLongitude(req.longitude());
        c.setSubmittedAt(LocalDateTime.now());
        c = complaintRepo.save(c);

        addHistory(c, citizen, null, ComplaintStatus.OPEN, "Complaint submitted and opened for triage.");

        notificationService.notify(
                citizen,
                c,
                "Complaint Submitted: " + c.getTrackingId(),
                "Your complaint \"" + c.getTitle() + "\" has been logged with tracking ID " + c.getTrackingId() + ".",
                NotificationType.COMPLAINT_SUBMITTED
        );

        // Notify active admins
        for (User admin : userRepo.findByRole_NameOrderByCreatedAtDesc(RoleName.ADMIN)) {
            if (admin.isActive()) {
                notificationService.notify(
                        admin,
                        c,
                        "New Civic Issue: " + c.getTrackingId(),
                        citizen.getFullName() + " reported \"" + c.getTitle() + "\" (" + category.getName() + ").",
                        NotificationType.COMPLAINT_SUBMITTED
                );
            }
        }

        return toDto(c);
    }

    @Transactional
    public List<MediaDto> uploadMedia(Long complaintId, Long userId, RoleName role, MediaType mediaType, List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please attach at least one file");
        }
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Complaint not found"));
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));

        boolean isOwner = c.getCitizen().getId().equals(userId);
        boolean isAssignedOfficer = c.getAssignedOfficer() != null && c.getAssignedOfficer().getId().equals(userId);
        boolean isAdmin = role == RoleName.ADMIN;

        if (mediaType == MediaType.WORK_STARTED_PROOF || mediaType == MediaType.WORK_END_PROOF) {
            if (!isAssignedOfficer && !isAdmin) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Only the assigned officer or an admin can upload work proof photos");
            }
        } else {
            if (!isOwner && !isAssignedOfficer && !isAdmin) {
                throw new ApiException(HttpStatus.FORBIDDEN, "You are not authorized to upload media to this complaint");
            }
        }

        List<MediaDto> uploaded = new ArrayList<>();
        for (MultipartFile file : files) {
            FileStorageService.StoredFile sf = fileStorageService.store(file, mediaType);
            ComplaintImage img = new ComplaintImage();
            img.setComplaint(c);
            img.setUploadedBy(user);
            img.setMediaType(mediaType);
            img.setOriginalFilename(sf.originalFilename());
            img.setStoredFilename(sf.storedFilename());
            img.setContentType(sf.contentType());
            img.setFileSize(sf.size());
            img.setFileUrl(sf.url());
            img = imageRepo.save(img);
            uploaded.add(toMediaDto(img));
        }
        return uploaded;
    }

    @Transactional(readOnly = true)
    public List<ComplaintDto> getCitizenComplaints(Long citizenId, String statusFilter, String query) {
        return filterComplaints(citizenId, null, statusFilter, null, null, null, query);
    }

    @Transactional(readOnly = true)
    public List<ComplaintDto> getOfficerComplaints(Long officerId, RoleName role, String statusFilter, String query) {
        Long filterOfficer = role == RoleName.ADMIN ? null : officerId;
        return filterComplaints(null, filterOfficer, statusFilter, null, null, null, query);
    }

    @Transactional(readOnly = true)
    public List<ComplaintDto> getAllComplaintsFiltered(String statusFilter, Long categoryId, LocalDate fromDate, LocalDate toDate, String query) {
        return filterComplaints(null, null, statusFilter, categoryId, fromDate, toDate, query);
    }

    private List<ComplaintDto> filterComplaints(
            Long citizenId,
            Long officerId,
            String statusFilter,
            Long categoryId,
            LocalDate fromDate,
            LocalDate toDate,
            String query
    ) {
        Specification<Complaint> spec = (root, q, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (citizenId != null) {
                predicates.add(cb.equal(root.get("citizen").get("id"), citizenId));
            }
            if (officerId != null) {
                predicates.add(cb.equal(root.get("assignedOfficer").get("id"), officerId));
            }
            if (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter)) {
                String sf = statusFilter.trim().toUpperCase();
                if ("PENDING".equals(sf)) {
                    predicates.add(root.get("status").in(ComplaintStatus.SUBMITTED, ComplaintStatus.OPEN, ComplaintStatus.ASSIGNED));
                } else if ("STARTED".equals(sf)) {
                    predicates.add(cb.equal(root.get("status"), ComplaintStatus.IN_PROGRESS));
                } else {
                    try {
                        predicates.add(cb.equal(root.get("status"), ComplaintStatus.valueOf(sf)));
                    } catch (IllegalArgumentException ignored) {}
                }
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("submittedAt"), fromDate.atStartOfDay()));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("submittedAt"), toDate.atTime(23, 59, 59)));
            }
            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("trackingId")), pattern),
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("address")), pattern),
                        cb.like(cb.lower(root.get("category").get("name")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return complaintRepo.findAll(spec, Sort.by(Sort.Direction.DESC, "submittedAt")).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ComplaintDto getByIdAuthorized(Long id, Long userId, RoleName role) {
        Complaint c = complaintRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Complaint not found"));
        if (role == RoleName.CITIZEN && !c.getCitizen().getId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only view your own complaints");
        }
        if (role == RoleName.OFFICER && (c.getAssignedOfficer() == null || !c.getAssignedOfficer().getId().equals(userId))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only manage complaints assigned to you");
        }
        return toDto(c);
    }

    @Transactional(readOnly = true)
    public ComplaintDto trackByTrackingId(String trackingId) {
        Complaint c = complaintRepo.findByTrackingIdIgnoreCase(trackingId.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No complaint found with token ID: " + trackingId));
        return toDto(c);
    }

    @Transactional(readOnly = true)
    public List<ComplaintDto> getPublicRecent(String query) {
        return filterComplaints(null, null, "ALL", null, null, null, query);
    }

    @Transactional(readOnly = true)
    public List<ComplaintDto> getSimilarComplaints(String trackingId) {
        Complaint c = complaintRepo.findByTrackingIdIgnoreCase(trackingId.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Complaint not found"));
        return complaintRepo.findByCategory_IdAndIdNotOrderByCreatedAtDesc(c.getCategory().getId(), c.getId()).stream()
                .limit(10)
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ComplaintDto rateComplaint(Long complaintId, Long citizenId, RateComplaintRequest req) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Complaint not found"));
        if (!c.getCitizen().getId().equals(citizenId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the reporting citizen can rate this complaint");
        }
        c.setCitizenRating(req.rating());
        c.setCitizenFeedback(req.feedback() != null ? req.feedback().trim() : null);
        return toDto(complaintRepo.save(c));
    }

    @Transactional
    public ComplaintDto assignOfficer(Long complaintId, Long adminId, AssignOfficerRequest req) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Complaint not found"));
        User admin = userRepo.findById(adminId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Admin user not found"));
        User officer = userRepo.findById(req.officerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Officer not found"));

        if (officer.getRole().getName() != RoleName.OFFICER) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selected user is not an Officer");
        }
        if (!officer.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selected officer account is deactivated");
        }

        // Deactivate previous active assignment if reassigning
        assignmentRepo.findByComplaint_IdAndActiveTrue(complaintId).ifPresent(prev -> {
            prev.setActive(false);
            prev.setUnassignedAt(LocalDateTime.now());
            assignmentRepo.save(prev);
        });

        OfficerAssignment assignment = new OfficerAssignment();
        assignment.setComplaint(c);
        assignment.setOfficer(officer);
        assignment.setAssignedBy(admin);
        assignment.setNotes(req.notes());
        assignment.setActive(true);
        assignmentRepo.save(assignment);

        ComplaintStatus previousStatus = c.getStatus();
        c.setAssignedOfficer(officer);
        if (officer.getDepartment() != null && c.getDepartment() == null) {
            c.setDepartment(officer.getDepartment());
        }
        if (previousStatus == ComplaintStatus.SUBMITTED || previousStatus == ComplaintStatus.OPEN) {
            c.setStatus(ComplaintStatus.ASSIGNED);
        }
        c = complaintRepo.save(c);

        String remarks = "Assigned to Officer " + officer.getFullName()
                + (req.notes() != null && !req.notes().isBlank() ? " — " + req.notes().trim() : "");
        addHistory(c, admin, previousStatus, c.getStatus(), remarks);

        notificationService.notify(
                officer,
                c,
                "Complaint Assigned: " + c.getTrackingId(),
                "You have been assigned \"" + c.getTitle() + "\" at " + c.getAddress() + ".",
                NotificationType.COMPLAINT_ASSIGNED
        );
        notificationService.notify(
                c.getCitizen(),
                c,
                "Officer Assigned: " + c.getTrackingId(),
                "Your complaint has been assigned to Officer " + officer.getFullName() + ".",
                NotificationType.COMPLAINT_ASSIGNED
        );

        return toDto(c);
    }

    @Transactional
    public ComplaintDto updateStatus(Long complaintId, Long actorId, RoleName actorRole, UpdateStatusRequest req) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Complaint not found"));
        User actor = userRepo.findById(actorId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));

        if (actorRole == RoleName.OFFICER) {
            if (c.getAssignedOfficer() == null || !c.getAssignedOfficer().getId().equals(actorId)) {
                throw new ApiException(HttpStatus.FORBIDDEN, "You can only update complaints assigned to you");
            }
        } else if (actorRole != RoleName.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only officers and admins can update complaint status");
        }

        ComplaintStatus prev = c.getStatus();
        ComplaintStatus next = req.status();
        c.setStatus(next);

        if (next == ComplaintStatus.IN_PROGRESS && c.getStartedAt() == null) {
            c.setStartedAt(LocalDateTime.now());
        }
        if (next == ComplaintStatus.RESOLVED) {
            c.setResolvedAt(LocalDateTime.now());
            if (req.remarks() != null && !req.remarks().isBlank()) {
                c.setResolutionRemarks(req.remarks().trim());
            }
        }
        c = complaintRepo.save(c);

        addHistory(c, actor, prev, next, req.remarks() != null ? req.remarks().trim() : "Status updated to " + next.name());

        NotificationType nType = next == ComplaintStatus.RESOLVED
                ? NotificationType.COMPLAINT_RESOLVED
                : NotificationType.STATUS_CHANGED;
        notificationService.notify(
                c.getCitizen(),
                c,
                "Status Updated (" + next.name().replace('_', ' ') + "): " + c.getTrackingId(),
                "Your complaint \"" + c.getTitle() + "\" moved to " + next.name().replace('_', ' ')
                        + (req.remarks() != null && !req.remarks().isBlank() ? ". Remarks: " + req.remarks().trim() : "."),
                nType
        );

        return toDto(c);
    }

    @Transactional(readOnly = true)
    public CitizenStatsDto getCitizenStats(Long citizenId) {
        long total = complaintRepo.countByCitizen_Id(citizenId);
        long pending = complaintRepo.countByCitizen_IdAndStatusIn(citizenId,
                List.of(ComplaintStatus.SUBMITTED, ComplaintStatus.OPEN, ComplaintStatus.ASSIGNED));
        long inProgress = complaintRepo.countByCitizen_IdAndStatusIn(citizenId, List.of(ComplaintStatus.IN_PROGRESS));
        long resolved = complaintRepo.countByCitizen_IdAndStatusIn(citizenId, List.of(ComplaintStatus.RESOLVED));
        long rejected = complaintRepo.countByCitizen_IdAndStatusIn(citizenId, List.of(ComplaintStatus.REJECTED));
        return new CitizenStatsDto(total, pending, inProgress, resolved, rejected);
    }

    private void addHistory(Complaint c, User actor, ComplaintStatus prev, ComplaintStatus next, String remarks) {
        ComplaintStatusHistory h = new ComplaintStatusHistory();
        h.setComplaint(c);
        h.setChangedBy(actor);
        h.setPreviousStatus(prev);
        h.setNewStatus(next);
        h.setRemarks(remarks);
        historyRepo.save(h);
    }

    private String generateTrackingId(String categoryPrefix) {
        String prefix = (categoryPrefix == null || categoryPrefix.isBlank() ? "CL" : categoryPrefix.toUpperCase())
                + "-" + Year.now().getValue() + "-";
        for (int i = 0; i < 10; i++) {
            int num = 100000 + RANDOM.nextInt(900000);
            String candidate = prefix + num;
            if (complaintRepo.findByTrackingIdIgnoreCase(candidate).isEmpty()) {
                return candidate;
            }
        }
        return prefix + (System.currentTimeMillis() % 1_000_000L);
    }

    public ComplaintDto toDto(Complaint c) {
        List<MediaDto> mediaList = imageRepo.findByComplaint_IdOrderByCreatedAtAsc(c.getId()).stream()
                .map(this::toMediaDto)
                .toList();
        List<StatusHistoryDto> historyList = historyRepo.findByComplaint_IdOrderByCreatedAtAsc(c.getId()).stream()
                .map(h -> new StatusHistoryDto(
                        h.getId(),
                        h.getPreviousStatus(),
                        h.getNewStatus(),
                        h.getRemarks(),
                        h.getChangedBy().getFullName(),
                        h.getChangedBy().getRole().getName().name(),
                        h.getCreatedAt()
                ))
                .toList();

        return new ComplaintDto(
                c.getId(),
                c.getTrackingId(),
                c.getTitle(),
                c.getDescription(),
                toCategoryDto(c.getCategory()),
                c.getDepartment() != null ? toDepartmentDto(c.getDepartment()) : null,
                toBriefUser(c.getCitizen()),
                c.getAssignedOfficer() != null ? toBriefUser(c.getAssignedOfficer()) : null,
                c.getStatus(),
                c.getPriority(),
                c.getDistrict(),
                c.getAddress(),
                c.getLatitude(),
                c.getLongitude(),
                c.getResolutionRemarks(),
                c.getCitizenRating(),
                c.getCitizenFeedback(),
                c.getSubmittedAt(),
                c.getStartedAt(),
                c.getResolvedAt(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                mediaList,
                historyList
        );
    }

    private MediaDto toMediaDto(ComplaintImage img) {
        return new MediaDto(
                img.getId(),
                img.getMediaType(),
                img.getOriginalFilename(),
                img.getContentType(),
                img.getFileSize(),
                img.getFileUrl(),
                img.getUploadedBy().getFullName(),
                img.getCreatedAt()
        );
    }

    private BriefUserDto toBriefUser(User u) {
        return new BriefUserDto(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getPhone(),
                u.getDepartment() != null ? u.getDepartment().getName() : null
        );
    }

    public static CategoryDto toCategoryDto(ComplaintCategory cat) {
        return new CategoryDto(cat.getId(), cat.getCode(), cat.getPrefix(), cat.getName(), cat.getNameHi(), cat.getDescription(), cat.getIconName());
    }

    public static DepartmentDto toDepartmentDto(Department d) {
        return new DepartmentDto(d.getId(), d.getCode(), d.getName(), d.getNameHi(), d.getDescription());
    }
}

