package com.marveltech.staff_backend.repository;

import com.marveltech.staff_backend.domain.OpportunitySkillRequirement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OpportunitySkillRequirementRepository extends JpaRepository<OpportunitySkillRequirement, Long> {

    List<OpportunitySkillRequirement> findByOpportunityId(Long opportunityId);
}
