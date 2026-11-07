package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Employee;
import com.marveltech.staff_backend.domain.EmployeeSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface EmployeeSkillRepository extends JpaRepository<EmployeeSkill, Long> {

    List<EmployeeSkill> findByEmployeeIdOrderBySkillNameAsc(Long employeeId);

    Optional<EmployeeSkill> findByEmployeeIdAndSkillIdAndAssessorType(Long employeeId, Long skillId, String assessorType);

    List<EmployeeSkill> findByValidationStatusOrderByUpdatedAtAsc(String validationStatus);

    long countByValidationStatus(String validationStatus);

    @Query("select distinct es.employee from EmployeeSkill es where es.validationStatus <> 'REJECTED'")
    List<Employee> findEmployeesWithSkills();
}
