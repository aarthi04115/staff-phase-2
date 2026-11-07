package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.Employee;
import com.marveltech.staff_backend.domain.Salary;
import com.marveltech.staff_backend.dto.ProjectDtos;
import com.marveltech.staff_backend.exception.BusinessRuleException;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.EmployeeRepository;
import com.marveltech.staff_backend.repository.SalaryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class SalaryService {

    private final SalaryRepository salaryRepository;
    private final EmployeeRepository employeeRepository;

    public SalaryService(SalaryRepository salaryRepository, EmployeeRepository employeeRepository) {
        this.salaryRepository = salaryRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional(readOnly = true)
    public List<ProjectDtos.SalaryResponse> list(Long employeeId) {
        List<Salary> salaries = employeeId == null
                ? salaryRepository.findAllByOrderByFromDateDesc()
                : salaryRepository.findByEmployeeIdOrderByFromDateDesc(employeeId);
        return salaries.stream().map(this::toResponse).toList();
    }

    public ProjectDtos.SalaryResponse create(Long employeeId, ProjectDtos.SalaryRequest request) {
        if (request.toDate().isBefore(request.fromDate())) {
            throw new BusinessRuleException("To date must be on or after from date");
        }
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", employeeId));
        Salary salary = new Salary();
        salary.setEmployee(employee);
        salary.setAmount(request.amount());
        salary.setFromDate(request.fromDate());
        salary.setToDate(request.toDate());
        return toResponse(salaryRepository.save(salary));
    }

    public void delete(Long id) {
        Salary salary = salaryRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Salary", id));
        salaryRepository.delete(salary);
    }

    private ProjectDtos.SalaryResponse toResponse(Salary salary) {
        return new ProjectDtos.SalaryResponse(
                salary.getId(),
                salary.getEmployee().getId(),
                salary.getEmployee().getFullName(),
                salary.getAmount(),
                salary.getFromDate(),
                salary.getToDate()
        );
    }
}
