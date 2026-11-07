package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.EmployeeEducation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmployeeEducationRepository extends JpaRepository<EmployeeEducation, Long> {

    List<EmployeeEducation> findByEmployeeIdOrderByGraduationYearDescDegreeAsc(Long employeeId);

    Optional<EmployeeEducation> findByIdAndEmployeeId(Long id, Long employeeId);
}
