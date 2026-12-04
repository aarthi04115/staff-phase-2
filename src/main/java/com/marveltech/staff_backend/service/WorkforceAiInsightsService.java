package com.marveltech.staff_backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class WorkforceAiInsightsService {

    private static final Logger log = LoggerFactory.getLogger(WorkforceAiInsightsService.class);
    private static final String GEMINI_ENDPOINT_TEMPLATE =
            "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent";
    private static final int MAX_RETRIES = 1;
    private static final List<String> BANNED_WORDS = List.of("critical", "mixed", "strong", "weak", "severe", "all metrics");
    private static final List<String> REQUIRED_TOPICS = List.of("capacity", "opportunity_readiness", "validation_backlog", "skill_risk");
    private static final Set<String> ALLOWED_GAP_CLASSIFICATIONS = Set.of(
            "requirement_met", "met_by_inactive_only", "pending_validation", "below_required", "no_evidence"
    );
    private static final Pattern NUMBER_PATTERN = Pattern.compile("\\b\\d+(?:\\.\\d+)?\\b");
    private static final Pattern SNAKE_CASE_PATTERN = Pattern.compile("\\b[a-z]+_[a-z_]+\\b");

    private static final String SYSTEM_INSTRUCTION = """
            You are the analysis engine for STAFF, a workforce management system used by MarvelTech management.

            You receive a JSON object of pre-computed workforce metrics. INTERPRET them. Do not calculate, invent, or restate tables.

            RULES
            1. Use only values in the input JSON. Never invent employees, skills, levels, departments, opportunities, or numbers. Name only skills and departments that appear in the input.
            2. Quote figures exactly as supplied. Do no arithmetic.
            3. Keep three counts distinct: total employees, active employees, inactive employees. A department with total > 0 and active = 0 has "N employee(s), none active". Say "no employees" only when total = 0.
            4. Coverage uses ACTIVE employees as the denominator. Quote it as "X of Y active employees".
            5. Do not use "critical", "mixed", "strong", "weak", "severe" or "all metrics" unless the input supplies the term for that item.
            6. Gap classifications are supplied; use them exactly:
               - requirement_met
               - met_by_inactive_only
               - pending_validation  -> action: validate, not hire
               - below_required      -> action: train
               - no_evidence         -> action: hire or source
            7. Pending validations make SKILL COVERAGE and OPPORTUNITY GAP results provisional. Headcount and department figures are not affected. State this precisely. Mention both pending skill validations and pending assessment validations when relevant.
            8. Treat each opportunity separately. Never merge two opportunities in one statement.
            9. Do not repeat table rows. Every finding must add a conclusion a manager can act on.
            10. Never recommend hiring for an opportunity whose `no_evidence` count is 0.
            11. If a value is null or missing, write "not available in source data".
            12. Plain professional English. No marketing language, no generic advice, no raw field names in text.
            13. Return ONLY valid JSON matching the response schema. No markdown.
            """;

    @FunctionalInterface
    interface GeminiTransport {
        HttpResponse<String> send(HttpRequest request) throws Exception;
    }

    public record StructuredMetricsPayload(
            Map<String, Object> snapshot,
            List<Map<String, Object>> departments,
            Map<String, Object> skill_coverage_summary,
            List<Map<String, Object>> opportunities,
            List<Map<String, Object>> actions,
            Map<String, Object> definitions
    ) { }

    public record ValidationFailure(String check, String detail, String offending_text) { }

    public record ValidationResult(boolean passed, List<ValidationFailure> failures) { }

    public record ExecutiveFinding(String topic, String finding, List<String> basis_fields) { }

    public record OpportunityObservation(
            String opportunity,
            String observation,
            String recommended_path,
            List<String> basis_fields
    ) { }

    public record DeterministicAction(
            String id,
            int priority,
            String actionText,
            String evidenceText,
            String actionType,
            String owner
    ) { }

    public record AiInsightsResult(
            boolean fallback,
            String heading,
            String notice,
            String modelUsed,
            List<ExecutiveFinding> executiveSummary,
            List<OpportunityObservation> opportunityObservations,
            Map<String, String> actionRationales
    ) { }

    private static final Duration CACHE_TTL = Duration.ofMinutes(10);
    private static final String PROMPT_VERSION = "v2-structured";
    private record CachedInsights(AiInsightsResult result, Instant expiresAt) { }

    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;
    private final int timeoutMs;
    private final GeminiTransport transport;
    private final Clock clock;
    private final Map<String, CachedInsights> insightsCache = new ConcurrentHashMap<>();

    @Autowired
    public WorkforceAiInsightsService(
            ObjectMapper objectMapper,
            @Value("${staff.ai.gemini.api-key:}") String apiKey,
            @Value("${staff.ai.gemini.model:gemini-2.5-flash}") String model,
            @Value("${staff.ai.gemini.timeout-ms:15000}") int timeoutMs) {
        this(objectMapper, apiKey, model, timeoutMs, createDefaultTransport(timeoutMs), Clock.systemUTC());
    }

    WorkforceAiInsightsService(
            ObjectMapper objectMapper,
            String apiKey,
            String model,
            int timeoutMs,
            GeminiTransport transport) {
        this(objectMapper, apiKey, model, timeoutMs, transport, Clock.systemUTC());
    }

    WorkforceAiInsightsService(
            ObjectMapper objectMapper,
            String apiKey,
            String model,
            int timeoutMs,
            GeminiTransport transport,
            Clock clock) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-2.5-flash" : model.trim();
        this.timeoutMs = Math.max(1000, timeoutMs);
        this.transport = transport;
        this.clock = clock;
    }

    private static GeminiTransport createDefaultTransport(int timeoutMs) {
        int clamped = Math.max(1000, timeoutMs);
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(clamped))
                .build();
        return request -> client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    public static String pluralize(long count, String singular, String plural) {
        return count + " " + (count == 1 ? singular : plural);
    }

    public static String mapGapTypeToActionType(String gapType) {
        if ("no_evidence".equalsIgnoreCase(gapType)) return "Hire / source";
        if ("pending_validation".equalsIgnoreCase(gapType)) return "Validate";
        if ("below_required".equalsIgnoreCase(gapType)) return "Train";
        if ("met_by_inactive_only".equalsIgnoreCase(gapType)) return "Investigate";
        return "Review";
    }

    public static String ownerForActionType(String actionType, boolean isAssessment) {
        if ("Validate".equalsIgnoreCase(actionType)) {
            return isAssessment ? "Learning & Development" : "HR / Managers";
        }
        if ("Hire / source".equalsIgnoreCase(actionType)) return "Talent Acquisition";
        if ("Train".equalsIgnoreCase(actionType)) return "Department Leads";
        if ("Investigate".equalsIgnoreCase(actionType)) return "HR";
        if ("Reallocate".equalsIgnoreCase(actionType)) return "Department Leads";
        return "HR";
    }

    public AiInsightsResult generateInsights(StructuredMetricsPayload payload) {
        if (apiKey.isBlank()) {
            log.info("GEMINI_API_KEY is not configured; using deterministic executive summary.");
            return buildFallback(payload, false);
        }

        String payloadHash = computePayloadHash(payload);
        if (payloadHash != null) {
            CachedInsights cached = insightsCache.get(payloadHash);
            if (cached != null && clock.instant().isBefore(cached.expiresAt())) {
                log.debug("Returning cached Gemini insights for payload hash {}", payloadHash);
                return cached.result();
            }
            synchronized (payloadHash.intern()) {
                cached = insightsCache.get(payloadHash);
                if (cached != null && clock.instant().isBefore(cached.expiresAt())) {
                    return cached.result();
                }
                return executeAndCache(payload, payloadHash);
            }
        }
        return executeAndCache(payload, null);
    }

    private AiInsightsResult executeAndCache(StructuredMetricsPayload payload, String payloadHash) {

        boolean validationFailed = false;
        String correctionFeedback = "";
        String generatedAt = ZonedDateTime.now().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);

        for (int attempt = 0; attempt <= MAX_RETRIES; attempt++) {
            try {
                String metricsJson = objectMapper.writeValueAsString(payload);
                String userPrompt = String.format(Locale.ROOT, """
                        Analyze the STAFF workforce metrics generated on %s for MarvelTech and return the structured JSON.

                        Produce:
                        - executive_summary: exactly 4 findings, one per topic, in this order:
                          1. capacity: total, active, inactive, and departments with no active employees.
                          2. opportunity_readiness: for each opportunity, how many requirements are met out of the total, in one sentence per opportunity.
                          3. validation_backlog: how many unmet requirements have pending evidence that validation could close, versus how many need training or hiring; mention both pending counts.
                          4. skill_risk: number of skills with a single validated holder, with at most three examples from the supplied list.
                        - opportunity_observations: one entry per opportunity, with the recommended path based on the supplied classification counts.
                        - action_rationales: one short rationale (max 25 words) for each action id in `actions`. Do not change, add or reorder actions.

                        INPUT DATA
                        %s
                        """, generatedAt, metricsJson);

                if (!correctionFeedback.isEmpty()) {
                    userPrompt += "\nYour previous output failed: " + correctionFeedback
                            + "\nRegenerate fixing only these issues.\n";
                }

                Map<String, Object> body = new LinkedHashMap<>();
                body.put("system_instruction", Map.of("parts", List.of(Map.of("text", SYSTEM_INSTRUCTION))));
                body.put("contents", List.of(Map.of("parts", List.of(Map.of("text", userPrompt)))));
                body.put("generationConfig", Map.of(
                        "temperature", 0.2,
                        "responseMimeType", "application/json",
                        "responseSchema", buildResponseSchema()
                ));

                String requestBody = objectMapper.writeValueAsString(body);
                String url = String.format(Locale.ROOT, GEMINI_ENDPOINT_TEMPLATE, model);

                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(Duration.ofMillis(timeoutMs))
                        .header("Content-Type", "application/json")
                        .header("x-goog-api-key", apiKey)
                        .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                        .build();

                HttpResponse<String> response = transport.send(request);
                int status = response.statusCode();
                if (status == 400 || status == 401 || status == 403 || status == 429) {
                    log.warn("Gemini API non-retryable HTTP {}; using deterministic fallback.", status);
                    return buildFallback(payload, false);
                }
                if (status < 200 || status >= 300) {
                    log.warn("Gemini API HTTP {}; attempt {}/{}", status, attempt + 1, MAX_RETRIES + 1);
                    continue;
                }

                String rawText = extractCandidateText(response.body());
                if (rawText == null) {
                    log.warn("Gemini API returned empty/unparsable candidate text; attempt {}/{}", attempt + 1, MAX_RETRIES + 1);
                    validationFailed = true;
                    correctionFeedback = "Response did not contain valid JSON text.";
                    continue;
                }

                JsonNode json = objectMapper.readTree(rawText);
                List<ExecutiveFinding> exec = parseExec(json);
                List<OpportunityObservation> oppObs = parseOppObs(json);
                Map<String, String> rationales = parseRationales(json);

                ValidationResult validation = validateOutput(exec, oppObs, rationales, payload);
                if (validation.passed()) {
                    AiInsightsResult validResult = new AiInsightsResult(
                            false,
                            "AI EXECUTIVE SUMMARY",
                            "Generated by Google Gemini (" + model + ") from STAFF data. Verify before acting.",
                            model,
                            exec, oppObs, rationales
                    );
                    if (payloadHash != null) {
                        insightsCache.put(payloadHash, new CachedInsights(validResult, clock.instant().plus(CACHE_TTL)));
                    }
                    return validResult;
                }

                validationFailed = true;
                correctionFeedback = objectMapper.writeValueAsString(validation.failures());
                log.warn("Gemini output failed validation (attempt {}/{}). Failures: {} | Raw JSON: {}",
                        attempt + 1, MAX_RETRIES + 1, correctionFeedback, rawText);
            } catch (Exception ex) {
                log.warn("Gemini API call failed ({}); attempt {}/{}", ex.getMessage(), attempt + 1, MAX_RETRIES + 1);
            }
        }
        return buildFallback(payload, validationFailed);
    }

    private Map<String, Object> buildResponseSchema() {
        return Map.of(
                "type", "object",
                "properties", Map.of(
                        "executive_summary", Map.of(
                                "type", "array",
                                "items", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "topic", Map.of("type", "string", "enum", REQUIRED_TOPICS),
                                                "finding", Map.of("type", "string"),
                                                "basis_fields", Map.of("type", "array", "items", Map.of("type", "string"))
                                        ),
                                        "required", List.of("topic", "finding", "basis_fields")
                                )
                        ),
                        "opportunity_observations", Map.of(
                                "type", "array",
                                "items", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "opportunity", Map.of("type", "string"),
                                                "observation", Map.of("type", "string"),
                                                "recommended_path", Map.of("type", "string"),
                                                "basis_fields", Map.of("type", "array", "items", Map.of("type", "string"))
                                        ),
                                        "required", List.of("opportunity", "observation", "recommended_path", "basis_fields")
                                )
                        ),
                        "action_rationales", Map.of(
                                "type", "array",
                                "items", Map.of(
                                        "type", "object",
                                        "properties", Map.of(
                                                "action_id", Map.of("type", "string"),
                                                "rationale", Map.of("type", "string")
                                        ),
                                        "required", List.of("action_id", "rationale")
                                )
                        )
                ),
                "required", List.of("executive_summary", "opportunity_observations", "action_rationales")
        );
    }

    private String computePayloadHash(StructuredMetricsPayload payload) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update((PROMPT_VERSION + "|" + model + "|").getBytes(StandardCharsets.UTF_8));
            byte[] jsonBytes = objectMapper.writeValueAsBytes(payload);
            byte[] digest = md.digest(jsonBytes);
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            return null;
        }
    }

    private String extractCandidateText(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) return null;
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
            if (textNode.isMissingNode() || textNode.asText("").isBlank()) return null;
            String rawText = textNode.asText().trim();
            if (rawText.startsWith("```")) {
                rawText = rawText.replaceAll("^```[a-zA-Z]*\\s*", "").replaceAll("\\s*```$", "").trim();
            }
            return rawText;
        } catch (Exception ex) {
            return null;
        }
    }

    private List<ExecutiveFinding> parseExec(JsonNode json) {
        List<ExecutiveFinding> list = new ArrayList<>();
        for (JsonNode n : json.path("executive_summary")) {
            list.add(new ExecutiveFinding(
                    n.path("topic").asText(""),
                    n.path("finding").asText(""),
                    readStringList(n.path("basis_fields"))));
        }
        return list;
    }

    private List<OpportunityObservation> parseOppObs(JsonNode json) {
        List<OpportunityObservation> list = new ArrayList<>();
        for (JsonNode n : json.path("opportunity_observations")) {
            list.add(new OpportunityObservation(
                    n.path("opportunity").asText(""),
                    n.path("observation").asText(""),
                    n.path("recommended_path").asText("insufficient_data"),
                    readStringList(n.path("basis_fields"))));
        }
        return list;
    }

    private Map<String, String> parseRationales(JsonNode json) {
        Map<String, String> map = new LinkedHashMap<>();
        for (JsonNode n : json.path("action_rationales")) {
            String id = n.path("action_id").asText("").trim();
            String rat = n.path("rationale").asText("").trim();
            if (!id.isEmpty() && !rat.isEmpty()) {
                map.put(id, rat);
            }
        }
        return map;
    }

    public ValidationResult validateOutput(
            List<ExecutiveFinding> exec,
            List<OpportunityObservation> oppObs,
            Map<String, String> rationales,
            StructuredMetricsPayload payload) {
        List<ValidationFailure> failures = new ArrayList<>();
        if (exec.size() != 4) {
            failures.add(new ValidationFailure("topics_count", "Expected 4 executive_summary items, got " + exec.size(), ""));
        } else {
            for (int i = 0; i < 4; i++) {
                if (!REQUIRED_TOPICS.get(i).equals(exec.get(i).topic())) {
                    failures.add(new ValidationFailure("topic_order",
                            "Expected topic '" + REQUIRED_TOPICS.get(i) + "' at index " + i, exec.get(i).topic()));
                }
            }
        }

        try {
            String payloadJson = objectMapper.writeValueAsString(payload);
            Set<String> allowedNumbers = extractNormalizedNumbers(payloadJson);
            Set<String> allowedKeys = Set.of(
                    "snapshot", "departments", "skill_coverage_summary", "opportunities", "actions", "definitions",
                    "total_employees", "active_employees", "inactive_employees", "open_opportunities",
                    "pending_skill_validations", "pending_assessment_validations", "name", "total", "active",
                    "inactive", "avg_utilization_pct", "skills_with_evidence", "single_validated_holder_count",
                    "single_validated_holder_examples", "requirements_total", "counts", "requirement_met",
                    "met_by_inactive_only", "pending_validation", "below_required", "no_evidence", "gaps",
                    "skill", "required_level", "active_meeting", "best_validated_level", "classification"
            );

            List<String> allTexts = new ArrayList<>();
            exec.forEach(e -> allTexts.add(e.finding()));
            oppObs.forEach(o -> allTexts.add(o.observation()));
            allTexts.addAll(rationales.values());

            for (String text : allTexts) {
                if (text == null || text.isBlank()) {
                    failures.add(new ValidationFailure("empty_text", "Empty or blank text found", ""));
                    continue;
                }
                Matcher snakeMatcher = SNAKE_CASE_PATTERN.matcher(text);
                while (snakeMatcher.find()) {
                    if (!ALLOWED_GAP_CLASSIFICATIONS.contains(snakeMatcher.group())) {
                        failures.add(new ValidationFailure("snake_case", "Raw snake_case identifier in text", text));
                        break;
                    }
                }
                String lower = text.toLowerCase(Locale.ROOT);
                for (String banned : BANNED_WORDS) {
                    Pattern p = Pattern.compile("\\b" + Pattern.quote(banned) + "\\b");
                    if (p.matcher(lower).find() && !p.matcher(payloadJson.toLowerCase(Locale.ROOT)).find()) {
                        failures.add(new ValidationFailure("banned_word", "Banned word '" + banned + "'", text));
                    }
                }
                Matcher m = NUMBER_PATTERN.matcher(text);
                while (m.find()) {
                    if (!allowedNumbers.contains(normalizeNumber(m.group()))) {
                        failures.add(new ValidationFailure("invented_number", "Number '" + m.group() + "' not in payload", text));
                    }
                }
                for (String clause : lower.split("[.;]")) {
                    if (clause.contains("zero headcount") || clause.contains("0 headcount") || clause.contains("no employees")) {
                        for (Map<String, Object> dept : payload.departments()) {
                            String dName = String.valueOf(dept.getOrDefault("name", "")).toLowerCase(Locale.ROOT);
                            if (!dName.isEmpty() && clause.contains(dName) && toLong(dept.get("total")) > 0) {
                                failures.add(new ValidationFailure("zero_headcount_confusion",
                                        "Department '" + dept.get("name") + "' has total > 0", text));
                            }
                        }
                    }
                }
            }

            if (!payload.opportunities().isEmpty() && oppObs.size() != payload.opportunities().size()) {
                failures.add(new ValidationFailure("opportunity_count",
                        "Expected " + payload.opportunities().size() + " opportunity observations, got " + oppObs.size(), ""));
            }

            for (OpportunityObservation obs : oppObs) {
                if ("hire".equalsIgnoreCase(obs.recommended_path())) {
                    for (Map<String, Object> opp : payload.opportunities()) {
                        if (obs.opportunity().equals(opp.get("name"))) {
                            @SuppressWarnings("unchecked")
                            Map<String, Object> counts = (Map<String, Object>) opp.get("counts");
                            if (counts != null && toLong(counts.get("no_evidence")) == 0) {
                                failures.add(new ValidationFailure("hire_without_no_evidence",
                                        "Recommended hire when no_evidence == 0 for " + obs.opportunity(), obs.observation()));
                            }
                        }
                    }
                }
            }

            for (ExecutiveFinding e : exec) {
                if (e.basis_fields().isEmpty()) {
                    failures.add(new ValidationFailure("basis_fields", "Empty basis_fields", e.finding()));
                }
                for (String bf : e.basis_fields()) {
                    String leaf = bf.contains(".") ? bf.substring(bf.lastIndexOf('.') + 1) : bf;
                    if (!allowedKeys.contains(leaf)) {
                        failures.add(new ValidationFailure("basis_fields", "Unknown basis_field '" + bf + "'", e.finding()));
                    }
                }
            }

            Set<String> expectedActionIds = new HashSet<>();
            for (Map<String, Object> a : payload.actions()) {
                expectedActionIds.add(String.valueOf(a.get("id")));
            }
            if (!rationales.isEmpty() && !rationales.keySet().equals(expectedActionIds)) {
                failures.add(new ValidationFailure("action_rationales",
                        "Action rationale IDs do not match payload actions", rationales.keySet().toString()));
            }
        } catch (Exception ex) {
            failures.add(new ValidationFailure("validator_error", ex.getMessage(), ""));
        }

        return new ValidationResult(failures.isEmpty(), failures);
    }

    private Set<String> extractNormalizedNumbers(String text) {
        Set<String> nums = new HashSet<>();
        Matcher m = NUMBER_PATTERN.matcher(text);
        while (m.find()) {
            nums.add(normalizeNumber(m.group()));
        }
        return nums;
    }

    private String normalizeNumber(String raw) {
        if (raw.contains(".")) {
            String trimmed = raw.replaceAll("0+$", "").replaceAll("\\.$", "");
            return trimmed.isEmpty() ? "0" : trimmed;
        }
        return raw;
    }

    private List<String> readStringList(JsonNode node) {
        List<String> result = new ArrayList<>();
        if (node != null && node.isArray()) {
            for (JsonNode item : node) {
                String text = item.asText("").trim();
                if (!text.isEmpty()) result.add(text);
            }
        }
        return result;
    }

    AiInsightsResult buildFallback(StructuredMetricsPayload payload, boolean validationFailed) {
        Map<String, Object> snap = payload.snapshot();
        long total = toLong(snap.get("total_employees"));
        long active = toLong(snap.get("active_employees"));
        long inactive = toLong(snap.get("inactive_employees"));
        long pendingSkill = toLong(snap.get("pending_skill_validations"));
        long pendingAssess = toLong(snap.get("pending_assessment_validations"));
        long activePct = total > 0 ? Math.round((active * 100.0) / total) : 0;

        List<String> zeroActiveNames = new ArrayList<>();
        long zeroActiveTotal = 0;
        for (Map<String, Object> d : payload.departments()) {
            if (toLong(d.get("total")) > 0 && toLong(d.get("active")) == 0) {
                zeroActiveNames.add(String.valueOf(d.get("name")));
                zeroActiveTotal += toLong(d.get("total"));
            }
        }
        String capacityText = String.format(Locale.ROOT, "%s, %d active (%d%%), %d inactive.",
                pluralize(total, "employee record", "employee records"), active, activePct, inactive)
                + (zeroActiveNames.isEmpty() ? "" : " " + String.join(" and ", zeroActiveNames)
                + (zeroActiveNames.size() == 2 && zeroActiveTotal == 2
                        ? " have one employee each, and neither department currently has active employees."
                        : " have " + pluralize(zeroActiveTotal, "employee", "employees") + ", none active."));

        long totalReqOpp = 0;
        long totalMetOpp = 0;
        long totalInactOpp = 0;
        long totalPendingOpp = 0;
        long totalNoEvOpp = 0;
        List<String> oppReadyParts = new ArrayList<>();
        List<OpportunityObservation> oppObs = new ArrayList<>();
        for (Map<String, Object> opp : payload.opportunities()) {
            String name = String.valueOf(opp.get("name"));
            long reqTotal = toLong(opp.get("requirements_total"));
            @SuppressWarnings("unchecked")
            Map<String, Object> counts = (Map<String, Object>) opp.get("counts");
            long met = toLong(counts.get("requirement_met"));
            long inact = toLong(counts.get("met_by_inactive_only"));
            long pend = toLong(counts.get("pending_validation"));
            long below = toLong(counts.get("below_required"));
            long noEv = toLong(counts.get("no_evidence"));
            totalReqOpp += reqTotal;
            totalMetOpp += met;
            totalInactOpp += inact;
            totalPendingOpp += pend;
            totalNoEvOpp += noEv;
            oppReadyParts.add(name + ": " + met + " of " + reqTotal + " requirements met");

            String path = noEv > 0 ? "hire" : (pend > 0 ? "validate" : (below > 0 ? "train" : "internal_fill"));
            String obsText = String.format(Locale.ROOT,
                    "%s: %d of %d requirements met (%d met by inactive only, %d pending validation, %d below required, %d no evidence).",
                    name, met, reqTotal, inact, pend, below, noEv);
            oppObs.add(new OpportunityObservation(name, obsText, path, List.of("opportunities")));
        }

        long singleCount = toLong(payload.skill_coverage_summary().get("single_validated_holder_count"));
        @SuppressWarnings("unchecked")
        List<String> singleExamples = (List<String>) payload.skill_coverage_summary().getOrDefault("single_validated_holder_examples", List.of());

        List<ExecutiveFinding> exec = List.of(
                new ExecutiveFinding("capacity", capacityText, List.of("snapshot", "departments")),
                new ExecutiveFinding("opportunity_readiness",
                        oppReadyParts.isEmpty() ? "No open opportunities recorded." : String.join("; ", oppReadyParts) + ".",
                        List.of("opportunities")),
                new ExecutiveFinding("validation_backlog",
                        String.format(Locale.ROOT,
                                "%s and %s are pending. Of the %s, %d %s met by active employees, %d %s met by inactive employees only, %d %s pending validation, and %d %s no supporting evidence.",
                                pluralize(pendingSkill, "skill validation", "skill validations"),
                                pluralize(pendingAssess, "assessment validation", "assessment validations"),
                                pluralize(totalReqOpp, "opportunity skill requirement", "opportunity skill requirements"),
                                totalMetOpp, totalMetOpp == 1 ? "is" : "are",
                                totalInactOpp, totalInactOpp == 1 ? "is" : "are",
                                totalPendingOpp, totalPendingOpp == 1 ? "is" : "are",
                                totalNoEvOpp, totalNoEvOpp == 1 ? "has" : "have"),
                        List.of("snapshot", "opportunities")),
                new ExecutiveFinding("skill_risk",
                        pluralize(singleCount, "skill has", "skills have") + " a single validated active holder"
                                + (singleExamples.isEmpty() ? "." : " (e.g. " + String.join(", ", singleExamples.subList(0, Math.min(3, singleExamples.size()))) + ")."),
                        List.of("skill_coverage_summary"))
        );

        String notice = validationFailed
                ? "AI analysis was not included because it did not pass automated data validation."
                : "AI analysis was not included because the AI service did not respond.";

        return new AiInsightsResult(
                true,
                "EXECUTIVE SUMMARY (SYSTEM-GENERATED)",
                notice,
                null,
                exec,
                oppObs,
                Map.of()
        );
    }

    private long toLong(Object val) {
        return val instanceof Number n ? n.longValue() : 0L;
    }
}
