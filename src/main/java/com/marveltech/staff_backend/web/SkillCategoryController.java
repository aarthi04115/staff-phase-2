package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.TaxonomyDtos;
import com.marveltech.staff_backend.service.TaxonomyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/skill-categories")
public class SkillCategoryController {

    private final TaxonomyService taxonomyService;

    public SkillCategoryController(TaxonomyService taxonomyService) {
        this.taxonomyService = taxonomyService;
    }

    @GetMapping
    public List<TaxonomyDtos.CategoryResponse> list() {
        return taxonomyService.categories();
    }

    @PostMapping
    public ResponseEntity<TaxonomyDtos.CategoryResponse> create(
            @Valid @RequestBody TaxonomyDtos.CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taxonomyService.createCategory(request));
    }

    @PutMapping("/{id}")
    public TaxonomyDtos.CategoryResponse update(@PathVariable Long id,
                                                @Valid @RequestBody TaxonomyDtos.CategoryRequest request) {
        return taxonomyService.updateCategory(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        taxonomyService.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }
}
