package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.service.AIService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
public class AIController {

    private final AIService aiService;

    public AIController(AIService aiService) {
        this.aiService = aiService;
    }

    /**
     * AI Feature 1: Extract skills from unstructured resume text.
     */
    @PostMapping("/skills/extract")
    public ResponseEntity<Map<String, Object>> extractSkills(@RequestBody Map<String, Object> payload) {
        Long employeeId = payload.get("employeeId") != null ? Long.valueOf(payload.get("employeeId").toString()) : 1L;
        String text = payload.get("text") != null ? payload.get("text").toString() : "";
        return ResponseEntity.ok(aiService.extractSkillsFromText(employeeId, text));
    }

    /**
     * AI Feature 4: Explainable opportunity candidate match rationale.
     */
    @GetMapping("/opportunities/{opportunityId}/candidates/{employeeId}/rationale")
    public ResponseEntity<Map<String, Object>> getOpportunityRationale(@PathVariable Long opportunityId,
                                                                       @PathVariable Long employeeId) {
        return ResponseEntity.ok(aiService.getOpportunityMatchRationale(opportunityId, employeeId));
    }

    /**
     * AI Feature 5: Personalized learning path recommendations based on skill deficits.
     */
    @PostMapping("/employees/{employeeId}/learning-pathway")
    public ResponseEntity<Map<String, Object>> getLearningPathway(@PathVariable Long employeeId,
                                                                 @RequestBody(required = false) Map<String, Object> payload) {
        Long targetJobTitleId = payload != null && payload.get("targetJobTitleId") != null
                ? Long.valueOf(payload.get("targetJobTitleId").toString())
                : 1L;
        return ResponseEntity.ok(aiService.generateLearningPathway(employeeId, targetJobTitleId));
    }

    /**
     * AI Feature 7: Natural language workforce and talent query engine.
     */
    @PostMapping("/workforce/query")
    public ResponseEntity<Map<String, Object>> searchWorkforce(@RequestBody Map<String, Object> payload) {
        String query = payload.get("query") != null ? payload.get("query").toString() : "";
        return ResponseEntity.ok(aiService.naturalLanguageWorkforceSearch(query));
    }
}
