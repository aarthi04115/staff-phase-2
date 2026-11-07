package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Company;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRepository extends JpaRepository<Company, Long> {
}
