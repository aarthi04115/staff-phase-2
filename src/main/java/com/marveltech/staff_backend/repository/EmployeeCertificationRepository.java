package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.EmployeeCertification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EmployeeCertificationRepository extends JpaRepository<EmployeeCertification, Long> {
    List<EmployeeCertification> findByEmployeeIdOrderByExpiryDateAscIssuedDateDesc(Long employeeId);
}
