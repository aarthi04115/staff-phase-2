package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.Company;
import com.marveltech.staff_backend.domain.Department;
import com.marveltech.staff_backend.dto.OrgDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.CompanyRepository;
import com.marveltech.staff_backend.repository.DepartmentRepository;
import com.marveltech.staff_backend.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final CompanyRepository companyRepository;
    private final EmployeeRepository employeeRepository;

    public DepartmentService(DepartmentRepository departmentRepository,
                             CompanyRepository companyRepository,
                             EmployeeRepository employeeRepository) {
        this.departmentRepository = departmentRepository;
        this.companyRepository = companyRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional(readOnly = true)
    public List<OrgDtos.DepartmentResponse> list() {
        return departmentRepository.findAllByOrderByNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    public OrgDtos.DepartmentResponse create(OrgDtos.DepartmentRequest request) {
        if (departmentRepository.existsByNameIgnoreCase(request.name())) {
            throw new BusinessRuleException("A department with this name already exists");
        }
        Company company = companyRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new BusinessRuleException("No company configured"));
        Department department = new Department();
        department.setCompany(company);
        department.setName(request.name().trim());
        department.setDescription(request.description());
        return toResponse(departmentRepository.save(department));
    }

    public OrgDtos.DepartmentResponse update(Long id, OrgDtos.DepartmentRequest request) {
        Department department = find(id);
        department.setName(request.name().trim());
        department.setDescription(request.description());
        return toResponse(departmentRepository.save(department));
    }

    public void delete(Long id) {
        Department department = find(id);
        if (employeeRepository.countByDepartmentId(id) > 0) {
            throw new BusinessRuleException("Cannot delete a department that still has employees");
        }
        departmentRepository.delete(department);
    }

    private Department find(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Department", id));
    }

    private OrgDtos.DepartmentResponse toResponse(Department department) {
        return new OrgDtos.DepartmentResponse(
                department.getId(),
                department.getName(),
                department.getDescription(),
                employeeRepository.countByDepartmentId(department.getId())
        );
    }
}
