package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long>, JpaSpecificationExecutor<Employee> {

    Optional<Employee> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<Employee> findBySourceEmpNo(Integer sourceEmpNo);

    long countByEmploymentStatus(String employmentStatus);

    long countByDepartmentId(Long departmentId);

    long countByDepartmentIdAndEmploymentStatus(Long departmentId, String employmentStatus);
}
