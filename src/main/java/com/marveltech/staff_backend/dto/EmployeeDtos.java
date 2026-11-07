package com.marveltech.staff_backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class EmployeeDtos {

    private EmployeeDtos() {
    }

    public record Request(
            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
            @NotBlank @Email @Size(max = 255) String email,
            @Size(max = 50) String phone,
            LocalDate birthDate,
            @Size(max = 10) String gender,
            LocalDate hireDate,
            Long departmentId,
            Long jobTitleId,
            Long managerId,
            @Size(max = 30) String employmentStatus
    ) {
    }

    public record Response(
            Long id,
            Integer sourceEmpNo,
            String firstName,
            String lastName,
            String email,
            String phone,
            LocalDate birthDate,
            String gender,
            LocalDate hireDate,
            String employmentStatus,
            Long departmentId,
            String departmentName,
            Long jobTitleId,
            String jobTitle,
            Long managerId,
            String managerName,
            LocalDateTime createdAt
    ) {
    }

    public record StatusRequest(@NotBlank String status) {
    }
}
