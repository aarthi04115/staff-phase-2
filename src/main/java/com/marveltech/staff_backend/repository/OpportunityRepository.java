package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.Opportunity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OpportunityRepository extends JpaRepository<Opportunity, Long> {

    List<Opportunity> findByStatusOrderByCreatedAtDesc(String status);

    long countByStatus(String status);
}
