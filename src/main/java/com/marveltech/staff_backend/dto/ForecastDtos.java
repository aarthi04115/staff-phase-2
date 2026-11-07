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

public final class ForecastDtos {

    private ForecastDtos() {
    }

    public record CreateForecastRequest(
            @NotBlank @Size(max = 200) String name,
            Long departmentId,
            @NotNull LocalDate horizonStart,
            @NotNull LocalDate horizonEnd,
            List<@Valid LineRequest> lines
    ) {
    }

    public record LineRequest(
            Long jobTitleId,
            Long skillId,
            @NotNull LocalDate periodStart,
            @NotNull LocalDate periodEnd,
            @NotNull Integer requiredHeadcount,
            Long requiredLevelId,
            @Size(max = 1000) String notes
    ) {
    }

    public record ForecastResponse(
            Long id,
            String name,
            Long departmentId,
            String departmentName,
            LocalDate horizonStart,
            LocalDate horizonEnd,
            String status,
            LocalDateTime createdAt,
            List<LineResponse> lines
    ) {
    }

    public record LineResponse(
            Long id,
            Long jobTitleId,
            String jobTitle,
            Long skillId,
            String skillName,
            LocalDate periodStart,
            LocalDate periodEnd,
            Integer requiredHeadcount,
            Long requiredLevelId,
            String requiredLevel,
            String notes
    ) {
    }

    public record CapacityResponse(
            Long id,
            LocalDate snapshotDate,
            Long departmentId,
            String departmentName,
            Long jobTitleId,
            String jobTitle,
            Integer headcount,
            BigDecimal availableHours,
            BigDecimal allocatedHours,
            BigDecimal utilizationPercent
    ) {
    }

    public record CreateAllocationRequest(
            @NotNull Long employeeId,
            Long projectId,
            Long opportunityId,
            @NotNull LocalDate startDate,
            LocalDate endDate,
            @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal allocationPercent,
            @Size(max = 30) String status
    ) {
    }

    public record AllocationResponse(
            Long id,
            Long employeeId,
            String employeeName,
            Long projectId,
            String projectName,
            Long opportunityId,
            String opportunityTitle,
            LocalDate startDate,
            LocalDate endDate,
            BigDecimal allocationPercent,
            String status
    ) {
    }
}
