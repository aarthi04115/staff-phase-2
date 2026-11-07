package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.*;
import com.marveltech.staff_backend.dto.OpportunityDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class OpportunityService {

    private final OpportunityRepository opportunityRepository;
    private final OpportunitySkillRequirementRepository requirementRepository;
    private final OpportunityMatchRepository matchRepository;
    private final SkillGapAnalysisRepository gapRepository;
    private final JobRequirementRepository jobRequirementRepository;
    private final EmployeeRepository employeeRepository;
    private final EmployeeSkillRepository employeeSkillRepository;
    private final DepartmentRepository departmentRepository;
    private final JobTitleRepository jobTitleRepository;
    private final SkillRepository skillRepository;
    private final SkillLevelRepository levelRepository;

    public OpportunityService(OpportunityRepository opportunityRepository,
                              OpportunitySkillRequirementRepository requirementRepository,
                              OpportunityMatchRepository matchRepository,
                              SkillGapAnalysisRepository gapRepository,
                              JobRequirementRepository jobRequirementRepository,
                              EmployeeRepository employeeRepository,
                              EmployeeSkillRepository employeeSkillRepository,
                              DepartmentRepository departmentRepository,
                              JobTitleRepository jobTitleRepository,
                              SkillRepository skillRepository,
                              SkillLevelRepository levelRepository) {
        this.opportunityRepository = opportunityRepository;
        this.requirementRepository = requirementRepository;
        this.matchRepository = matchRepository;
        this.gapRepository = gapRepository;
        this.jobRequirementRepository = jobRequirementRepository;
        this.employeeRepository = employeeRepository;
        this.employeeSkillRepository = employeeSkillRepository;
        this.departmentRepository = departmentRepository;
        this.jobTitleRepository = jobTitleRepository;
        this.skillRepository = skillRepository;
        this.levelRepository = levelRepository;
    }

    @Transactional(readOnly = true)
    public List<OpportunityDtos.OpportunityResponse> list(String status) {
        List<Opportunity> opportunities = status == null || status.isBlank()
                ? opportunityRepository.findAll()
                : opportunityRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase());
        return opportunities.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OpportunityDtos.OpportunityResponse get(Long id) {
        return toResponse(find(id));
    }

    public OpportunityDtos.OpportunityResponse create(OpportunityDtos.CreateOpportunityRequest request) {
        Opportunity opportunity = new Opportunity();
        opportunity.setTitle(request.title().trim());
        opportunity.setDescription(request.description());
        opportunity.setType(request.type() == null ? "PROJECT" : request.type().toUpperCase());
        opportunity.setStatus("OPEN");
        opportunity.setOpenDate(request.openDate() == null ? LocalDate.now() : request.openDate());
        opportunity.setCloseDate(request.closeDate());
        if (request.departmentId() != null) {
            opportunity.setDepartment(departmentRepository.findById(request.departmentId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Department", request.departmentId())));
        }
        if (request.jobTitleId() != null) {
            opportunity.setJobTitle(jobTitleRepository.findById(request.jobTitleId())
                    .orElseThrow(() -> ResourceNotFoundException.of("JobTitle", request.jobTitleId())));
        }
        opportunity = opportunityRepository.save(opportunity);

        if (request.requirements() != null) {
            for (OpportunityDtos.RequirementRequest requirementRequest : request.requirements()) {
                OpportunitySkillRequirement requirement = new OpportunitySkillRequirement();
                requirement.setOpportunity(opportunity);
                requirement.setSkill(skillRepository.findById(requirementRequest.skillId())
                        .orElseThrow(() -> ResourceNotFoundException.of("Skill", requirementRequest.skillId())));
                requirement.setRequiredLevel(levelRepository.findById(requirementRequest.requiredLevelId())
                        .orElseThrow(() -> ResourceNotFoundException.of("SkillLevel", requirementRequest.requiredLevelId())));
                requirement.setWeight(requirementRequest.weight() == null
                        ? BigDecimal.ONE
                        : requirementRequest.weight());
                requirementRepository.save(requirement);
            }
        }
        return toResponse(opportunity);
    }

    public List<OpportunityDtos.MatchResponse> match(Long opportunityId) {
        Opportunity opportunity = find(opportunityId);
        List<OpportunitySkillRequirement> requirements = requirementRepository.findByOpportunityId(opportunityId);
        if (requirements.isEmpty()) {
            throw new BusinessRuleException("Add at least one skill requirement before matching");
        }

        BigDecimal totalWeight = requirements.stream()
                .map(requirement -> requirement.getWeight() == null ? BigDecimal.ONE : requirement.getWeight())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (totalWeight.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Requirement weights must be greater than zero");
        }

        List<Employee> candidates = employeeSkillRepository.findEmployeesWithSkills();
        if (opportunity.getDepartment() != null) {
            Long departmentId = opportunity.getDepartment().getId();
            candidates = candidates.stream()
                    .filter(employee -> employee.getDepartment() != null
                            && employee.getDepartment().getId().equals(departmentId))
                    .toList();
        }

        for (Employee employee : candidates) {
            Map<Long, Integer> currentScores = employeeSkillRepository
                    .findByEmployeeIdOrderBySkillNameAsc(employee.getId()).stream()
                    .filter(employeeSkill -> !"REJECTED".equals(employeeSkill.getValidationStatus()))
                    .collect(Collectors.toMap(
                            employeeSkill -> employeeSkill.getSkill().getId(),
                            employeeSkill -> employeeSkill.getSkillLevel().getScoreValue(),
                            Math::max
                    ));

            BigDecimal weightedScore = BigDecimal.ZERO;
            int gaps = 0;
            for (OpportunitySkillRequirement requirement : requirements) {
                int requiredScore = requirement.getRequiredLevel().getScoreValue();
                int currentScore = currentScores.getOrDefault(requirement.getSkill().getId(), 0);
                if (currentScore < requiredScore) {
                    gaps++;
                }
                BigDecimal weight = requirement.getWeight() == null ? BigDecimal.ONE : requirement.getWeight();
                BigDecimal ratio = BigDecimal.valueOf(Math.min(currentScore, requiredScore))
                        .divide(BigDecimal.valueOf(requiredScore), 4, RoundingMode.HALF_UP);
                weightedScore = weightedScore.add(weight.multiply(ratio));
            }

            BigDecimal matchScore = weightedScore
                    .divide(totalWeight, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(2, RoundingMode.HALF_UP);

            OpportunityMatch match = matchRepository
                    .findByOpportunityIdAndEmployeeId(opportunityId, employee.getId())
                    .orElseGet(OpportunityMatch::new);
            match.setOpportunity(opportunity);
            match.setEmployee(employee);
            match.setMatchScore(matchScore);
            match.setGapsCount(gaps);
            if (match.getMatchStatus() == null) {
                match.setMatchStatus("SUGGESTED");
            }
            matchRepository.save(match);
        }

        return matches(opportunityId);
    }

    @Transactional(readOnly = true)
    public List<OpportunityDtos.MatchResponse> matches(Long opportunityId) {
        return matchRepository.findByOpportunityIdOrderByMatchScoreDesc(opportunityId).stream()
                .map(this::toMatch)
                .toList();
    }

    public OpportunityDtos.MatchResponse updateMatchStatus(Long matchId, String status) {
        String normalizedStatus = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        if (!normalizedStatus.equals("ACCEPTED") && !normalizedStatus.equals("REJECTED")) {
            throw new BusinessRuleException("Match status must be ACCEPTED or REJECTED.");
        }
        OpportunityMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> ResourceNotFoundException.of("OpportunityMatch", matchId));
        match.setMatchStatus(normalizedStatus);
        return toMatch(matchRepository.save(match));
    }

    public OpportunityDtos.GapResponse analyzeGap(Long employeeId, Long targetJobTitleId) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", employeeId));
        JobTitle targetJobTitle = jobTitleRepository.findById(targetJobTitleId)
                .orElseThrow(() -> ResourceNotFoundException.of("JobTitle", targetJobTitleId));

        Map<Long, Integer> currentScores = employeeSkillRepository
                .findByEmployeeIdOrderBySkillNameAsc(employeeId).stream()
                .filter(employeeSkill -> !"REJECTED".equals(employeeSkill.getValidationStatus()))
                .collect(Collectors.toMap(
                        employeeSkill -> employeeSkill.getSkill().getId(),
                        employeeSkill -> employeeSkill.getSkillLevel().getScoreValue(),
                        Math::max
                ));

        List<OpportunityDtos.GapItem> gaps = jobRequirementRepository.findByJobTitleId(targetJobTitleId).stream()
                .map(requirement -> {
                    int requiredScore = requirement.getRequiredLevel().getScoreValue();
                    int currentScore = currentScores.getOrDefault(requirement.getSkill().getId(), 0);
                    return new OpportunityDtos.GapItem(
                            requirement.getSkill().getId(),
                            requirement.getSkill().getName(),
                            requiredScore,
                            currentScore,
                            Math.max(0, requiredScore - currentScore)
                    );
                })
                .filter(gap -> gap.gap() > 0)
                .sorted(Comparator.comparingInt(OpportunityDtos.GapItem::gap).reversed())
                .toList();

        SkillGapAnalysis analysis = new SkillGapAnalysis();
        analysis.setEmployee(employee);
        analysis.setTargetJobTitle(targetJobTitle);
        analysis.setAnalysisDate(LocalDate.now());
        analysis.setGapsCount(gaps.size());
        analysis.setSummary(gaps.isEmpty()
                ? "No skill gaps for " + targetJobTitle.getTitle()
                : gaps.size() + " skill gap(s) for " + targetJobTitle.getTitle());
        analysis = gapRepository.save(analysis);

        return new OpportunityDtos.GapResponse(
                analysis.getId(),
                employee.getId(),
                employee.getFullName(),
                targetJobTitle.getId(),
                targetJobTitle.getTitle(),
                analysis.getAnalysisDate(),
                analysis.getGapsCount(),
                analysis.getSummary(),
                gaps
        );
    }

    @Transactional(readOnly = true)
    public List<OpportunityDtos.GapResponse> gapHistory(Long employeeId) {
        return gapRepository.findByEmployeeIdOrderByAnalysisDateDesc(employeeId).stream()
                .map(analysis -> new OpportunityDtos.GapResponse(
                        analysis.getId(),
                        analysis.getEmployee().getId(),
                        analysis.getEmployee().getFullName(),
                        analysis.getTargetJobTitle().getId(),
                        analysis.getTargetJobTitle().getTitle(),
                        analysis.getAnalysisDate(),
                        analysis.getGapsCount(),
                        analysis.getSummary(),
                        List.of()
                ))
                .toList();
    }

    private Opportunity find(Long id) {
        return opportunityRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Opportunity", id));
    }

    private OpportunityDtos.OpportunityResponse toResponse(Opportunity opportunity) {
        Department department = opportunity.getDepartment();
        JobTitle jobTitle = opportunity.getJobTitle();
        List<OpportunityDtos.RequirementResponse> requirements = requirementRepository
                .findByOpportunityId(opportunity.getId()).stream()
                .map(requirement -> new OpportunityDtos.RequirementResponse(
                        requirement.getId(),
                        requirement.getSkill().getId(),
                        requirement.getSkill().getName(),
                        requirement.getRequiredLevel().getId(),
                        requirement.getRequiredLevel().getName(),
                        requirement.getRequiredLevel().getScoreValue(),
                        requirement.getWeight()
                ))
                .toList();
        return new OpportunityDtos.OpportunityResponse(
                opportunity.getId(),
                opportunity.getTitle(),
                opportunity.getDescription(),
                opportunity.getType(),
                department == null ? null : department.getId(),
                department == null ? null : department.getName(),
                jobTitle == null ? null : jobTitle.getId(),
                jobTitle == null ? null : jobTitle.getTitle(),
                opportunity.getStatus(),
                opportunity.getOpenDate(),
                opportunity.getCloseDate(),
                requirements,
                opportunity.getCreatedAt()
        );
    }

    private OpportunityDtos.MatchResponse toMatch(OpportunityMatch match) {
        Employee employee = match.getEmployee();
        Department department = employee.getDepartment();
        return new OpportunityDtos.MatchResponse(
                match.getId(),
                match.getOpportunity().getId(),
                employee.getId(),
                employee.getFullName(),
                department == null ? null : department.getId(),
                department == null ? null : department.getName(),
                match.getMatchScore(),
                match.getGapsCount(),
                match.getMatchStatus()
        );
    }
}
