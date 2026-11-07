package com.marveltech.staff_backend.web;

import com.marveltech.staff_backend.service.DashboardService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        return dashboardService.summary();
    }

    @GetMapping("/departments")
    public List<Map<String, Object>> departments() {
        return dashboardService.departments();
    }

    @GetMapping("/skill-summary")
    public List<Map<String, Object>> skillSummary(
            @RequestParam(required = false) Long departmentId) {
        return dashboardService.skillSummary(departmentId);
    }

    @GetMapping("/skill-matrix")
    public Map<String, Object> skillMatrix(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long skillId,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return dashboardService.skillMatrix(
                departmentId, skillId, status, Math.max(0, page), Math.max(1, Math.min(size, 200)));
    }

    @GetMapping("/skill-gaps")
    public Map<String, Object> skillGaps(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return dashboardService.skillGaps(
                departmentId, Math.max(0, page), Math.max(1, Math.min(size, 200)));
    }

    @GetMapping("/capacity")
    public List<Map<String, Object>> capacity() {
        return dashboardService.capacity();
    }

    @GetMapping("/opportunity-matches")
    public List<Map<String, Object>> opportunityMatches(
            @RequestParam(required = false) Long opportunityId) {
        return dashboardService.opportunityMatches(opportunityId);
    }
}
