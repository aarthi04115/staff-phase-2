package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.EmployeeAssessment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmployeeAssessmentRepository extends JpaRepository<EmployeeAssessment, Long> {

    List<EmployeeAssessment> findByEmployeeIdOrderByAssignedDateDesc(Long employeeId);

    Optional<EmployeeAssessment> findByEmployeeIdAndAssessmentId(Long employeeId, Long assessmentId);

    long countByValidationStatus(String validationStatus);
}
