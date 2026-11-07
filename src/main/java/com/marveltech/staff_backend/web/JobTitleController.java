package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.OrgDtos;
import com.marveltech.staff_backend.service.JobTitleService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/job-titles")
public class JobTitleController {

    private final JobTitleService jobTitleService;

    public JobTitleController(JobTitleService jobTitleService) {
        this.jobTitleService = jobTitleService;
    }

    @GetMapping
    public List<OrgDtos.JobTitleResponse> list() {
        return jobTitleService.list();
    }

    @PostMapping
    public ResponseEntity<OrgDtos.JobTitleResponse> create(@Valid @RequestBody OrgDtos.JobTitleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(jobTitleService.create(request));
    }

    @PutMapping("/{id}")
    public OrgDtos.JobTitleResponse update(@PathVariable Long id,
                                           @Valid @RequestBody OrgDtos.JobTitleRequest request) {
        return jobTitleService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        jobTitleService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
