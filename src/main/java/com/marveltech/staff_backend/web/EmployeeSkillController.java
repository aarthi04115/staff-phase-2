package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.SkillDtos;
import com.marveltech.staff_backend.service.EmployeeSkillService;
import com.marveltech.staff_backend.service.CurrentEmployeeService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class EmployeeSkillController {

    private final EmployeeSkillService employeeSkillService;
    private final CurrentEmployeeService currentEmployeeService;

    public EmployeeSkillController(EmployeeSkillService employeeSkillService,
                                   CurrentEmployeeService currentEmployeeService) {
        this.employeeSkillService = employeeSkillService;
        this.currentEmployeeService = currentEmployeeService;
    }

    @GetMapping("/employees/{employeeId}/skills")
    public List<SkillDtos.EmployeeSkillResponse> listForEmployee(@PathVariable Long employeeId,
                                                                 Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, employeeId);
        return employeeSkillService.listForEmployee(employeeId);
    }

    @PutMapping("/employees/{employeeId}/skills")
    public SkillDtos.EmployeeSkillResponse upsert(@PathVariable Long employeeId,
                                                  @Valid @RequestBody SkillDtos.EmployeeSkillRequest request,
                                                  Authentication authentication) {
        currentEmployeeService.assertCanAccess(authentication, employeeId);
        return employeeSkillService.upsert(employeeId, request);
    }

    @GetMapping("/employee-skills/pending")
    public List<SkillDtos.EmployeeSkillResponse> pending() {
        return employeeSkillService.pending();
    }

    @PatchMapping("/employee-skills/{id}/validate")
    public SkillDtos.EmployeeSkillResponse validate(@PathVariable Long id,
                                                    @Valid @RequestBody SkillDtos.ValidationRequest request) {
        return employeeSkillService.validate(id, request.validatorEmployeeId());
    }

    @PatchMapping("/employee-skills/{id}/reject")
    public SkillDtos.EmployeeSkillResponse reject(@PathVariable Long id,
                                                  @Valid @RequestBody SkillDtos.ValidationRequest request) {
        return employeeSkillService.reject(id, request.validatorEmployeeId());
    }
}
