package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.pdf.ReportPdfDocument;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpHeaders;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Pattern;

import javax.net.ssl.SSLSession;

import static org.junit.jupiter.api.Assertions.*;

class WorkforceAiInsightsServiceTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private WorkforceAiInsightsService.StructuredMetricsPayload samplePayload() {
        return new WorkforceAiInsightsService.StructuredMetricsPayload(
                Map.of(
                        "total_employees", 5,
                        "active_employees", 3,
                        "inactive_employees", 2,
                        "open_opportunities", 1,
                        "pending_skill_validations", 23,
                        "pending_assessment_validations", 3
                ),
                List.of(
                        Map.of("name", "Engineering", "total", 2, "active", 2, "inactive", 0, "avg_utilization_pct", 50.0),
                        Map.of("name", "Cloud Operations", "total", 1, "active", 0, "inactive", 1, "avg_utilization_pct", "n/a")
                ),
                Map.of(
                        "skills_with_evidence", 15,
                        "single_validated_holder_count", 2,
                        "single_validated_holder_examples", List.of("Python", "Docker")
                ),
                List.of(
                        Map.of(
                                "name", "Cloud Migration Tech Lead",
                                "requirements_total", 2,
                                "counts", Map.of("requirement_met", 0, "met_by_inactive_only", 0, "pending_validation", 1, "below_required", 0, "no_evidence", 1),
                                "gaps", List.of(
                                        Map.of("skill", "Kubernetes", "required_level", 3.0, "active_meeting", 0, "classification", "pending_validation"),
                                        Map.of("skill", "Leadership", "required_level", 2.0, "active_meeting", 0, "classification", "no_evidence")
                                )
                        )
                ),
                List.of(
                        Map.of("id", "A1", "type", "Validate", "text", "Review 23 pending skill validations")
                ),
                Map.of("coverage", "active employees with validated evidence / active employees", "level_scale", "1 to 5")
        );
    }

    @Test
    void pluralizationGapMappingAndOwnerHelpers() {
        assertEquals("1 demand forecast", WorkforceAiInsightsService.pluralize(1, "demand forecast", "demand forecasts"));
        assertEquals("2 demand forecasts", WorkforceAiInsightsService.pluralize(2, "demand forecast", "demand forecasts"));
        assertEquals("Hire / source", WorkforceAiInsightsService.mapGapTypeToActionType("no_evidence"));
        assertEquals("Validate", WorkforceAiInsightsService.mapGapTypeToActionType("pending_validation"));
        assertEquals("Train", WorkforceAiInsightsService.mapGapTypeToActionType("below_required"));
        assertEquals("HR / Managers", WorkforceAiInsightsService.ownerForActionType("Validate", false));
        assertEquals("Learning & Development", WorkforceAiInsightsService.ownerForActionType("Validate", true));
        assertEquals("Talent Acquisition", WorkforceAiInsightsService.ownerForActionType("Hire / source", false));
    }

    @Test
    void validatorEnforcesTopicsZeroHeadcountAndNoSnakeCase() {
        WorkforceAiInsightsService service = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000, req -> mockResponse(200, "{}"));

        WorkforceAiInsightsService.ValidationResult valid = service.validateOutput(
                List.of(
                        new WorkforceAiInsightsService.ExecutiveFinding("capacity", "5 total employees, 3 active, 2 inactive.", List.of("snapshot")),
                        new WorkforceAiInsightsService.ExecutiveFinding("opportunity_readiness", "Cloud Migration Tech Lead has 0 of 2 requirements met.", List.of("opportunities")),
                        new WorkforceAiInsightsService.ExecutiveFinding("validation_backlog", "23 skill validations and 3 assessment validations are pending.", List.of("snapshot")),
                        new WorkforceAiInsightsService.ExecutiveFinding("skill_risk", "2 skills have a single validated holder.", List.of("skill_coverage_summary"))
                ),
                List.of(new WorkforceAiInsightsService.OpportunityObservation(
                        "Cloud Migration Tech Lead", "1 requirement has pending validation and 1 has no evidence.", "mixed_path", List.of("opportunities"))),
                Map.of("A1", "Clearing 23 pending skill validations removes provisional status."),
                samplePayload()
        );
        assertTrue(valid.passed(), "Expected valid output to pass: " + valid.failures());

        WorkforceAiInsightsService.ValidationResult falseZero = service.validateOutput(
                List.of(
                        new WorkforceAiInsightsService.ExecutiveFinding("capacity", "Cloud Operations has zero headcount.", List.of("departments")),
                        new WorkforceAiInsightsService.ExecutiveFinding("opportunity_readiness", "Cloud Migration Tech Lead has 0 of 2 requirements met.", List.of("opportunities")),
                        new WorkforceAiInsightsService.ExecutiveFinding("validation_backlog", "23 skill validations are pending.", List.of("snapshot")),
                        new WorkforceAiInsightsService.ExecutiveFinding("skill_risk", "2 skills have a single validated holder.", List.of("skill_coverage_summary"))
                ),
                List.of(new WorkforceAiInsightsService.OpportunityObservation(
                        "Cloud Migration Tech Lead", "1 pending validation.", "validate", List.of("opportunities"))),
                Map.of("A1", "Validate pending_skill_validations."),
                samplePayload()
        );
        assertFalse(falseZero.passed());
        assertTrue(falseZero.failures().stream().anyMatch(f -> "zero_headcount_confusion".equals(f.check())));
        assertTrue(falseZero.failures().stream().anyMatch(f -> "snake_case".equals(f.check())));
    }

    @Test
    void retriesWithCorrectionFeedbackAndSucceeds() {
        String badText = """
                {
                  "executive_summary": [
                    {"topic": "capacity", "finding": "Cloud Operations has zero headcount.", "basis_fields": ["departments"]},
                    {"topic": "opportunity_readiness", "finding": "0 of 2 requirements met.", "basis_fields": ["opportunities"]},
                    {"topic": "validation_backlog", "finding": "23 pending.", "basis_fields": ["snapshot"]},
                    {"topic": "skill_risk", "finding": "2 single holders.", "basis_fields": ["skill_coverage_summary"]}
                  ],
                  "opportunity_observations": [{"opportunity": "Cloud Migration Tech Lead", "observation": "1 pending validation and 1 no evidence.", "recommended_path": "mixed_path", "basis_fields": ["opportunities"]}],
                  "action_rationales": [{"action_id": "A1", "rationale": "Review 23 pending validations."}]
                }
                """;
        String goodText = """
                {
                  "executive_summary": [
                    {"topic": "capacity", "finding": "Cloud Operations has 1 employee, none active.", "basis_fields": ["departments"]},
                    {"topic": "opportunity_readiness", "finding": "Cloud Migration Tech Lead has 0 of 2 requirements met.", "basis_fields": ["opportunities"]},
                    {"topic": "validation_backlog", "finding": "23 skill validations and 3 assessment validations are pending.", "basis_fields": ["snapshot"]},
                    {"topic": "skill_risk", "finding": "2 skills have a single validated holder.", "basis_fields": ["skill_coverage_summary"]}
                  ],
                  "opportunity_observations": [{"opportunity": "Cloud Migration Tech Lead", "observation": "1 requirement is pending validation and 1 has no evidence.", "recommended_path": "mixed_path", "basis_fields": ["opportunities"]}],
                  "action_rationales": [{"action_id": "A1", "rationale": "Review 23 pending skill validations."}]
                }
                """;
        AtomicInteger calls = new AtomicInteger(0);
        WorkforceAiInsightsService service = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000,
                req -> mockResponse(200, wrapGeminiResponse(calls.getAndIncrement() == 0 ? badText : goodText))
        );

        WorkforceAiInsightsService.AiInsightsResult result = service.generateInsights(samplePayload());
        assertFalse(result.fallback());
        assertEquals(2, calls.get());
        assertEquals("AI EXECUTIVE SUMMARY", result.heading());
        assertEquals("Review 23 pending skill validations.", result.actionRationales().get("A1"));
    }

    @Test
    void fallbackHasCleanLanguageAndNoSnakeCase() {
        WorkforceAiInsightsService service = new WorkforceAiInsightsService(
                objectMapper, "", "gemini-2.5-flash", 5000,
                req -> { throw new AssertionError("Should not call transport"); }
        );

        WorkforceAiInsightsService.AiInsightsResult result = service.generateInsights(samplePayload());
        assertTrue(result.fallback());
        assertEquals("EXECUTIVE SUMMARY (SYSTEM-GENERATED)", result.heading());
        assertTrue(result.notice().contains("AI service did not respond"));
        Pattern snakeCase = Pattern.compile("\\b[a-z]+_[a-z_]+\\b");
        for (WorkforceAiInsightsService.ExecutiveFinding f : result.executiveSummary()) {
            assertFalse(snakeCase.matcher(f.finding()).find(), "Found raw identifier in: " + f.finding());
        }
    }

    @Test
    void fallsBackOnTimeoutAndQuota429() {
        WorkforceAiInsightsService timeoutSvc = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000,
                req -> { throw new HttpTimeoutException("Request timed out"); }
        );
        assertTrue(timeoutSvc.generateInsights(samplePayload()).fallback());

        WorkforceAiInsightsService quotaSvc = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000,
                req -> mockResponse(429, "{}")
        );
        assertTrue(quotaSvc.generateInsights(samplePayload()).fallback());
    }

    @Test
    void cachesValidResponseAndInvalidatesOnPayloadOrModelChange() {
        String goodText = """
                {
                  "executive_summary": [
                    {"topic": "capacity", "finding": "Cloud Operations has 1 employee, none active.", "basis_fields": ["departments"]},
                    {"topic": "opportunity_readiness", "finding": "Cloud Migration Tech Lead has 0 of 2 requirements met.", "basis_fields": ["opportunities"]},
                    {"topic": "validation_backlog", "finding": "23 skill validations and 3 assessment validations are pending.", "basis_fields": ["snapshot"]},
                    {"topic": "skill_risk", "finding": "2 skills have a single validated holder.", "basis_fields": ["skill_coverage_summary"]}
                  ],
                  "opportunity_observations": [{"opportunity": "Cloud Migration Tech Lead", "observation": "1 requirement is pending validation and 1 has no evidence.", "recommended_path": "mixed_path", "basis_fields": ["opportunities"]}],
                  "action_rationales": [{"action_id": "A1", "rationale": "Review 23 pending skill validations."}]
                }
                """;
        AtomicInteger calls = new AtomicInteger(0);
        WorkforceAiInsightsService service = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000,
                req -> { calls.incrementAndGet(); return mockResponse(200, wrapGeminiResponse(goodText)); }
        );

        WorkforceAiInsightsService.StructuredMetricsPayload p1 = samplePayload();
        assertFalse(service.generateInsights(p1).fallback());
        assertFalse(service.generateInsights(p1).fallback());
        assertEquals(1, calls.get(), "Second identical request should hit cache");

        WorkforceAiInsightsService.StructuredMetricsPayload p2 = new WorkforceAiInsightsService.StructuredMetricsPayload(
                Map.of("total_employees", 6, "active_employees", 3, "inactive_employees", 3, "open_opportunities", 1, "pending_skill_validations", 23, "pending_assessment_validations", 3),
                p1.departments(), p1.skill_coverage_summary(), p1.opportunities(), p1.actions(), p1.definitions()
        );
        service.generateInsights(p2);
        assertEquals(2, calls.get(), "Changed payload should miss cache");

        WorkforceAiInsightsService otherModel = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-pro", 5000,
                req -> { calls.incrementAndGet(); return mockResponse(200, wrapGeminiResponse(goodText)); }
        );
        otherModel.generateInsights(p1);
        assertEquals(3, calls.get(), "Different model version should miss cache");
    }

    @Test
    void doesNotCacheFailedResponsesAndDeduplicatesConcurrentRequests() throws Exception {
        AtomicInteger failCalls = new AtomicInteger(0);
        WorkforceAiInsightsService failSvc = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000,
                req -> { failCalls.incrementAndGet(); return mockResponse(429, "{}"); }
        );
        assertTrue(failSvc.generateInsights(samplePayload()).fallback());
        assertTrue(failSvc.generateInsights(samplePayload()).fallback());
        assertEquals(2, failCalls.get(), "Failed 429 responses must not be cached");

        String goodText = """
                {
                  "executive_summary": [
                    {"topic": "capacity", "finding": "Cloud Operations has 1 employee, none active.", "basis_fields": ["departments"]},
                    {"topic": "opportunity_readiness", "finding": "Cloud Migration Tech Lead has 0 of 2 requirements met.", "basis_fields": ["opportunities"]},
                    {"topic": "validation_backlog", "finding": "23 skill validations and 3 assessment validations are pending.", "basis_fields": ["snapshot"]},
                    {"topic": "skill_risk", "finding": "2 skills have a single validated holder.", "basis_fields": ["skill_coverage_summary"]}
                  ],
                  "opportunity_observations": [{"opportunity": "Cloud Migration Tech Lead", "observation": "1 requirement is pending validation and 1 has no evidence.", "recommended_path": "mixed_path", "basis_fields": ["opportunities"]}],
                  "action_rationales": [{"action_id": "A1", "rationale": "Review 23 pending skill validations."}]
                }
                """;
        AtomicInteger concCalls = new AtomicInteger(0);
        WorkforceAiInsightsService concSvc = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000,
                req -> {
                    concCalls.incrementAndGet();
                    Thread.sleep(100);
                    return mockResponse(200, wrapGeminiResponse(goodText));
                }
        );
        WorkforceAiInsightsService.StructuredMetricsPayload payload = samplePayload();
        Thread t1 = new Thread(() -> concSvc.generateInsights(payload));
        Thread t2 = new Thread(() -> concSvc.generateInsights(payload));
        t1.start(); t2.start();
        t1.join(); t2.join();
        assertEquals(1, concCalls.get(), "Concurrent identical requests should invoke Gemini only once");
    }

    @Test
    void expiresCacheAfterTenMinuteTtl() {
        String goodText = """
                {
                  "executive_summary": [
                    {"topic": "capacity", "finding": "Cloud Operations has 1 employee, none active.", "basis_fields": ["departments"]},
                    {"topic": "opportunity_readiness", "finding": "Cloud Migration Tech Lead has 0 of 2 requirements met.", "basis_fields": ["opportunities"]},
                    {"topic": "validation_backlog", "finding": "23 skill validations and 3 assessment validations are pending.", "basis_fields": ["snapshot"]},
                    {"topic": "skill_risk", "finding": "2 skills have a single validated holder.", "basis_fields": ["skill_coverage_summary"]}
                  ],
                  "opportunity_observations": [{"opportunity": "Cloud Migration Tech Lead", "observation": "1 requirement is pending validation and 1 has no evidence.", "recommended_path": "mixed_path", "basis_fields": ["opportunities"]}],
                  "action_rationales": [{"action_id": "A1", "rationale": "Review 23 pending skill validations."}]
                }
                """;
        AtomicReference<Instant> now = new AtomicReference<>(Instant.parse("2026-12-04T10:00:00Z"));
        Clock mutableClock = new Clock() {
            @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
            @Override public Clock withZone(java.time.ZoneId zone) { return this; }
            @Override public Instant instant() { return now.get(); }
        };
        AtomicInteger calls = new AtomicInteger(0);
        WorkforceAiInsightsService service = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000,
                req -> { calls.incrementAndGet(); return mockResponse(200, wrapGeminiResponse(goodText)); },
                mutableClock
        );

        WorkforceAiInsightsService.StructuredMetricsPayload p = samplePayload();
        service.generateInsights(p);
        assertEquals(1, calls.get());

        now.set(Instant.parse("2026-12-04T10:09:59Z"));
        service.generateInsights(p);
        assertEquals(1, calls.get(), "Before 10m TTL should hit cache");

        now.set(Instant.parse("2026-12-04T10:10:01Z"));
        service.generateInsights(p);
        assertEquals(2, calls.get(), "After 10m TTL should miss cache and call Gemini");
    }

    @Test
    void allowsClauseLevelZeroHeadcountAndGapClassificationsWhileRejectingInvalidSnakeCase() {
        WorkforceAiInsightsService service = new WorkforceAiInsightsService(
                objectMapper, "test-key", "gemini-2.5-flash", 5000, req -> mockResponse(200, "{}"));

        WorkforceAiInsightsService.StructuredMetricsPayload payload = new WorkforceAiInsightsService.StructuredMetricsPayload(
                samplePayload().snapshot(),
                List.of(
                        Map.of("name", "Cloud Operations", "total", 1, "active", 0, "inactive", 1),
                        Map.of("name", "Data & Analytics", "total", 1, "active", 0, "inactive", 1),
                        Map.of("name", "People", "total", 0, "active", 0, "inactive", 0)
                ),
                samplePayload().skill_coverage_summary(),
                samplePayload().opportunities(),
                samplePayload().actions(),
                samplePayload().definitions()
        );

        WorkforceAiInsightsService.ValidationResult valid = service.validateOutput(
                List.of(
                        new WorkforceAiInsightsService.ExecutiveFinding("capacity",
                                "Cloud Operations and Data & Analytics each have 1 employee, none active. People has no employees.",
                                List.of("departments")),
                        new WorkforceAiInsightsService.ExecutiveFinding("opportunity_readiness",
                                "Cloud Migration Tech Lead has 0 requirement_met, 0 met_by_inactive_only, 1 pending_validation, 0 below_required, and 1 no_evidence.",
                                List.of("opportunities")),
                        new WorkforceAiInsightsService.ExecutiveFinding("validation_backlog",
                                "23 skill validations and 3 assessment validations are pending.",
                                List.of("snapshot")),
                        new WorkforceAiInsightsService.ExecutiveFinding("skill_risk",
                                "2 skills have a single validated holder.",
                                List.of("skill_coverage_summary"))
                ),
                List.of(new WorkforceAiInsightsService.OpportunityObservation(
                        "Cloud Migration Tech Lead", "1 pending_validation and 1 no_evidence.", "mixed_path", List.of("opportunities"))),
                Map.of("A1", "Review 23 pending validations."),
                payload
        );
        assertTrue(valid.passed(), "Expected clause-level zero headcount and gap classifications to pass: " + valid.failures());

        WorkforceAiInsightsService.ValidationResult invalid = service.validateOutput(
                List.of(
                        new WorkforceAiInsightsService.ExecutiveFinding("capacity",
                                "Cloud Operations has no employees.", List.of("departments")),
                        new WorkforceAiInsightsService.ExecutiveFinding("opportunity_readiness",
                                "0 of 2 met.", List.of("opportunities")),
                        new WorkforceAiInsightsService.ExecutiveFinding("validation_backlog",
                                "Check total_employees.", List.of("snapshot")),
                        new WorkforceAiInsightsService.ExecutiveFinding("skill_risk",
                                "2 single holders.", List.of("skill_coverage_summary"))
                ),
                List.of(new WorkforceAiInsightsService.OpportunityObservation(
                        "Cloud Migration Tech Lead", "1 pending_validation.", "validate", List.of("opportunities"))),
                Map.of("A1", "Review 23 pending validations."),
                payload
        );
        assertFalse(invalid.passed());
        assertTrue(invalid.failures().stream().anyMatch(f -> "zero_headcount_confusion".equals(f.check())));
        assertTrue(invalid.failures().stream().anyMatch(f -> "snake_case".equals(f.check())));
    }

    @Test
    void rendersValidEnterprisePdfWithConfidentialFooter() {
        WorkforceAiInsightsService service = new WorkforceAiInsightsService(
                objectMapper, "", "gemini-2.5-flash", 5000, req -> mockResponse(200, "{}"));
        WorkforceAiInsightsService.AiInsightsResult result = service.generateInsights(samplePayload());

        List<ReportPdfDocument.Block> blocks = new ArrayList<>();
        blocks.add(new ReportPdfDocument.HeaderBlock("STAFF Workforce Intelligence Report", "MarvelTech", "CONFIDENTIAL"));
        blocks.add(new ReportPdfDocument.TableBlock(
                null,
                List.of(
                        new ReportPdfDocument.TableCol("Department", 271f, false),
                        new ReportPdfDocument.TableCol("Total", 80f, true),
                        new ReportPdfDocument.TableCol("Active", 80f, true),
                        new ReportPdfDocument.TableCol("Inactive", 80f, true)
                ),
                List.of(List.of("Engineering", "2", "2", "0"))
        ));
        blocks.add(new ReportPdfDocument.PageBreakBlock());
        blocks.add(new ReportPdfDocument.CalloutBlock(
                result.heading(),
                result.notice(),
                result.executiveSummary().stream().map(WorkforceAiInsightsService.ExecutiveFinding::finding).toList()
        ));

        byte[] pdf = ReportPdfDocument.renderBlocks(blocks);
        String text = new String(pdf, StandardCharsets.US_ASCII);
        assertTrue(text.startsWith("%PDF-1.4"));
        assertFalse(text.contains("..."), "PDF must not contain '...' truncation");
        assertTrue(text.contains("STAFF Workforce Report | MarvelTech | Confidential | Page 1 of 2"));
    }

    private String wrapGeminiResponse(String innerJson) {
        try {
            return objectMapper.writeValueAsString(Map.of(
                    "candidates", List.of(Map.of("content", Map.of("parts", List.of(Map.of("text", innerJson)))))
            ));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private HttpResponse<String> mockResponse(int status, String body) {
        return new HttpResponse<>() {
            @Override public int statusCode() { return status; }
            @Override public HttpRequest request() { return null; }
            @Override public Optional<HttpResponse<String>> previousResponse() { return Optional.empty(); }
            @Override public HttpHeaders headers() { return HttpHeaders.of(Map.of(), (a, b) -> true); }
            @Override public String body() { return body; }
            @Override public Optional<SSLSession> sslSession() { return Optional.empty(); }
            @Override public URI uri() { return null; }
            @Override public java.net.http.HttpClient.Version version() { return java.net.http.HttpClient.Version.HTTP_1_1; }
        };
    }
}
