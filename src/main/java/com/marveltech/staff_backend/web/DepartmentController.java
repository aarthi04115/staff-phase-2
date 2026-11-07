package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.OrgDtos;
import com.marveltech.staff_backend.service.DepartmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    @GetMapping
    public List<OrgDtos.DepartmentResponse> list() {
        return departmentService.list();
    }

    @PostMapping
    public ResponseEntity<OrgDtos.DepartmentResponse> create(@Valid @RequestBody OrgDtos.DepartmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(departmentService.create(request));
    }

    @PutMapping("/{id}")
    public OrgDtos.DepartmentResponse update(@PathVariable Long id,
                                             @Valid @RequestBody OrgDtos.DepartmentRequest request) {
        return departmentService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        departmentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
