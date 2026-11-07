package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Skill;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SkillRepository extends JpaRepository<Skill, Long> {

    List<Skill> findAllByOrderByNameAsc();

    List<Skill> findByCategoryIdOrderByNameAsc(Long categoryId);

    List<Skill> findByActiveTrueOrderByNameAsc();

    boolean existsByCategoryIdAndNameIgnoreCase(Long categoryId, String name);

    long countByCategoryId(Long categoryId);
}
