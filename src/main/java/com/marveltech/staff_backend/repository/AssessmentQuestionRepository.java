package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.AssessmentQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssessmentQuestionRepository extends JpaRepository<AssessmentQuestion, Long> {

    List<AssessmentQuestion> findByAssessmentIdOrderBySortOrderAsc(Long assessmentId);
}
