package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.SkillCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SkillCategoryRepository extends JpaRepository<SkillCategory, Long> {

    List<SkillCategory> findAllByOrderByNameAsc();

    boolean existsByNameIgnoreCase(String name);
}
