package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.Employee;
import com.marveltech.staff_backend.domain.EmployeeCertification;
import com.marveltech.staff_backend.repository.EmployeeCertificationRepository;
import com.marveltech.staff_backend.repository.EmployeeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class EmployeeCertificationService {

    public record CertificationRequest(
            String certificationName,
            String issuingOrganization,
            LocalDate issuedDate,
            LocalDate expiryDate,
            String credentialReference
    ) { }

    public record CertificationResponse(
            Long id,
            Long employeeId,
            String certificationName,
            String issuingOrganization,
            LocalDate issuedDate,
            LocalDate expiryDate,
            String credentialReference,
            String status
    ) { }

    private final EmployeeCertificationRepository certificationRepository;
    private final EmployeeRepository employeeRepository;

    public EmployeeCertificationService(
            EmployeeCertificationRepository certificationRepository,
            EmployeeRepository employeeRepository) {
        this.certificationRepository = certificationRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional(readOnly = true)
    public List<CertificationResponse> listForEmployee(Long employeeId) {
        return certificationRepository.findByEmployeeIdOrderByExpiryDateAscIssuedDateDesc(employeeId).stream()
                .map(c -> toResponse(c, LocalDate.now()))
                .toList();
    }

    @Transactional
    public CertificationResponse create(Long employeeId, CertificationRequest req) {
        if (req.certificationName() == null || req.certificationName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Certification name is required.");
        }
        if (req.issuingOrganization() == null || req.issuingOrganization().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Issuing organization is required.");
        }
        if (req.issuedDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Issued date is required.");
        }
        if (req.expiryDate() != null && req.expiryDate().isBefore(req.issuedDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expiry date cannot be before issued date.");
        }

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found."));

        EmployeeCertification cert = new EmployeeCertification();
        cert.setEmployee(employee);
        cert.setCertificationName(req.certificationName().trim());
        cert.setIssuingOrganization(req.issuingOrganization().trim());
        cert.setIssuedDate(req.issuedDate());
        cert.setExpiryDate(req.expiryDate());
        cert.setCredentialReference(req.credentialReference() != null ? req.credentialReference().trim() : null);

        return toResponse(certificationRepository.save(cert), LocalDate.now());
    }

    @Transactional
    public void delete(Long employeeId, Long certId) {
        EmployeeCertification cert = certificationRepository.findById(certId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Certification not found."));
        if (!cert.getEmployee().getId().equals(employeeId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Certification does not belong to employee.");
        }
        certificationRepository.delete(cert);
    }

    public static String computeStatus(LocalDate expiryDate, LocalDate today) {
        if (expiryDate == null) return "ACTIVE";
        if (expiryDate.isBefore(today)) return "EXPIRED";
        if (!expiryDate.isAfter(today.plusDays(30))) return "EXPIRING_SOON";
        return "ACTIVE";
    }

    private CertificationResponse toResponse(EmployeeCertification c, LocalDate today) {
        return new CertificationResponse(
                c.getId(),
                c.getEmployee().getId(),
                c.getCertificationName(),
                c.getIssuingOrganization(),
                c.getIssuedDate(),
                c.getExpiryDate(),
                c.getCredentialReference(),
                computeStatus(c.getExpiryDate(), today)
        );
    }
}
