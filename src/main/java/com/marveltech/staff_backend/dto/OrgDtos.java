package com.marveltech.staff_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class OrgDtos {

    private OrgDtos() {
    }

    public record DepartmentRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 1000) String description
    ) {
    }

    public record DepartmentResponse(Long id, String name, String description, long employeeCount) {
    }

    public record JobTitleRequest(
            @NotBlank @Size(max = 100) String title,
            @Size(max = 1000) String description
    ) {
    }

    public record JobTitleResponse(Long id, String title, String description) {
    }
}
