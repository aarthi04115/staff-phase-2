package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.EmployeeDtos;
import com.marveltech.staff_backend.dto.ProjectDtos;
import com.marveltech.staff_backend.service.CurrentEmployeeService;
import com.marveltech.staff_backend.service.EmployeeService;
import com.marveltech.staff_backend.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService employeeService;
    private final ProjectService projectService;
    private final CurrentEmployeeService currentEmployeeService;

    public EmployeeController(EmployeeService employeeService,
                              ProjectService projectService,
                              CurrentEmployeeService currentEmployeeService) {
        this.employeeService = employeeService;
        this.projectService = projectService;
        this.currentEmployeeService = currentEmployeeService;
    }

    @GetMapping
    public Page<EmployeeDtos.Response> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String status,
            @PageableDefault(size = 20, sort = "lastName", direction = Sort.Direction.ASC) Pageable pageable) {
        return employeeService.list(search, departmentId, status, pageable);
    }

    @GetMapping("/{id}")
    public EmployeeDtos.Response get(@PathVariable Long id, Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, id);
        return employeeService.get(id);
    }

    @GetMapping("/{id}/projects")
    public List<ProjectDtos.EmployeeAssignmentResponse> projects(@PathVariable Long id,
                                                                 Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, id);
        return projectService.assignmentsForEmployee(id);
    }

    @PostMapping
    public ResponseEntity<EmployeeDtos.Response> create(@Valid @RequestBody EmployeeDtos.Request request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(employeeService.create(request));
    }

    @PutMapping("/{id}")
    public EmployeeDtos.Response update(@PathVariable Long id, @Valid @RequestBody EmployeeDtos.Request request) {
        return employeeService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public EmployeeDtos.Response updateStatus(@PathVariable Long id,
                                              @Valid @RequestBody EmployeeDtos.StatusRequest request) {
        return employeeService.updateStatus(id, request.status());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        employeeService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
