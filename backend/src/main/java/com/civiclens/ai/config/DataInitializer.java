package com.civiclens.ai.config;

import com.civiclens.ai.entity.*;
import com.civiclens.ai.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final RoleRepository roleRepo;
    private final ComplaintCategoryRepository categoryRepo;
    private final DepartmentRepository departmentRepo;
    private final UserRepository userRepo;
    private final ComplaintRepository complaintRepo;
    private final ComplaintStatusHistoryRepository historyRepo;
    private final OfficerAssignmentRepository assignmentRepo;
    private final NotificationRepository notificationRepo;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;
    @Value("${app.seed.admin-email:admin@civiclens.ai}")
    private String adminEmail;
    @Value("${app.seed.admin-phone:+919000000001}")
    private String adminPhone;
    @Value("${app.seed.admin-password:Admin@12345}")
    private String adminPassword;
    @Value("${app.seed.officer-email:officer@civiclens.ai}")
    private String officerEmail;
    @Value("${app.seed.officer-phone:+919000000002}")
    private String officerPhone;
    @Value("${app.seed.officer-password:Officer@12345}")
    private String officerPassword;
    @Value("${app.seed.citizen-email:citizen@civiclens.ai}")
    private String citizenEmail;
    @Value("${app.seed.citizen-phone:+919000000003}")
    private String citizenPhone;
    @Value("${app.seed.citizen-password:Citizen@12345}")
    private String citizenPassword;

    public DataInitializer(
            RoleRepository roleRepo,
            ComplaintCategoryRepository categoryRepo,
            DepartmentRepository departmentRepo,
            UserRepository userRepo,
            ComplaintRepository complaintRepo,
            ComplaintStatusHistoryRepository historyRepo,
            OfficerAssignmentRepository assignmentRepo,
            NotificationRepository notificationRepo,
            PasswordEncoder passwordEncoder
    ) {
        this.roleRepo = roleRepo;
        this.categoryRepo = categoryRepo;
        this.departmentRepo = departmentRepo;
        this.userRepo = userRepo;
        this.complaintRepo = complaintRepo;
        this.historyRepo = historyRepo;
        this.assignmentRepo = assignmentRepo;
        this.notificationRepo = notificationRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedRoles();
        seedCategories();
        seedDepartments();
        if (seedEnabled) {
            User admin = seedUser("CivicLens Administrator", adminEmail, adminPhone, adminPassword, RoleName.ADMIN, null, "Municipal HQ, New Delhi");
            Department pwd = departmentRepo.findByCode("PWD").orElse(null);
            Department swmSouth = departmentRepo.findByCode("SWM_SOUTH").orElse(null);
            User officer = seedUser("Rohan Sharma", officerEmail, officerPhone, officerPassword, RoleName.OFFICER, pwd, "PWD Zonal Office, Sector 4");
            seedUser("Ananya Verma", "ananya.officer@civiclens.ai", "+919000000004", officerPassword, RoleName.OFFICER, swmSouth, "Sanitation Depot, South Zone");
            User citizen = seedUser("Meet Patel", citizenEmail, citizenPhone, citizenPassword, RoleName.CITIZEN, null, "456 Oak Avenue, Central Ward");
            seedSampleComplaints(citizen, officer, admin, pwd, swmSouth);
        }
    }

    private void seedRoles() {
        for (RoleName rn : RoleName.values()) {
            roleRepo.findByName(rn).orElseGet(() -> roleRepo.save(new Role(rn, rn.name() + " role")));
        }
    }

    private void seedCategories() {
        List<ComplaintCategory> defaults = List.of(
                new ComplaintCategory("ROAD_DAMAGE", "RD", "Road Damage & Potholes", "सड़क पर गड्ढे", "Potholes, broken pavement, damaged roads", "road", 1),
                new ComplaintCategory("GARBAGE_WASTE", "SWM", "Garbage & Waste", "सड़क किनारे / खाली पड़ी जमीन पर कूड़े का अवैध डालना", "Illegal dumping, overflowing bins, uncollected waste", "trash", 2),
                new ComplaintCategory("WATER_SUPPLY", "WTR", "Water Supply Problems", "पेयजल एवं पाइपलाइन समस्या", "Leakage, low pressure, burst pipes", "droplets", 3),
                new ComplaintCategory("DRAINAGE", "DRN", "Drainage & Sewage Issues", "जलभराव और सीवरेज समस्या", "Blocked drains, waterlogging, sewage overflow", "waves", 4),
                new ComplaintCategory("STREETLIGHTS", "STL", "Streetlights", "स्ट्रीट लाइट खराब", "Broken or non-functional streetlights", "lightbulb", 5),
                new ComplaintCategory("PUBLIC_SANITATION", "SAN", "Public Sanitation", "बायोमास / प्लास्टिक कचरे को जलाना एवं स्वच्छता", "Cleaners not coming, waste burning, dirty public spaces", "sparkles", 6),
                new ComplaintCategory("INFRASTRUCTURE", "INF", "Public Infrastructure", "निर्माण / मलबा और सड़क धूल", "Construction debris, road dust, damaged footpaths", "building", 7),
                new ComplaintCategory("OTHER", "CL", "Other Civic Issues", "अन्य नागरिक समस्या", "Noise/air pollution and other civic concerns", "alert", 8)
        );
        for (ComplaintCategory cat : defaults) {
            categoryRepo.findByCode(cat.getCode()).orElseGet(() -> categoryRepo.save(cat));
        }
    }

    private void seedDepartments() {
        List<Department> defaults = List.of(
                new Department("PWD", "Public Works Department (PWD)", "लोक कार्य विभाग दिल्ली", "Roads, potholes, bridges, and public buildings"),
                new Department("SWM_NORTH", "North Municipal Corporation", "उत्तरी दिल्ली नगर निगम", "Sanitation, waste collection, and local drainage"),
                new Department("SWM_SOUTH", "South Municipal Corporation", "दक्षिणी दिल्ली नगर निगम", "Solid waste, street sweeping, and civic upkeep"),
                new Department("SWM_EAST", "East Municipal Corporation", "पूर्वी दिल्ली नगर निगम", "Garbage disposal, drainage, and ward maintenance"),
                new Department("NDMC", "New Delhi Municipal Council", "नई दिल्ली नगरपालिका परिषद", "Water, streetlights, sanitation, and civic services"),
                new Department("DDA", "Development Authority", "दिल्ली विकास प्राधिकरण", "Parks, public land, and urban infrastructure"),
                new Department("DCB", "Cantonment Board", "दिल्ली छावनी परिषद", "Cantonment civic amenities and utilities"),
                new Department("AUTO_ASSIGN", "Unknown / Auto-Assign", "विभाग की जानकारी नहीं", "Admin will route this complaint to the appropriate department")
        );
        for (Department d : defaults) {
            departmentRepo.findByCode(d.getCode()).orElseGet(() -> departmentRepo.save(d));
        }
    }

    private User seedUser(String name, String email, String phone, String rawPassword, RoleName roleName, Department dept, String address) {
        return userRepo.findByEmailIgnoreCase(email).orElseGet(() -> {
            Role role = roleRepo.findByName(roleName).orElseThrow();
            User u = new User();
            u.setFullName(name);
            u.setEmail(email);
            u.setPhone(phone);
            u.setPasswordHash(passwordEncoder.encode(rawPassword));
            u.setRole(role);
            u.setDepartment(dept);
            u.setAddress(address);
            u.setEmailVerified(true);
            u.setPhoneVerified(true);
            u.setActive(true);
            log.info("Seeded {} demo user: {} ({})", roleName, email, phone);
            return userRepo.save(u);
        });
    }

    private void seedSampleComplaints(User citizen, User officer, User admin, Department pwd, Department swm) {
        if (complaintRepo.count() > 0) return;

        ComplaintCategory road = categoryRepo.findByCode("ROAD_DAMAGE").orElseThrow();
        ComplaintCategory garbage = categoryRepo.findByCode("GARBAGE_WASTE").orElseThrow();
        ComplaintCategory lights = categoryRepo.findByCode("STREETLIGHTS").orElseThrow();
        ComplaintCategory sanitation = categoryRepo.findByCode("PUBLIC_SANITATION").orElseThrow();

        createSample("RD-2026-100456", "Pothole on Main Road", "There is a deep pothole near the central intersection causing severe traffic slowdown and risk to two-wheelers.",
                road, pwd, citizen, officer, admin, ComplaintStatus.IN_PROGRESS, "HIGH", "Central Delhi",
                "456 Oak Avenue, Near Shiv Chowk", new BigDecimal("28.6139391"), new BigDecimal("77.2090212"),
                "Inspection crew dispatched and asphalt patching started.", LocalDateTime.now().minusDays(3), null);

        createSample("STL-2026-100512", "Broken Street Light", "Three consecutive LED streetlights are non-functional along the main market walkway after 7 PM.",
                lights, pwd, citizen, officer, admin, ComplaintStatus.ASSIGNED, "MEDIUM", "Central Delhi",
                "12 Market Lane, Sector 4", new BigDecimal("28.6228510"), new BigDecimal("77.2194210"),
                null, LocalDateTime.now().minusDays(2), null);

        createSample("SWM-2026-031922", "Cleaners Not Coming - SWM", "Garbage collection truck has skipped Block C for three consecutive mornings causing overflowing bins.",
                sanitation, swm, citizen, null, admin, ComplaintStatus.OPEN, "MEDIUM", "South Delhi",
                "Block C, Green Park Extension", new BigDecimal("28.5594120"), new BigDecimal("77.2066350"),
                null, LocalDateTime.now().minusDays(1), null);

        createSample("SWM-2026-100389", "Garbage Collection Delay", "Cleared accumulated roadside waste and sanitized the collection corner.",
                garbage, swm, citizen, officer, admin, ComplaintStatus.RESOLVED, "HIGH", "New Delhi",
                "78 Park View Road, Ward 9", new BigDecimal("28.6304200"), new BigDecimal("77.2177210"),
                "All waste cleared by sanitation team; daily pickup schedule restored.", LocalDateTime.now().minusDays(6), 5);
    }

    private void createSample(
            String trackingId, String title, String desc, ComplaintCategory cat, Department dept,
            User citizen, User officer, User admin, ComplaintStatus status, String priority,
            String district, String address, BigDecimal lat, BigDecimal lng,
            String remarks, LocalDateTime submittedAt, Integer rating
    ) {
        Complaint c = new Complaint();
        c.setTrackingId(trackingId);
        c.setTitle(title);
        c.setDescription(desc);
        c.setCategory(cat);
        c.setDepartment(dept);
        c.setCitizen(citizen);
        c.setAssignedOfficer(officer);
        c.setStatus(status);
        c.setPriority(priority);
        c.setDistrict(district);
        c.setAddress(address);
        c.setLatitude(lat);
        c.setLongitude(lng);
        c.setSubmittedAt(submittedAt);
        if (status == ComplaintStatus.IN_PROGRESS || status == ComplaintStatus.RESOLVED) {
            c.setStartedAt(submittedAt.plusHours(6));
        }
        if (status == ComplaintStatus.RESOLVED) {
            c.setResolvedAt(submittedAt.plusDays(2));
            c.setResolutionRemarks(remarks);
            c.setCitizenRating(rating);
            c.setCitizenFeedback("Prompt resolution and clean follow-up.");
        }
        c = complaintRepo.save(c);

        ComplaintStatusHistory h1 = new ComplaintStatusHistory();
        h1.setComplaint(c);
        h1.setChangedBy(citizen);
        h1.setPreviousStatus(null);
        h1.setNewStatus(ComplaintStatus.OPEN);
        h1.setRemarks("Complaint submitted by citizen.");
        h1.setCreatedAt(submittedAt);
        historyRepo.save(h1);

        if (officer != null) {
            OfficerAssignment oa = new OfficerAssignment();
            oa.setComplaint(c);
            oa.setOfficer(officer);
            oa.setAssignedBy(admin);
            oa.setNotes("Initial ward assignment");
            oa.setActive(true);
            assignmentRepo.save(oa);

            ComplaintStatusHistory h2 = new ComplaintStatusHistory();
            h2.setComplaint(c);
            h2.setChangedBy(admin);
            h2.setPreviousStatus(ComplaintStatus.OPEN);
            h2.setNewStatus(ComplaintStatus.ASSIGNED);
            h2.setRemarks("Assigned to Officer " + officer.getFullName());
            h2.setCreatedAt(submittedAt.plusHours(2));
            historyRepo.save(h2);
        }

        if (status == ComplaintStatus.IN_PROGRESS || status == ComplaintStatus.RESOLVED) {
            ComplaintStatusHistory h3 = new ComplaintStatusHistory();
            h3.setComplaint(c);
            h3.setChangedBy(officer != null ? officer : admin);
            h3.setPreviousStatus(ComplaintStatus.ASSIGNED);
            h3.setNewStatus(ComplaintStatus.IN_PROGRESS);
            h3.setRemarks("Field team arrived on site and started work.");
            h3.setCreatedAt(submittedAt.plusHours(6));
            historyRepo.save(h3);
        }

        if (status == ComplaintStatus.RESOLVED) {
            ComplaintStatusHistory h4 = new ComplaintStatusHistory();
            h4.setComplaint(c);
            h4.setChangedBy(officer != null ? officer : admin);
            h4.setPreviousStatus(ComplaintStatus.IN_PROGRESS);
            h4.setNewStatus(ComplaintStatus.RESOLVED);
            h4.setRemarks(remarks);
            h4.setCreatedAt(submittedAt.plusDays(2));
            historyRepo.save(h4);
        }

        Notification n = new Notification();
        n.setUser(citizen);
        n.setComplaint(c);
        n.setTitle("Update on " + trackingId);
        n.setMessage("Complaint \"" + title + "\" is currently " + status.name().replace('_', ' ') + ".");
        n.setType(status == ComplaintStatus.RESOLVED ? NotificationType.COMPLAINT_RESOLVED : NotificationType.STATUS_CHANGED);
        n.setRead(status == ComplaintStatus.RESOLVED);
        notificationRepo.save(n);
    }
}

