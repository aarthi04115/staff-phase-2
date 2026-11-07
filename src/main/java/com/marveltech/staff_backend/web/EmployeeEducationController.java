package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.EmployeeEducationDtos;
import com.marveltech.staff_backend.service.CurrentEmployeeService;
import com.marveltech.staff_backend.service.EmployeeEducationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employees/{employeeId}/education")
public class EmployeeEducationController {

    private final EmployeeEducationService educationService;
    private final CurrentEmployeeService currentEmployeeService;

    public EmployeeEducationController(EmployeeEducationService educationService,
                                       CurrentEmployeeService currentEmployeeService) {
        this.educationService = educationService;
        this.currentEmployeeService = currentEmployeeService;
    }

    @GetMapping
    public List<EmployeeEducationDtos.Response> list(@PathVariable Long employeeId,
                                                     Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, employeeId);
        return educationService.listForEmployee(employeeId);
    }

    @PostMapping
    public ResponseEntity<EmployeeEducationDtos.Response> create(@PathVariable Long employeeId,
                                                                  @Valid @RequestBody EmployeeEducationDtos.Request request,
                                                                  Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, employeeId);
        return ResponseEntity.status(HttpStatus.CREATED).body(educationService.create(employeeId, request));
    }

    @PutMapping("/{educationId}")
    public EmployeeEducationDtos.Response update(@PathVariable Long employeeId,
                                                 @PathVariable Long educationId,
                                                 @Valid @RequestBody EmployeeEducationDtos.Request request,
                                                 Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, employeeId);
        return educationService.update(employeeId, educationId, request);
    }

    @DeleteMapping("/{educationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long employeeId, @PathVariable Long educationId,
                       Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, employeeId);
        educationService.delete(employeeId, educationId);
    }
}
