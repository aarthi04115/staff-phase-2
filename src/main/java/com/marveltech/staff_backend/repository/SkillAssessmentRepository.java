package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.SkillAssessment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SkillAssessmentRepository extends JpaRepository<SkillAssessment, Long> {

    List<SkillAssessment> findByAssessmentId(Long assessmentId);

    List<SkillAssessment> findBySkillId(Long skillId);
}
