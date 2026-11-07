package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.EmployeeDtos;
import com.marveltech.staff_backend.service.CurrentEmployeeService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class CurrentUserController {

    private final CurrentEmployeeService currentEmployeeService;

    public CurrentUserController(CurrentEmployeeService currentEmployeeService) {
        this.currentEmployeeService = currentEmployeeService;
    }

    @GetMapping("/api/me")
    public CurrentUserResponse currentUser(Authentication authentication) {
        List<String> roles = authentication.getAuthorities().stream()
                .map(authority -> authority.getAuthority())
                .sorted()
                .toList();
        EmployeeDtos.Response employee = currentEmployeeService.currentEmployee(authentication).orElse(null);
        return new CurrentUserResponse(authentication.getName(), roles, employee);
    }

    public record CurrentUserResponse(String username, List<String> roles, EmployeeDtos.Response employee) { }
}
