package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.AssessmentResponse;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssessmentResponseRepository extends JpaRepository<AssessmentResponse, Long> {

    List<AssessmentResponse> findByEmployeeAssessmentId(Long employeeAssessmentId);

    void deleteByEmployeeAssessmentId(Long employeeAssessmentId);
}
