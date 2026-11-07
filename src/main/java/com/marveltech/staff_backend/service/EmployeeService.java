package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.Department;
import com.marveltech.staff_backend.domain.Employee;
import com.marveltech.staff_backend.domain.JobTitle;
import com.marveltech.staff_backend.dto.EmployeeDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.DepartmentRepository;
import com.marveltech.staff_backend.repository.EmployeeRepository;
import com.marveltech.staff_backend.repository.JobTitleRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@Transactional
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final JobTitleRepository jobTitleRepository;

    public EmployeeService(EmployeeRepository employeeRepository,
                           DepartmentRepository departmentRepository,
                           JobTitleRepository jobTitleRepository) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.jobTitleRepository = jobTitleRepository;
    }

    @Transactional(readOnly = true)
    public Page<EmployeeDtos.Response> list(String search, Long departmentId, String status, Pageable pageable) {
        Specification<Employee> spec = (root, query, cb) -> cb.conjunction();

        if (StringUtils.hasText(search)) {
            String term = "%" + search.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("firstName")), term),
                    cb.like(cb.lower(root.get("lastName")), term),
                    cb.like(cb.lower(root.get("email")), term)
            ));
        }
        if (departmentId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("department").get("id"), departmentId));
        }
        if (StringUtils.hasText(status)) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("employmentStatus"), status));
        }

        return employeeRepository.findAll(spec, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public EmployeeDtos.Response get(Long id) {
        return toResponse(find(id));
    }

    public EmployeeDtos.Response create(EmployeeDtos.Request request) {
        if (employeeRepository.existsByEmailIgnoreCase(request.email())) {
            throw new BusinessRuleException("An employee with this email already exists");
        }
        Employee employee = new Employee();
        apply(employee, request);
        return toResponse(employeeRepository.save(employee));
    }

    public EmployeeDtos.Response update(Long id, EmployeeDtos.Request request) {
        Employee employee = find(id);
        employeeRepository.findByEmailIgnoreCase(request.email())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BusinessRuleException("An employee with this email already exists");
                });
        apply(employee, request);
        return toResponse(employeeRepository.save(employee));
    }

    public EmployeeDtos.Response updateStatus(Long id, String status) {
        Employee employee = find(id);
        employee.setEmploymentStatus(status.toUpperCase());
        return toResponse(employeeRepository.save(employee));
    }

    public void delete(Long id) {
        Employee employee = find(id);
        employeeRepository.delete(employee);
    }

    private Employee find(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", id));
    }

    private void apply(Employee employee, EmployeeDtos.Request request) {
        employee.setFirstName(request.firstName().trim());
        employee.setLastName(request.lastName().trim());
        employee.setEmail(request.email().trim().toLowerCase());
        employee.setPhone(request.phone());
        employee.setBirthDate(request.birthDate());
        employee.setGender(request.gender());
        employee.setHireDate(request.hireDate());
        employee.setEmploymentStatus(StringUtils.hasText(request.employmentStatus())
                ? request.employmentStatus().toUpperCase()
                : "ACTIVE");

        employee.setDepartment(request.departmentId() == null ? null : department(request.departmentId()));
        employee.setJobTitle(request.jobTitleId() == null ? null : jobTitle(request.jobTitleId()));
        employee.setManager(request.managerId() == null ? null : find(request.managerId()));
    }

    private Department department(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Department", id));
    }

    private JobTitle jobTitle(Long id) {
        return jobTitleRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("JobTitle", id));
    }

    private EmployeeDtos.Response toResponse(Employee employee) {
        Department department = employee.getDepartment();
        JobTitle jobTitle = employee.getJobTitle();
        Employee manager = employee.getManager();
        return new EmployeeDtos.Response(
                employee.getId(),
                employee.getSourceEmpNo(),
                employee.getFirstName(),
                employee.getLastName(),
                employee.getEmail(),
                employee.getPhone(),
                employee.getBirthDate(),
                employee.getGender(),
                employee.getHireDate(),
                employee.getEmploymentStatus(),
                department == null ? null : department.getId(),
                department == null ? null : department.getName(),
                jobTitle == null ? null : jobTitle.getId(),
                jobTitle == null ? null : jobTitle.getTitle(),
                manager == null ? null : manager.getId(),
                manager == null ? null : manager.getFullName(),
                employee.getCreatedAt()
        );
    }
}
