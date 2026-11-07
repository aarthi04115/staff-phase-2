package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.*;
import com.marveltech.staff_backend.dto.AssessmentDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional
public class AssessmentService {

    private final AssessmentRepository assessmentRepository;
    private final AssessmentQuestionRepository questionRepository;
    private final QuestionOptionRepository optionRepository;
    private final EmployeeAssessmentRepository employeeAssessmentRepository;
    private final AssessmentResponseRepository responseRepository;
    private final EmployeeRepository employeeRepository;

    public AssessmentService(AssessmentRepository assessmentRepository,
                             AssessmentQuestionRepository questionRepository,
                             QuestionOptionRepository optionRepository,
                             EmployeeAssessmentRepository employeeAssessmentRepository,
                             AssessmentResponseRepository responseRepository,
                             EmployeeRepository employeeRepository) {
        this.assessmentRepository = assessmentRepository;
        this.questionRepository = questionRepository;
        this.optionRepository = optionRepository;
        this.employeeAssessmentRepository = employeeAssessmentRepository;
        this.responseRepository = responseRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional(readOnly = true)
    public List<AssessmentDtos.AssessmentSummary> list() {
        return assessmentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public AssessmentDtos.AssessmentDetail get(Long id) {
        return toDetail(findAssessment(id));
    }

    public AssessmentDtos.AssessmentDetail create(AssessmentDtos.CreateAssessmentRequest request) {
        Assessment assessment = new Assessment();
        assessment.setTitle(request.title().trim());
        assessment.setDescription(request.description());
        assessment.setDurationMinutes(request.durationMinutes());
        assessment.setStatus("PUBLISHED");
        assessment = assessmentRepository.save(assessment);

        List<AssessmentDtos.QuestionRequest> questions = request.questions() == null ? List.of() : request.questions();
        for (int index = 0; index < questions.size(); index++) {
            AssessmentDtos.QuestionRequest questionRequest = questions.get(index);
            AssessmentQuestion question = new AssessmentQuestion();
            question.setAssessment(assessment);
            question.setQuestionText(questionRequest.questionText().trim());
            question.setQuestionType("SINGLE_CHOICE");
            question.setPoints(questionRequest.points() == null ? 1 : questionRequest.points());
            question.setSortOrder(index);
            question = questionRepository.save(question);

            List<AssessmentDtos.OptionRequest> options = questionRequest.options() == null
                    ? List.of()
                    : questionRequest.options();
            for (int optionIndex = 0; optionIndex < options.size(); optionIndex++) {
                AssessmentDtos.OptionRequest optionRequest = options.get(optionIndex);
                QuestionOption option = new QuestionOption();
                option.setQuestion(question);
                option.setOptionText(optionRequest.optionText().trim());
                option.setCorrect(optionRequest.correct());
                option.setSortOrder(optionIndex);
                optionRepository.save(option);
            }
        }
        return toDetail(assessment);
    }

    public AssessmentDtos.AssignmentResponse assign(Long assessmentId, Long employeeId) {
        Assessment assessment = findAssessment(assessmentId);
        Employee employee = findEmployee(employeeId);
        employeeAssessmentRepository.findByEmployeeIdAndAssessmentId(employeeId, assessmentId)
                .ifPresent(existing -> {
                    throw new BusinessRuleException("This assessment is already assigned to the employee");
                });

        EmployeeAssessment assignment = new EmployeeAssessment();
        assignment.setAssessment(assessment);
        assignment.setEmployee(employee);
        assignment.setAssignedDate(LocalDate.now());
        assignment.setStatus("ASSIGNED");
        assignment.setValidationStatus("PENDING");
        return toAssignment(employeeAssessmentRepository.save(assignment));
    }

    @Transactional(readOnly = true)
    public List<AssessmentDtos.AssignmentResponse> assignmentsForAssessment(Long assessmentId) {
        return employeeAssessmentRepository.findAll().stream()
                .filter(assignment -> assignment.getAssessment().getId().equals(assessmentId))
                .map(this::toAssignment)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AssessmentDtos.AssignmentResponse> assignmentsForEmployee(Long employeeId) {
        return employeeAssessmentRepository.findByEmployeeIdOrderByAssignedDateDesc(employeeId).stream()
                .map(this::toAssignment)
                .toList();
    }

    @Transactional(readOnly = true)
    public AssessmentDtos.AssignmentResponse getAssignment(Long id) {
        return toAssignment(findAssignment(id));
    }

    public AssessmentDtos.AssignmentResponse submit(Long assignmentId, AssessmentDtos.SubmitRequest request) {
        EmployeeAssessment assignment = findAssignment(assignmentId);
        if ("COMPLETED".equals(assignment.getStatus())) {
            throw new BusinessRuleException("This assessment has already been submitted");
        }

        List<AssessmentQuestion> questions =
                questionRepository.findByAssessmentIdOrderBySortOrderAsc(assignment.getAssessment().getId());
        if (questions.isEmpty()) {
            throw new BusinessRuleException("This assessment has no questions");
        }
        Map<Long, AssessmentQuestion> questionById = questions.stream()
                .collect(Collectors.toMap(AssessmentQuestion::getId, Function.identity()));

        responseRepository.deleteByEmployeeAssessmentId(assignmentId);

        int earned = 0;
        int total = questions.stream().mapToInt(question -> question.getPoints() == null ? 0 : question.getPoints()).sum();

        List<AssessmentDtos.AnswerRequest> answers = request.answers() == null ? List.of() : request.answers();
        for (AssessmentDtos.AnswerRequest answer : answers) {
            AssessmentQuestion question = questionById.get(answer.questionId());
            if (question == null) {
                throw new BusinessRuleException("Question " + answer.questionId() + " does not belong to this assessment");
            }

            QuestionOption option = null;
            if (answer.optionId() != null) {
                option = optionRepository.findById(answer.optionId())
                        .orElseThrow(() -> ResourceNotFoundException.of("QuestionOption", answer.optionId()));
                if (!option.getQuestion().getId().equals(question.getId())) {
                    throw new BusinessRuleException("Option does not belong to question " + question.getId());
                }
            }

            int score = option != null && Boolean.TRUE.equals(option.getCorrect())
                    ? question.getPoints()
                    : 0;
            earned += score;

            AssessmentResponse response = new AssessmentResponse();
            response.setEmployeeAssessment(assignment);
            response.setQuestion(question);
            response.setChosenOption(option);
            response.setTextResponse(answer.textResponse());
            response.setScoreEarned(score);
            responseRepository.save(response);
        }

        BigDecimal percentage = total == 0
                ? BigDecimal.ZERO
                : BigDecimal.valueOf(earned * 100.0 / total).setScale(2, RoundingMode.HALF_UP);
        assignment.setScore(percentage);
        assignment.setStatus("COMPLETED");
        assignment.setCompletedDate(LocalDate.now());
        return toAssignment(employeeAssessmentRepository.save(assignment));
    }

    public AssessmentDtos.AssignmentResponse validate(Long assignmentId, Long validatorEmployeeId) {
        EmployeeAssessment assignment = findAssignment(assignmentId);
        if (!"COMPLETED".equals(assignment.getStatus())) {
            throw new BusinessRuleException("Only completed assessments can be validated");
        }
        assignment.setValidationStatus("VALIDATED");
        assignment.setValidatedBy(findEmployee(validatorEmployeeId));
        assignment.setValidatedAt(LocalDateTime.now());
        return toAssignment(employeeAssessmentRepository.save(assignment));
    }

    public AssessmentDtos.AssignmentResponse reject(Long assignmentId, Long validatorEmployeeId) {
        EmployeeAssessment assignment = findAssignment(assignmentId);
        assignment.setValidationStatus("REJECTED");
        assignment.setValidatedBy(findEmployee(validatorEmployeeId));
        assignment.setValidatedAt(LocalDateTime.now());
        return toAssignment(employeeAssessmentRepository.save(assignment));
    }

    private Assessment findAssessment(Long id) {
        return assessmentRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Assessment", id));
    }

    private EmployeeAssessment findAssignment(Long id) {
        return employeeAssessmentRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("EmployeeAssessment", id));
    }

    private Employee findEmployee(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", id));
    }

    private AssessmentDtos.AssessmentSummary toSummary(Assessment assessment) {
        long questionCount = questionRepository
                .findByAssessmentIdOrderBySortOrderAsc(assessment.getId()).size();
        return new AssessmentDtos.AssessmentSummary(
                assessment.getId(),
                assessment.getTitle(),
                assessment.getDescription(),
                assessment.getDurationMinutes(),
                assessment.getStatus(),
                questionCount,
                assessment.getCreatedAt()
        );
    }

    private AssessmentDtos.AssessmentDetail toDetail(Assessment assessment) {
        List<AssessmentDtos.QuestionDetail> questions =
                questionRepository.findByAssessmentIdOrderBySortOrderAsc(assessment.getId()).stream()
                        .map(question -> new AssessmentDtos.QuestionDetail(
                                question.getId(),
                                question.getQuestionText(),
                                question.getQuestionType(),
                                question.getPoints(),
                                question.getSortOrder(),
                                optionRepository.findByQuestionIdOrderBySortOrderAsc(question.getId()).stream()
                                        .map(option -> new AssessmentDtos.OptionDetail(
                                                option.getId(), option.getOptionText(), option.getSortOrder()))
                                        .toList()
                        ))
                        .toList();
        return new AssessmentDtos.AssessmentDetail(
                assessment.getId(),
                assessment.getTitle(),
                assessment.getDescription(),
                assessment.getDurationMinutes(),
                assessment.getStatus(),
                questions
        );
    }

    private AssessmentDtos.AssignmentResponse toAssignment(EmployeeAssessment assignment) {
        Employee validator = assignment.getValidatedBy();
        return new AssessmentDtos.AssignmentResponse(
                assignment.getId(),
                assignment.getAssessment().getId(),
                assignment.getAssessment().getTitle(),
                assignment.getEmployee().getId(),
                assignment.getEmployee().getFullName(),
                assignment.getAssignedDate(),
                assignment.getCompletedDate(),
                assignment.getScore(),
                assignment.getStatus(),
                assignment.getValidationStatus(),
                validator == null ? null : validator.getId(),
                validator == null ? null : validator.getFullName()
        );
    }
}
