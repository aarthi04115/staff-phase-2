package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Salary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SalaryRepository extends JpaRepository<Salary, Long> {

    List<Salary> findByEmployeeIdOrderByFromDateDesc(Long employeeId);

    List<Salary> findAllByOrderByFromDateDesc();
}
