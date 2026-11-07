package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.SkillLevel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SkillLevelRepository extends JpaRepository<SkillLevel, Long> {

    List<SkillLevel> findAllByOrderByScoreValueAsc();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByScoreValue(Integer scoreValue);
}
