package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.TaxonomyDtos;
import com.marveltech.staff_backend.service.TaxonomyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/skills")
public class SkillController {

    private final TaxonomyService taxonomyService;

    public SkillController(TaxonomyService taxonomyService) {
        this.taxonomyService = taxonomyService;
    }

    @GetMapping
    public List<TaxonomyDtos.SkillResponse> list(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "false") boolean activeOnly) {
        return taxonomyService.skills(categoryId, activeOnly);
    }

    @PostMapping
    public ResponseEntity<TaxonomyDtos.SkillResponse> create(@Valid @RequestBody TaxonomyDtos.SkillRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taxonomyService.createSkill(request));
    }

    @PutMapping("/{id}")
    public TaxonomyDtos.SkillResponse update(@PathVariable Long id,
                                             @Valid @RequestBody TaxonomyDtos.SkillRequest request) {
        return taxonomyService.updateSkill(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        taxonomyService.deleteSkill(id);
        return ResponseEntity.noContent().build();
    }
}
