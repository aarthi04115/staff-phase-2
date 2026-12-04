package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.Employee;
import com.marveltech.staff_backend.domain.EmployeeCertification;
import com.marveltech.staff_backend.repository.EmployeeCertificationRepository;
import com.marveltech.staff_backend.repository.EmployeeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmployeeCertificationServiceTest {

    @Test
    void computesCertificationStatusesAccurately() {
        LocalDate today = LocalDate.of(2026, 12, 4);
        assertEquals("ACTIVE", EmployeeCertificationService.computeStatus(null, today));
        assertEquals("EXPIRED", EmployeeCertificationService.computeStatus(today.minusDays(1), today));
        assertEquals("EXPIRING_SOON", EmployeeCertificationService.computeStatus(today.plusDays(15), today));
        assertEquals("ACTIVE", EmployeeCertificationService.computeStatus(today.plusDays(60), today));
    }

    @Test
    void rejectsExpiryBeforeIssuedDate() {
        EmployeeCertificationRepository certRepo = mock(EmployeeCertificationRepository.class);
        EmployeeRepository empRepo = mock(EmployeeRepository.class);
        EmployeeCertificationService service = new EmployeeCertificationService(certRepo, empRepo);

        EmployeeCertificationService.CertificationRequest req = new EmployeeCertificationService.CertificationRequest(
                "AWS SAA", "Amazon", LocalDate.of(2026, 5, 1), LocalDate.of(2026, 4, 1), "REF-1"
        );
        assertThrows(ResponseStatusException.class, () -> service.create(1L, req));
    }

    @Test
    void createsAndListsMultipleCertifications() {
        EmployeeCertificationRepository certRepo = mock(EmployeeCertificationRepository.class);
        EmployeeRepository empRepo = mock(EmployeeRepository.class);
        Employee emp = new Employee();
        emp.setId(1L);
        when(empRepo.findById(1L)).thenReturn(Optional.of(emp));
        when(certRepo.save(any())).thenAnswer(inv -> {
            EmployeeCertification c = inv.getArgument(0);
            c.setId(10L);
            return c;
        });

        EmployeeCertificationService service = new EmployeeCertificationService(certRepo, empRepo);
        EmployeeCertificationService.CertificationResponse saved = service.create(1L,
                new EmployeeCertificationService.CertificationRequest(
                        "CKA", "CNCF", LocalDate.now().minusMonths(6), LocalDate.now().plusMonths(18), "CKA-123"));
        assertEquals("CKA", saved.certificationName());
        assertEquals("ACTIVE", saved.status());

        when(certRepo.findByEmployeeIdOrderByExpiryDateAscIssuedDateDesc(1L)).thenReturn(List.of());
        assertNotNull(service.listForEmployee(1L));
    }
}
