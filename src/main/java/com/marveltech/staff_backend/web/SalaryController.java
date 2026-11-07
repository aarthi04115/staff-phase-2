package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.ProjectDtos;
import com.marveltech.staff_backend.service.SalaryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class SalaryController {

    private final SalaryService salaryService;

    public SalaryController(SalaryService salaryService) {
        this.salaryService = salaryService;
    }

    @GetMapping("/salaries")
    public List<ProjectDtos.SalaryResponse> list(@RequestParam(required = false) Long employeeId) {
        return salaryService.list(employeeId);
    }

    @GetMapping("/employees/{employeeId}/salaries")
    public List<ProjectDtos.SalaryResponse> listForEmployee(@PathVariable Long employeeId) {
        return salaryService.list(employeeId);
    }

    @PostMapping("/employees/{employeeId}/salaries")
    public ResponseEntity<ProjectDtos.SalaryResponse> create(
            @PathVariable Long employeeId,
            @Valid @RequestBody ProjectDtos.SalaryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(salaryService.create(employeeId, request));
    }

    @DeleteMapping("/salaries/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        salaryService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
