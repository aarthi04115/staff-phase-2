package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.JobRequirement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobRequirementRepository extends JpaRepository<JobRequirement, Long> {

    List<JobRequirement> findByJobTitleId(Long jobTitleId);

    boolean existsByJobTitleIdAndSkillId(Long jobTitleId, Long skillId);
}
