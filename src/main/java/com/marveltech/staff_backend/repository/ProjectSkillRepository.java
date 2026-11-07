package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.ProjectSkill;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectSkillRepository extends JpaRepository<ProjectSkill, Long> {

    List<ProjectSkill> findByProjectId(Long projectId);

    boolean existsByProjectIdAndSkillId(Long projectId, Long skillId);

    void deleteByProjectId(Long projectId);
}
