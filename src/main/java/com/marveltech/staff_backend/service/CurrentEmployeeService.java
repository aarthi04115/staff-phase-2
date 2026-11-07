package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.Employee;
import com.marveltech.staff_backend.dto.EmployeeDtos;
import com.marveltech.staff_backend.repository.EmployeeRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class CurrentEmployeeService {

    private final EmployeeRepository employeeRepository;
    private final EmployeeService employeeService;
    private final long demoEmployeeId;

    public CurrentEmployeeService(EmployeeRepository employeeRepository,
                                  EmployeeService employeeService,
                                  @Value("${staff.demo.employee-id:1}") long demoEmployeeId) {
        this.employeeRepository = employeeRepository;
        this.employeeService = employeeService;
        this.demoEmployeeId = demoEmployeeId;
    }

    public Optional<EmployeeDtos.Response> currentEmployee(Authentication authentication) {
        if (!hasRole(authentication, "EMPLOYEE")) return Optional.empty();
        return resolveEmployee(authentication).map(employee -> employeeService.get(employee.getId()));
    }

    public void assertCanAccess(Authentication authentication, Long employeeId) {
        if (hasRole(authentication, "ADMIN") || hasRole(authentication, "MANAGER")) return;
        if (hasRole(authentication, "EMPLOYEE")
                && resolveEmployee(authentication).map(employee -> employee.getId().equals(employeeId)).orElse(false)) return;
        throw new AccessDeniedException("Employees can only access their own profile.");
    }

    public boolean hasRole(Authentication authentication, String role) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_" + role));
    }

    private Optional<Employee> resolveEmployee(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return Optional.empty();
        String username = authentication.getName();
        Optional<Employee> byEmail = employeeRepository.findByEmailIgnoreCase(username);
        if (byEmail.isPresent()) return byEmail;
        if ("employee".equalsIgnoreCase(username)) return employeeRepository.findById(demoEmployeeId);
        return Optional.empty();
    }
}
