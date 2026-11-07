package com.marveltech.staff_backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class SkillDtos {

    private SkillDtos() {
    }

    public record EmployeeSkillRequest(
            @NotNull Long skillId,
            @NotNull Long levelId,
            @Size(max = 1000) String evidenceNote
    ) {
    }

    public record EmployeeSkillResponse(
            Long id,
            Long employeeId,
            String employeeName,
            Long skillId,
            String skillName,
            String categoryName,
            Long levelId,
            String levelName,
            Integer scoreValue,
            String assessorType,
            String validationStatus,
            Long validatedById,
            String validatedByName,
            LocalDate lastAssessedDate,
            String evidenceNote,
            LocalDateTime updatedAt
    ) {
    }

    public record ValidationRequest(@NotNull Long validatorEmployeeId) {
    }
}
