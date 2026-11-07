package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.OpportunityMatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OpportunityMatchRepository extends JpaRepository<OpportunityMatch, Long> {

    List<OpportunityMatch> findByOpportunityIdOrderByMatchScoreDesc(Long opportunityId);

    Optional<OpportunityMatch> findByOpportunityIdAndEmployeeId(Long opportunityId, Long employeeId);
}
