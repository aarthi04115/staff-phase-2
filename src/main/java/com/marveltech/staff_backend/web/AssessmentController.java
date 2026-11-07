package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.AssessmentDtos;
import com.marveltech.staff_backend.service.AssessmentService;
import com.marveltech.staff_backend.service.CurrentEmployeeService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class AssessmentController {

    private final AssessmentService assessmentService;
    private final CurrentEmployeeService currentEmployeeService;

    public AssessmentController(AssessmentService assessmentService,
                               CurrentEmployeeService currentEmployeeService) {
        this.assessmentService = assessmentService;
        this.currentEmployeeService = currentEmployeeService;
    }

    @GetMapping("/assessments")
    public List<AssessmentDtos.AssessmentSummary> list() {
        return assessmentService.list();
    }

    @GetMapping("/assessments/{id}")
    public AssessmentDtos.AssessmentDetail get(@PathVariable Long id) {
        return assessmentService.get(id);
    }

    @PostMapping("/assessments")
    public ResponseEntity<AssessmentDtos.AssessmentDetail> create(
            @Valid @RequestBody AssessmentDtos.CreateAssessmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(assessmentService.create(request));
    }

    @PostMapping("/assessments/{id}/assign")
    public ResponseEntity<AssessmentDtos.AssignmentResponse> assign(@PathVariable Long id,
                                                                    @RequestParam Long employeeId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(assessmentService.assign(id, employeeId));
    }

    @GetMapping("/assessments/{id}/assignments")
    public List<AssessmentDtos.AssignmentResponse> assignmentsForAssessment(@PathVariable Long id) {
        return assessmentService.assignmentsForAssessment(id);
    }

    @GetMapping("/employees/{employeeId}/assessments")
    public List<AssessmentDtos.AssignmentResponse> assignmentsForEmployee(@PathVariable Long employeeId,
                                                                           Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, employeeId);
        return assessmentService.assignmentsForEmployee(employeeId);
    }

    @GetMapping("/employee-assessments/{id}")
    public AssessmentDtos.AssignmentResponse getAssignment(@PathVariable Long id, Authentication authentication) {
        AssessmentDtos.AssignmentResponse assignment = assessmentService.getAssignment(id);
        currentEmployeeService.assertCanAccess(authentication, assignment.employeeId());
        return assignment;
    }

    @PostMapping("/employee-assessments/{id}/submit")
    public AssessmentDtos.AssignmentResponse submit(@PathVariable Long id,
                                                    @Valid @RequestBody AssessmentDtos.SubmitRequest request,
                                                    Authentication authentication) {
        AssessmentDtos.AssignmentResponse assignment = assessmentService.getAssignment(id);
        currentEmployeeService.assertCanAccess(authentication, assignment.employeeId());
        return assessmentService.submit(id, request);
    }

    @PatchMapping("/employee-assessments/{id}/validate")
    public AssessmentDtos.AssignmentResponse validate(@PathVariable Long id,
                                                      @Valid @RequestBody AssessmentDtos.ValidationRequest request) {
        return assessmentService.validate(id, request.validatorEmployeeId());
    }

    @PatchMapping("/employee-assessments/{id}/reject")
    public AssessmentDtos.AssignmentResponse reject(@PathVariable Long id,
                                                    @Valid @RequestBody AssessmentDtos.ValidationRequest request) {
        return assessmentService.reject(id, request.validatorEmployeeId());
    }
}
