package com.marveltech.staff_backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class OpportunityDtos {

    private OpportunityDtos() {
    }

    public record CreateOpportunityRequest(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 2000) String description,
            @Size(max = 30) String type,
            Long departmentId,
            Long jobTitleId,
            LocalDate openDate,
            LocalDate closeDate,
            List<@Valid RequirementRequest> requirements
    ) {
    }

    public record RequirementRequest(
            @NotNull Long skillId,
            @NotNull Long requiredLevelId,
            @DecimalMin("0.01") BigDecimal weight
    ) {
    }

    public record RequirementResponse(
            Long id,
            Long skillId,
            String skillName,
            Long requiredLevelId,
            String requiredLevel,
            Integer requiredScore,
            BigDecimal weight
    ) {
    }

    public record OpportunityResponse(
            Long id,
            String title,
            String description,
            String type,
            Long departmentId,
            String departmentName,
            Long jobTitleId,
            String jobTitle,
            String status,
            LocalDate openDate,
            LocalDate closeDate,
            List<RequirementResponse> requirements,
            LocalDateTime createdAt
    ) {
    }

    public record MatchResponse(
            Long id,
            Long opportunityId,
            Long employeeId,
            String employeeName,
            Long departmentId,
            String departmentName,
            BigDecimal matchScore,
            Integer gapsCount,
            String matchStatus
    ) {
    }

    public record UpdateMatchStatusRequest(@NotBlank @Size(max = 30) String status) {
    }

    public record GapItem(
            Long skillId,
            String skillName,
            Integer requiredScore,
            Integer currentScore,
            Integer gap
    ) {
    }

    public record GapResponse(
            Long id,
            Long employeeId,
            String employeeName,
            Long targetJobTitleId,
            String targetJobTitle,
            LocalDate analysisDate,
            Integer gapsCount,
            String summary,
            List<GapItem> gaps
    ) {
    }
}
