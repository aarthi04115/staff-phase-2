package com.marveltech.staff_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class TaxonomyDtos {

    private TaxonomyDtos() {
    }

    public record CategoryRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 1000) String description,
            String categoryLevel,
            Long parentCategoryId
    ) {
    }

    public record CategoryResponse(
            Long id,
            String name,
            String description,
            String categoryLevel,
            Long parentCategoryId,
            String parentCategoryName
    ) {
    }

    public record SkillRequest(
            @NotBlank @Size(max = 150) String name,
            @Size(max = 1000) String description,
            @NotNull Long categoryId,
            Boolean active
    ) {
    }

    public record SkillResponse(Long id, String name, String description, Long categoryId, String categoryName,
                                Boolean active) {
    }

    public record LevelRequest(
            @NotBlank @Size(max = 50) String name,
            @NotNull Integer scoreValue,
            @Size(max = 1000) String description
    ) {
    }

    public record LevelResponse(Long id, String name, Integer scoreValue, String description) {
    }

    public record RequirementRequest(
            @NotNull Long jobTitleId,
            @NotNull Long skillId,
            @NotNull Long requiredLevelId
    ) {
    }

    public record RequirementResponse(Long id, Long jobTitleId, String jobTitle, Long skillId, String skillName,
                                      Long requiredLevelId, String requiredLevel, Integer scoreValue) {
    }
}
