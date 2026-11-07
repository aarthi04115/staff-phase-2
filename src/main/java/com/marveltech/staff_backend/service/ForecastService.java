package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.*;
import com.marveltech.staff_backend.dto.ForecastDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class ForecastService {

    private final DemandForecastRepository forecastRepository;
    private final ForecastLineRepository lineRepository;
    private final CapacitySnapshotRepository capacityRepository;
    private final AllocationRepository allocationRepository;
    private final DepartmentRepository departmentRepository;
    private final JobTitleRepository jobTitleRepository;
    private final SkillRepository skillRepository;
    private final SkillLevelRepository levelRepository;
    private final EmployeeRepository employeeRepository;
    private final ProjectRepository projectRepository;
    private final OpportunityRepository opportunityRepository;
    private final JdbcTemplate jdbcTemplate;

    public ForecastService(DemandForecastRepository forecastRepository,
                           ForecastLineRepository lineRepository,
                           CapacitySnapshotRepository capacityRepository,
                           AllocationRepository allocationRepository,
                           DepartmentRepository departmentRepository,
                           JobTitleRepository jobTitleRepository,
                           SkillRepository skillRepository,
                           SkillLevelRepository levelRepository,
                           EmployeeRepository employeeRepository,
                           ProjectRepository projectRepository,
                           OpportunityRepository opportunityRepository,
                           JdbcTemplate jdbcTemplate) {
        this.forecastRepository = forecastRepository;
        this.lineRepository = lineRepository;
        this.capacityRepository = capacityRepository;
        this.allocationRepository = allocationRepository;
        this.departmentRepository = departmentRepository;
        this.jobTitleRepository = jobTitleRepository;
        this.skillRepository = skillRepository;
        this.levelRepository = levelRepository;
        this.employeeRepository = employeeRepository;
        this.projectRepository = projectRepository;
        this.opportunityRepository = opportunityRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public List<ForecastDtos.ForecastResponse> list() {
        return forecastRepository.findAll().stream()
                .sorted((left, right) -> right.getCreatedAt().compareTo(left.getCreatedAt()))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ForecastDtos.ForecastResponse get(Long id) {
        return toResponse(find(id));
    }

    public ForecastDtos.ForecastResponse create(ForecastDtos.CreateForecastRequest request) {
        if (request.horizonEnd().isBefore(request.horizonStart())) {
            throw new BusinessRuleException("Horizon end must be on or after horizon start");
        }
        DemandForecast forecast = new DemandForecast();
        forecast.setName(request.name().trim());
        forecast.setHorizonStart(request.horizonStart());
        forecast.setHorizonEnd(request.horizonEnd());
        forecast.setStatus("DRAFT");
        if (request.departmentId() != null) {
            forecast.setDepartment(departmentRepository.findById(request.departmentId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Department", request.departmentId())));
        }
        forecast = forecastRepository.save(forecast);

        if (request.lines() != null) {
            for (ForecastDtos.LineRequest lineRequest : request.lines()) {
                ForecastLine line = new ForecastLine();
                line.setForecast(forecast);
                line.setPeriodStart(lineRequest.periodStart());
                line.setPeriodEnd(lineRequest.periodEnd());
                line.setRequiredHeadcount(lineRequest.requiredHeadcount());
                line.setNotes(lineRequest.notes());
                if (lineRequest.jobTitleId() != null) {
                    line.setJobTitle(jobTitleRepository.findById(lineRequest.jobTitleId())
                            .orElseThrow(() -> ResourceNotFoundException.of("JobTitle", lineRequest.jobTitleId())));
                }
                if (lineRequest.skillId() != null) {
                    line.setSkill(skillRepository.findById(lineRequest.skillId())
                            .orElseThrow(() -> ResourceNotFoundException.of("Skill", lineRequest.skillId())));
                }
                if (lineRequest.requiredLevelId() != null) {
                    line.setRequiredLevel(levelRepository.findById(lineRequest.requiredLevelId())
                            .orElseThrow(() -> ResourceNotFoundException.of("SkillLevel", lineRequest.requiredLevelId())));
                }
                lineRepository.save(line);
            }
        }
        return toResponse(forecast);
    }

    public ForecastDtos.ForecastResponse updateStatus(Long id, String status) {
        DemandForecast forecast = find(id);
        forecast.setStatus(status.toUpperCase());
        return toResponse(forecastRepository.save(forecast));
    }

    @Transactional(readOnly = true)
    public List<ForecastDtos.CapacityResponse> capacity(LocalDate date) {
        return capacityRepository.findBySnapshotDateOrderByDepartmentNameAsc(date).stream()
                .map(this::toCapacity)
                .toList();
    }

    public List<ForecastDtos.CapacityResponse> generateCapacity(LocalDate date) {
        String sql = """
                SELECT d.id AS department_id,
                       d.name AS department_name,
                       (SELECT COUNT(*) FROM employees e
                        WHERE e.department_id = d.id AND e.employment_status = 'ACTIVE') AS headcount,
                       COALESCE((SELECT SUM(a.allocation_percent)
                                 FROM allocations a
                                 JOIN employees e2 ON e2.id = a.employee_id
                                 WHERE e2.department_id = d.id
                                   AND a.status IN ('PLANNED', 'ACTIVE')
                                   AND a.start_date <= ?
                                   AND (a.end_date IS NULL OR a.end_date >= ?)), 0) AS allocated_percent
                FROM departments d
                ORDER BY d.name
                """;

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(sql, date, date);
        List<CapacitySnapshot> existing = capacityRepository.findBySnapshotDate(date);

        for (Map<String, Object> row : rows) {
            Long departmentId = ((Number) row.get("department_id")).longValue();
            int headcount = ((Number) row.get("headcount")).intValue();
            BigDecimal allocatedPercent = new BigDecimal(row.get("allocated_percent").toString());
            BigDecimal availableHours = BigDecimal.valueOf(headcount).multiply(BigDecimal.valueOf(160));
            BigDecimal allocatedHours = allocatedPercent
                    .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(160))
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal utilization = headcount == 0
                    ? BigDecimal.ZERO
                    : allocatedPercent.divide(BigDecimal.valueOf(headcount), 2, RoundingMode.HALF_UP);

            CapacitySnapshot snapshot = existing.stream()
                    .filter(item -> item.getDepartment() != null
                            && item.getDepartment().getId().equals(departmentId)
                            && item.getJobTitle() == null)
                    .findFirst()
                    .orElseGet(CapacitySnapshot::new);
            snapshot.setSnapshotDate(date);
            snapshot.setDepartment(departmentRepository.findById(departmentId).orElse(null));
            snapshot.setJobTitle(null);
            snapshot.setHeadcount(headcount);
            snapshot.setAvailableHours(availableHours);
            snapshot.setAllocatedHours(allocatedHours);
            snapshot.setUtilizationPercent(utilization);
            capacityRepository.save(snapshot);
        }

        return capacity(date);
    }

    @Transactional(readOnly = true)
    public List<ForecastDtos.AllocationResponse> allocations(Long employeeId) {
        List<Allocation> allocations = employeeId == null
                ? allocationRepository.findAllByOrderByStartDateDesc()
                : allocationRepository.findByEmployeeIdOrderByStartDateDesc(employeeId);
        return allocations.stream().map(this::toAllocation).toList();
    }

    public ForecastDtos.AllocationResponse createAllocation(ForecastDtos.CreateAllocationRequest request) {
        if (request.endDate() != null && request.endDate().isBefore(request.startDate())) {
            throw new BusinessRuleException("End date must be on or after start date");
        }
        Allocation allocation = new Allocation();
        allocation.setEmployee(employeeRepository.findById(request.employeeId())
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", request.employeeId())));
        allocation.setStartDate(request.startDate());
        allocation.setEndDate(request.endDate());
        allocation.setAllocationPercent(request.allocationPercent());
        allocation.setStatus(request.status() == null ? "PLANNED" : request.status().toUpperCase());
        if (request.projectId() != null) {
            allocation.setProject(projectRepository.findById(request.projectId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Project", request.projectId())));
        }
        if (request.opportunityId() != null) {
            allocation.setOpportunity(opportunityRepository.findById(request.opportunityId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Opportunity", request.opportunityId())));
        }
        return toAllocation(allocationRepository.save(allocation));
    }

    private DemandForecast find(Long id) {
        return forecastRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("DemandForecast", id));
    }

    private ForecastDtos.ForecastResponse toResponse(DemandForecast forecast) {
        Department department = forecast.getDepartment();
        List<ForecastDtos.LineResponse> lines = lineRepository
                .findByForecastIdOrderByPeriodStartAsc(forecast.getId()).stream()
                .map(line -> {
                    JobTitle jobTitle = line.getJobTitle();
                    Skill skill = line.getSkill();
                    SkillLevel level = line.getRequiredLevel();
                    return new ForecastDtos.LineResponse(
                            line.getId(),
                            jobTitle == null ? null : jobTitle.getId(),
                            jobTitle == null ? null : jobTitle.getTitle(),
                            skill == null ? null : skill.getId(),
                            skill == null ? null : skill.getName(),
                            line.getPeriodStart(),
                            line.getPeriodEnd(),
                            line.getRequiredHeadcount(),
                            level == null ? null : level.getId(),
                            level == null ? null : level.getName(),
                            line.getNotes()
                    );
                })
                .toList();
        return new ForecastDtos.ForecastResponse(
                forecast.getId(),
                forecast.getName(),
                department == null ? null : department.getId(),
                department == null ? null : department.getName(),
                forecast.getHorizonStart(),
                forecast.getHorizonEnd(),
                forecast.getStatus(),
                forecast.getCreatedAt(),
                lines
        );
    }

    private ForecastDtos.CapacityResponse toCapacity(CapacitySnapshot snapshot) {
        Department department = snapshot.getDepartment();
        JobTitle jobTitle = snapshot.getJobTitle();
        return new ForecastDtos.CapacityResponse(
                snapshot.getId(),
                snapshot.getSnapshotDate(),
                department == null ? null : department.getId(),
                department == null ? null : department.getName(),
                jobTitle == null ? null : jobTitle.getId(),
                jobTitle == null ? null : jobTitle.getTitle(),
                snapshot.getHeadcount(),
                snapshot.getAvailableHours(),
                snapshot.getAllocatedHours(),
                snapshot.getUtilizationPercent()
        );
    }

    private ForecastDtos.AllocationResponse toAllocation(Allocation allocation) {
        Project project = allocation.getProject();
        Opportunity opportunity = allocation.getOpportunity();
        return new ForecastDtos.AllocationResponse(
                allocation.getId(),
                allocation.getEmployee().getId(),
                allocation.getEmployee().getFullName(),
                project == null ? null : project.getId(),
                project == null ? null : project.getName(),
                opportunity == null ? null : opportunity.getId(),
                opportunity == null ? null : opportunity.getTitle(),
                allocation.getStartDate(),
                allocation.getEndDate(),
                allocation.getAllocationPercent(),
                allocation.getStatus()
        );
    }
}
