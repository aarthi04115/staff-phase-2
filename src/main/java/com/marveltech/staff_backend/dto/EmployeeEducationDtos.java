package com.marveltech.staff_backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class EmployeeEducationDtos {

    private EmployeeEducationDtos() {
    }

    public record Request(
            @NotBlank @Size(max = 150) String degree,
            @Size(max = 150) String specialization,
            @NotBlank @Size(max = 200) String institution,
            @Min(1900) @Max(2200) Integer graduationYear
    ) {
    }

    public record Response(
            Long id,
            Long employeeId,
            String degree,
            String specialization,
            String institution,
            Integer graduationYear
    ) {
    }
}
