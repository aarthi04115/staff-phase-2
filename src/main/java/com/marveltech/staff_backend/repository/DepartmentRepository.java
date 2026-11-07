package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    List<Department> findAllByOrderByNameAsc();

    boolean existsByNameIgnoreCase(String name);
}
