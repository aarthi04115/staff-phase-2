package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.TaxonomyDtos;
import com.marveltech.staff_backend.service.TaxonomyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/skill-levels")
public class SkillLevelController {

    private final TaxonomyService taxonomyService;

    public SkillLevelController(TaxonomyService taxonomyService) {
        this.taxonomyService = taxonomyService;
    }

    @GetMapping
    public List<TaxonomyDtos.LevelResponse> list() {
        return taxonomyService.levels();
    }

    @PostMapping
    public ResponseEntity<TaxonomyDtos.LevelResponse> create(@Valid @RequestBody TaxonomyDtos.LevelRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taxonomyService.createLevel(request));
    }

    @PutMapping("/{id}")
    public TaxonomyDtos.LevelResponse update(@PathVariable Long id,
                                             @Valid @RequestBody TaxonomyDtos.LevelRequest request) {
        return taxonomyService.updateLevel(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        taxonomyService.deleteLevel(id);
        return ResponseEntity.noContent().build();
    }
}
