package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.TaxonomyDtos;
import com.marveltech.staff_backend.service.TaxonomyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/job-requirements")
public class JobRequirementController {

    private final TaxonomyService taxonomyService;

    public JobRequirementController(TaxonomyService taxonomyService) {
        this.taxonomyService = taxonomyService;
    }

    @GetMapping
    public List<TaxonomyDtos.RequirementResponse> list(@RequestParam(required = false) Long jobTitleId) {
        return taxonomyService.requirements(jobTitleId);
    }

    @PostMapping
    public ResponseEntity<TaxonomyDtos.RequirementResponse> create(
            @Valid @RequestBody TaxonomyDtos.RequirementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taxonomyService.addRequirement(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        taxonomyService.deleteRequirement(id);
        return ResponseEntity.noContent().build();
    }
}
