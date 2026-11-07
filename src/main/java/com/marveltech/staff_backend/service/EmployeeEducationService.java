package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.Employee;
import com.marveltech.staff_backend.domain.EmployeeEducation;
import com.marveltech.staff_backend.dto.EmployeeEducationDtos;
import com.marveltech.staff_backend.exception.ResourceNotFoundException;
import com.marveltech.staff_backend.repository.EmployeeEducationRepository;
import com.marveltech.staff_backend.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@Transactional
public class EmployeeEducationService {

    private final EmployeeEducationRepository educationRepository;
    private final EmployeeRepository employeeRepository;

    public EmployeeEducationService(EmployeeEducationRepository educationRepository,
                                    EmployeeRepository employeeRepository) {
        this.educationRepository = educationRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional(readOnly = true)
    public List<EmployeeEducationDtos.Response> listForEmployee(Long employeeId) {
        requireEmployee(employeeId);
        return educationRepository.findByEmployeeIdOrderByGraduationYearDescDegreeAsc(employeeId)
                .stream().map(this::toResponse).toList();
    }

    public EmployeeEducationDtos.Response create(Long employeeId, EmployeeEducationDtos.Request request) {
        EmployeeEducation education = new EmployeeEducation();
        education.setEmployee(requireEmployee(employeeId));
        apply(education, request);
        return toResponse(educationRepository.save(education));
    }

    public EmployeeEducationDtos.Response update(Long employeeId, Long educationId,
                                                  EmployeeEducationDtos.Request request) {
        EmployeeEducation education = find(employeeId, educationId);
        apply(education, request);
        return toResponse(educationRepository.save(education));
    }

    public void delete(Long employeeId, Long educationId) {
        educationRepository.delete(find(employeeId, educationId));
    }

    private EmployeeEducation find(Long employeeId, Long educationId) {
        return educationRepository.findByIdAndEmployeeId(educationId, employeeId)
                .orElseThrow(() -> ResourceNotFoundException.of("EmployeeEducation", educationId));
    }

    private Employee requireEmployee(Long employeeId) {
        return employeeRepository.findById(employeeId)
                .orElseThrow(() -> ResourceNotFoundException.of("Employee", employeeId));
    }

    private void apply(EmployeeEducation education, EmployeeEducationDtos.Request request) {
        education.setDegree(request.degree().trim());
        education.setSpecialization(StringUtils.hasText(request.specialization())
                ? request.specialization().trim() : null);
        education.setInstitution(request.institution().trim());
        education.setGraduationYear(request.graduationYear());
    }

    private EmployeeEducationDtos.Response toResponse(EmployeeEducation education) {
        return new EmployeeEducationDtos.Response(
                education.getId(),
                education.getEmployee().getId(),
                education.getDegree(),
                education.getSpecialization(),
                education.getInstitution(),
                education.getGraduationYear()
        );
    }
}
