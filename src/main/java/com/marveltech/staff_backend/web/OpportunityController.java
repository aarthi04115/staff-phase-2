package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.dto.OpportunityDtos;
import com.marveltech.staff_backend.service.OpportunityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class OpportunityController {

    private final OpportunityService opportunityService;

    public OpportunityController(OpportunityService opportunityService) {
        this.opportunityService = opportunityService;
    }

    @GetMapping("/opportunities")
    public List<OpportunityDtos.OpportunityResponse> list(@RequestParam(required = false) String status) {
        return opportunityService.list(status);
    }

    @GetMapping("/opportunities/{id}")
    public OpportunityDtos.OpportunityResponse get(@PathVariable Long id) {
        return opportunityService.get(id);
    }

    @PostMapping("/opportunities")
    public ResponseEntity<OpportunityDtos.OpportunityResponse> create(
            @Valid @RequestBody OpportunityDtos.CreateOpportunityRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(opportunityService.create(request));
    }

    @PostMapping("/opportunities/{id}/match")
    public List<OpportunityDtos.MatchResponse> match(@PathVariable Long id) {
        return opportunityService.match(id);
    }

    @GetMapping("/opportunities/{id}/matches")
    public List<OpportunityDtos.MatchResponse> matches(@PathVariable Long id) {
        return opportunityService.matches(id);
    }

    @PatchMapping("/opportunity-matches/{id}/status")
    public OpportunityDtos.MatchResponse updateMatchStatus(
            @PathVariable Long id,
            @Valid @RequestBody OpportunityDtos.UpdateMatchStatusRequest request) {
        return opportunityService.updateMatchStatus(id, request.status());
    }

    @PostMapping("/employees/{employeeId}/skill-gap")
    public OpportunityDtos.GapResponse analyzeGap(@PathVariable Long employeeId,
                                                  @RequestParam Long targetJobTitleId) {
        return opportunityService.analyzeGap(employeeId, targetJobTitleId);
    }

    @GetMapping("/employees/{employeeId}/skill-gap")
    public List<OpportunityDtos.GapResponse> gapHistory(@PathVariable Long employeeId) {
        return opportunityService.gapHistory(employeeId);
    }
}
