package com.marveltech.staff_backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class ProjectDtos {

    private ProjectDtos() {
    }

    public record ProjectRequest(
            @NotBlank @Size(max = 200) String name,
            @Size(max = 2000) String description,
            Long departmentId,
            LocalDate startDate,
            LocalDate endDate,
            @Size(max = 30) String status,
            List<@Valid SkillRequest> skills
    ) {
    }

    public record SkillRequest(
            @NotNull Long skillId,
            @NotNull Long requiredLevelId
    ) {
    }

    public record SkillResponse(
            Long id,
            Long skillId,
            String skillName,
            Long requiredLevelId,
            String requiredLevel,
            Integer requiredScore
    ) {
    }

    public record ProjectResponse(
            Long id,
            String name,
            String description,
            Long departmentId,
            String departmentName,
            LocalDate startDate,
            LocalDate endDate,
            String status,
            long memberCount,
            List<SkillResponse> skills,
            LocalDateTime createdAt
    ) {
    }

    public record AssignRequest(
            @NotNull Long employeeId,
            @Size(max = 500) String roleDescription,
            @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal allocationPercent,
            LocalDate startDate,
            LocalDate endDate
    ) {
    }

    public record MemberResponse(
            Long id,
            Long employeeId,
            String employeeName,
            String roleDescription,
            BigDecimal allocationPercent,
            LocalDate startDate,
            LocalDate endDate
    ) {
    }

    public record EmployeeAssignmentResponse(
            Long projectId,
            String projectName,
            String projectStatus,
            String departmentName,
            String roleDescription,
            BigDecimal allocationPercent,
            LocalDate startDate,
            LocalDate endDate
    ) { }

    public record SalaryRequest(
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            @NotNull LocalDate fromDate,
            @NotNull LocalDate toDate
    ) {
    }

    public record SalaryResponse(
            Long id,
            Long employeeId,
            String employeeName,
            BigDecimal amount,
            LocalDate fromDate,
            LocalDate toDate
    ) {
    }
}
