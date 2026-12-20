package com.civiclens.ai.dto;

import jakarta.validation.constraints.*;

public class AdminDtos {
    public record CreateOfficerRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @NotBlank(message = "Email is required")
            @Email
            String email,

            @NotBlank(message = "Phone is required")
            @Pattern(regexp = "^\\+?[0-9]{10,15}$", message = "Enter a valid 10-15 digit phone number")
            String phone,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 100)
            String password,

            Long departmentId,

            @Size(max = 255)
            String address
    ) {}

    public record ToggleUserStatusRequest(
            boolean active
    ) {}
}

