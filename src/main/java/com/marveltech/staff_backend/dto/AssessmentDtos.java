package com.marveltech.staff_backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class AssessmentDtos {

    private AssessmentDtos() {
    }

    public record CreateAssessmentRequest(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 2000) String description,
            Integer durationMinutes,
            List<@Valid QuestionRequest> questions
    ) {
    }

    public record QuestionRequest(
            @NotBlank @Size(max = 2000) String questionText,
            Integer points,
            List<@Valid OptionRequest> options
    ) {
    }

    public record OptionRequest(
            @NotBlank @Size(max = 1000) String optionText,
            boolean correct
    ) {
    }

    public record AssessmentSummary(
            Long id,
            String title,
            String description,
            Integer durationMinutes,
            String status,
            long questionCount,
            LocalDateTime createdAt
    ) {
    }

    public record AssessmentDetail(
            Long id,
            String title,
            String description,
            Integer durationMinutes,
            String status,
            List<QuestionDetail> questions
    ) {
    }

    public record QuestionDetail(
            Long id,
            String questionText,
            String questionType,
            Integer points,
            Integer sortOrder,
            List<OptionDetail> options
    ) {
    }

    public record OptionDetail(Long id, String optionText, Integer sortOrder) {
    }

    public record AssignmentResponse(
            Long id,
            Long assessmentId,
            String assessmentTitle,
            Long employeeId,
            String employeeName,
            LocalDate assignedDate,
            LocalDate completedDate,
            BigDecimal score,
            String status,
            String validationStatus,
            Long validatedById,
            String validatedByName
    ) {
    }

    public record SubmitRequest(List<@Valid AnswerRequest> answers) {
    }

    public record AnswerRequest(
            @NotNull Long questionId,
            Long optionId,
            @Size(max = 4000) String textResponse
    ) {
    }

    public record ValidationRequest(@NotNull Long validatorEmployeeId) {
    }
}
