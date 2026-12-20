package com.civiclens.ai.controller;

import com.civiclens.ai.dto.ApiResponse;
import com.civiclens.ai.dto.ComplaintDtos.CategoryDto;
import com.civiclens.ai.dto.ComplaintDtos.DepartmentDto;
import com.civiclens.ai.repository.ComplaintCategoryRepository;
import com.civiclens.ai.repository.DepartmentRepository;
import com.civiclens.ai.service.ComplaintService;
import com.civiclens.ai.service.EmailService;
import com.civiclens.ai.service.SmsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicMetaController {
    private final ComplaintCategoryRepository categoryRepo;
    private final DepartmentRepository departmentRepo;
    private final EmailService emailService;
    private final SmsService smsService;

    public PublicMetaController(
            ComplaintCategoryRepository categoryRepo,
            DepartmentRepository departmentRepo,
            EmailService emailService,
            SmsService smsService
    ) {
        this.categoryRepo = categoryRepo;
        this.departmentRepo = departmentRepo;
        this.emailService = emailService;
        this.smsService = smsService;
    }

    @GetMapping("/health")
    public ApiResponse<Map<String, Object>> health() {
        return ApiResponse.ok("CivicLens AI API is running", Map.of(
                "status", "UP",
                "emailConfigured", emailService.isConfigured(),
                "smsConfigured", smsService.isConfigured()
        ));
    }

    @GetMapping("/categories")
    public ApiResponse<List<CategoryDto>> categories() {
        return ApiResponse.ok(categoryRepo.findByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(ComplaintService::toCategoryDto)
                .toList());
    }

    @GetMapping("/departments")
    public ApiResponse<List<DepartmentDto>> departments() {
        return ApiResponse.ok(departmentRepo.findByActiveTrueOrderByNameAsc().stream()
                .map(ComplaintService::toDepartmentDto)
                .toList());
    }
}

