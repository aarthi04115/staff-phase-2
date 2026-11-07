package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.Employee;
import com.marveltech.staff_backend.domain.EmployeeSkill;
import com.marveltech.staff_backend.domain.Skill;
import com.marveltech.staff_backend.domain.SkillLevel;
import com.marveltech.staff_backend.dto.SkillDtos;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.EmployeeRepository;
import com.marveltech.staff_backend.repository.EmployeeSkillRepository;
import com.marveltech.staff_backend.repository.SkillLevelRepository;
import com.marveltech.staff_backend.repository.SkillRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class EmployeeSkillService {

    private final EmployeeSkillRepository employeeSkillRepository;
    private final EmployeeRepository employeeRepository;
    private final SkillRepository skillRepository;
    private final SkillLevelRepository levelRepository;

    public EmployeeSkillService(EmployeeSkillRepository employeeSkillRepository,
                                EmployeeRepository employeeRepository,
                                SkillRepository skillRepository,
                                SkillLevelRepository levelRepository) {
        this.employeeSkillRepository = employeeSkillRepository;
        this.employeeRepository = employeeRepository;
        this.skillRepository = skillRepository;
        this.levelRepository = levelRepository;
    }

    @Transactional(readOnly = true)
    public List<SkillDtos.EmployeeSkillResponse> listForEmployee(Long employeeId) {
        return employeeSkillRepository.findByEmployeeIdOrderBySkillNameAsc(employeeId).stream()
                .map(this::toResponse)
                .toList();
    }

    public SkillDtos.EmployeeSkillResponse upsert(Long employeeId, SkillDtos.EmployeeSkillRequest request) {
        Employee employee = employee(employeeId);
        Skill skill = skillRepository.findById(request.skillId())
                .orElseThrow(() -> ResourceNotFoundException.of("Skill", request.skillId()));
        SkillLevel level = levelRepository.findById(request.levelId())
                .orElseThrow(() -> ResourceNotFoundException.of("SkillLevel", request.levelId()));

        EmployeeSkill employeeSkill = employeeSkillRepository
                .findByEmployeeIdAndSkillIdAndAssessorType(employeeId, request.skillId(), "SELF")
                .orElseGet(EmployeeSkill::new);

        employeeSkill.setEmployee(employee);
        employeeSkill.setSkill(skill);
        employeeSkill.setSkillLevel(level);
        employeeSkill.setAssessorType("SELF");
        employeeSkill.setEvidenceNote(request.evidenceNote());
        employeeSkill.setLastAssessedDate(LocalDate.now());
        employeeSkill.setValidationStatus("PENDING");
        employeeSkill.setValidatedBy(null);
        employeeSkill.setValidatedAt(null);

        return toResponse(employeeSkillRepository.save(employeeSkill));
    }

    public SkillDtos.EmployeeSkillResponse validate(Long id, Long validatorEmployeeId) {
        EmployeeSkill employeeSkill = find(id);
        Employee validator = employee(validatorEmployeeId);
        employeeSkill.setValidationStatus("VALIDATED");
        employeeSkill.setValidatedBy(validator);
        employeeSkill.setValidatedAt(LocalDateTime.now());
        return toResponse(employeeSkillRepository.save(employeeSkill));
    }

    public SkillDtos.EmployeeSkillResponse reject(Long id, Long validatorEmployeeId) {
        EmployeeSkill employeeSkill = find(id);
        Employee validator = employee(validatorEmployeeId);
        employeeSkill.setValidationStatus("REJECTED");
        employeeSkill.setValidatedBy(validator);
        employeeSkill.setValidatedAt(LocalDateTime.now());
        return toResponse(employeeSkillRepository.save(employeeSkill));
    }

    @Transactional(readOnly = true)
    public List<SkillDtos.EmployeeSkillResponse> pending() {
        return employeeSkillRepository.findByValidationStatusOrderByUpdatedAtAsc("PENDING").stream()
                .map(this::toResponse)
                .toList();
    }

    private EmployeeSkill find(Long id) {
        return employeeSkillRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("EmployeeSkill", id));
    }

    private Employee employee(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", id));
    }

    private SkillDtos.EmployeeSkillResponse toResponse(EmployeeSkill employeeSkill) {
        Employee validator = employeeSkill.getValidatedBy();
        return new SkillDtos.EmployeeSkillResponse(
                employeeSkill.getId(),
                employeeSkill.getEmployee().getId(),
                employeeSkill.getEmployee().getFullName(),
                employeeSkill.getSkill().getId(),
                employeeSkill.getSkill().getName(),
                employeeSkill.getSkill().getCategory().getName(),
                employeeSkill.getSkillLevel().getId(),
                employeeSkill.getSkillLevel().getName(),
                employeeSkill.getSkillLevel().getScoreValue(),
                employeeSkill.getAssessorType(),
                employeeSkill.getValidationStatus(),
                validator == null ? null : validator.getId(),
                validator == null ? null : validator.getFullName(),
                employeeSkill.getLastAssessedDate(),
                employeeSkill.getEvidenceNote(),
                employeeSkill.getUpdatedAt()
        );
    }
}
