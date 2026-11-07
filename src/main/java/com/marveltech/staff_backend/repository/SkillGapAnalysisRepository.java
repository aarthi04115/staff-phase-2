package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.SkillGapAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SkillGapAnalysisRepository extends JpaRepository<SkillGapAnalysis, Long> {

    List<SkillGapAnalysis> findByEmployeeIdOrderByAnalysisDateDesc(Long employeeId);
}
