package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.service.EmployeeCertificationService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employees/{employeeId}/certifications")
public class EmployeeCertificationController {

    private final EmployeeCertificationService certificationService;

    public EmployeeCertificationController(EmployeeCertificationService certificationService) {
        this.certificationService = certificationService;
    }

    @GetMapping
    public List<EmployeeCertificationService.CertificationResponse> list(@PathVariable Long employeeId) {
        return certificationService.listForEmployee(employeeId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EmployeeCertificationService.CertificationResponse create(
            @PathVariable Long employeeId,
            @RequestBody EmployeeCertificationService.CertificationRequest request) {
        return certificationService.create(employeeId, request);
    }

    @DeleteMapping("/{certId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long employeeId, @PathVariable Long certId) {
        certificationService.delete(employeeId, certId);
    }
}
