package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.*;
import com.marveltech.staff_backend.dto.ProjectDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectSkillRepository projectSkillRepository;
    private final EmployeeProjectRepository employeeProjectRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final SkillRepository skillRepository;
    private final SkillLevelRepository levelRepository;

    public ProjectService(ProjectRepository projectRepository,
                          ProjectSkillRepository projectSkillRepository,
                          EmployeeProjectRepository employeeProjectRepository,
                          EmployeeRepository employeeRepository,
                          DepartmentRepository departmentRepository,
                          SkillRepository skillRepository,
                          SkillLevelRepository levelRepository) {
        this.projectRepository = projectRepository;
        this.projectSkillRepository = projectSkillRepository;
        this.employeeProjectRepository = employeeProjectRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.skillRepository = skillRepository;
        this.levelRepository = levelRepository;
    }

    @Transactional(readOnly = true)
    public List<ProjectDtos.ProjectResponse> list(String status, Long departmentId) {
        List<Project> projects;
        if (status != null && !status.isBlank()) {
            projects = projectRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase());
        } else if (departmentId != null) {
            projects = projectRepository.findByDepartmentIdOrderByNameAsc(departmentId);
        } else {
            projects = projectRepository.findAllByOrderByNameAsc();
        }
        return projects.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ProjectDtos.ProjectResponse get(Long id) {
        return toResponse(find(id));
    }

    public ProjectDtos.ProjectResponse create(ProjectDtos.ProjectRequest request) {
        if (projectRepository.existsByNameIgnoreCase(request.name())) {
            throw new BusinessRuleException("A project with this name already exists");
        }
        Project project = new Project();
        apply(project, request);
        project = projectRepository.save(project);
        if (request.skills() != null) {
            replaceSkills(project, request.skills());
        }
        return toResponse(project);
    }

    public ProjectDtos.ProjectResponse update(Long id, ProjectDtos.ProjectRequest request) {
        Project project = find(id);
        apply(project, request);
        project = projectRepository.save(project);
        if (request.skills() != null) {
            replaceSkills(project, request.skills());
        }
        return toResponse(project);
    }

    public void delete(Long id) {
        projectRepository.delete(find(id));
    }

    public ProjectDtos.SkillResponse addSkill(Long projectId, ProjectDtos.SkillRequest request) {
        Project project = find(projectId);
        if (projectSkillRepository.existsByProjectIdAndSkillId(projectId, request.skillId())) {
            throw new BusinessRuleException("This skill is already required by the project");
        }
        ProjectSkill projectSkill = new ProjectSkill();
        projectSkill.setProject(project);
        projectSkill.setSkill(skill(request.skillId()));
        projectSkill.setRequiredLevel(level(request.requiredLevelId()));
        return toSkill(projectSkillRepository.save(projectSkill));
    }

    public void removeSkill(Long projectSkillId) {
        ProjectSkill projectSkill = projectSkillRepository.findById(projectSkillId)
                .orElseThrow(() -> ResourceNotFoundException.of("ProjectSkill", projectSkillId));
        projectSkillRepository.delete(projectSkill);
    }

    public ProjectDtos.MemberResponse assign(Long projectId, ProjectDtos.AssignRequest request) {
        Project project = find(projectId);
        Employee employee = employeeRepository.findById(request.employeeId())
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", request.employeeId()));
        if (employeeProjectRepository.findByEmployeeIdAndProjectId(request.employeeId(), projectId).isPresent()) {
            throw new BusinessRuleException("This employee is already assigned to the project");
        }
        if (request.endDate() != null && request.startDate() != null
                && request.endDate().isBefore(request.startDate())) {
            throw new BusinessRuleException("End date must be on or after start date");
        }
        EmployeeProject assignment = new EmployeeProject();
        assignment.setProject(project);
        assignment.setEmployee(employee);
        assignment.setRoleDescription(request.roleDescription());
        assignment.setAllocationPercent(request.allocationPercent());
        assignment.setStartDate(request.startDate());
        assignment.setEndDate(request.endDate());
        return toMember(employeeProjectRepository.save(assignment));
    }

    @Transactional(readOnly = true)
    public List<ProjectDtos.MemberResponse> members(Long projectId) {
        return employeeProjectRepository.findByProjectId(projectId).stream()
                .map(this::toMember)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProjectDtos.EmployeeAssignmentResponse> assignmentsForEmployee(Long employeeId) {
        return employeeProjectRepository.findByEmployeeId(employeeId).stream()
                .map(assignment -> {
                    Project project = assignment.getProject();
                    Department department = project.getDepartment();
                    return new ProjectDtos.EmployeeAssignmentResponse(
                            project.getId(),
                            project.getName(),
                            project.getStatus(),
                            department == null ? null : department.getName(),
                            assignment.getRoleDescription(),
                            assignment.getAllocationPercent(),
                            assignment.getStartDate(),
                            assignment.getEndDate()
                    );
                })
                .toList();
    }

    public void removeMember(Long memberId) {
        EmployeeProject assignment = employeeProjectRepository.findById(memberId)
                .orElseThrow(() -> ResourceNotFoundException.of("EmployeeProject", memberId));
        employeeProjectRepository.delete(assignment);
    }

    private void apply(Project project, ProjectDtos.ProjectRequest request) {
        project.setName(request.name().trim());
        project.setDescription(request.description());
        project.setStartDate(request.startDate());
        project.setEndDate(request.endDate());
        project.setStatus(request.status() == null ? "PLANNED" : request.status().toUpperCase());
        project.setDepartment(request.departmentId() == null ? null
                : departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> ResourceNotFoundException.of("Department", request.departmentId())));
    }

    private void replaceSkills(Project project, List<ProjectDtos.SkillRequest> skills) {
        projectSkillRepository.deleteByProjectId(project.getId());
        for (ProjectDtos.SkillRequest skillRequest : skills) {
            ProjectSkill projectSkill = new ProjectSkill();
            projectSkill.setProject(project);
            projectSkill.setSkill(skill(skillRequest.skillId()));
            projectSkill.setRequiredLevel(level(skillRequest.requiredLevelId()));
            projectSkillRepository.save(projectSkill);
        }
    }

    private Project find(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Project", id));
    }

    private Skill skill(Long id) {
        return skillRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Skill", id));
    }

    private SkillLevel level(Long id) {
        return levelRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("SkillLevel", id));
    }

    private ProjectDtos.ProjectResponse toResponse(Project project) {
        Department department = project.getDepartment();
        List<ProjectDtos.SkillResponse> skills = projectSkillRepository.findByProjectId(project.getId()).stream()
                .map(this::toSkill)
                .toList();
        long memberCount = employeeProjectRepository.findByProjectId(project.getId()).size();
        return new ProjectDtos.ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                department == null ? null : department.getId(),
                department == null ? null : department.getName(),
                project.getStartDate(),
                project.getEndDate(),
                project.getStatus(),
                memberCount,
                skills,
                project.getCreatedAt()
        );
    }

    private ProjectDtos.SkillResponse toSkill(ProjectSkill projectSkill) {
        return new ProjectDtos.SkillResponse(
                projectSkill.getId(),
                projectSkill.getSkill().getId(),
                projectSkill.getSkill().getName(),
                projectSkill.getRequiredLevel().getId(),
                projectSkill.getRequiredLevel().getName(),
                projectSkill.getRequiredLevel().getScoreValue()
        );
    }

    private ProjectDtos.MemberResponse toMember(EmployeeProject assignment) {
        return new ProjectDtos.MemberResponse(
                assignment.getId(),
                assignment.getEmployee().getId(),
                assignment.getEmployee().getFullName(),
                assignment.getRoleDescription(),
                assignment.getAllocationPercent(),
                assignment.getStartDate(),
                assignment.getEndDate()
        );
    }
}
