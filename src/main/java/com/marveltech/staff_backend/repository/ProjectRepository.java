package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findAllByOrderByNameAsc();

    List<Project> findByStatusOrderByCreatedAtDesc(String status);

    List<Project> findByDepartmentIdOrderByNameAsc(Long departmentId);

    boolean existsByNameIgnoreCase(String name);
}
