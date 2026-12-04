package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.pdf.ReportPdfDocument;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.NumberFormat;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class DashboardReportService {

    private final DashboardService dashboardService;
    private final JdbcTemplate jdbcTemplate;
    private final WorkforceAiInsightsService aiInsightsService;

    public DashboardReportService(
            DashboardService dashboardService,
            JdbcTemplate jdbcTemplate,
            WorkforceAiInsightsService aiInsightsService) {
        this.dashboardService = dashboardService;
        this.jdbcTemplate = jdbcTemplate;
        this.aiInsightsService = aiInsightsService;
    }

    public byte[] createWorkforceReport() {
        List<ReportPdfDocument.Block> blocks = new ArrayList<>();
        String dateStr = ZonedDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM uuuu"));
        blocks.add(new ReportPdfDocument.HeaderBlock(
                "STAFF Workforce Intelligence Report",
                "MarvelTech | Generated " + dateStr,
                "CONFIDENTIAL"
        ));

        Map<String, Object> summary = dashboardService.summary();
        List<Map<String, Object>> departments = new ArrayList<>(jdbcTemplate.queryForList("""
                SELECT d.name AS department_name,
                       COUNT(e.id) AS employee_count,
                       SUM(CASE WHEN e.employment_status = 'ACTIVE' THEN 1 ELSE 0 END) AS active_count
                FROM departments d
                LEFT JOIN employees e ON e.department_id = d.id
                GROUP BY d.id, d.name
                ORDER BY active_count DESC, d.name
                LIMIT 25
                """));
        Map<String, Object> unassigned = jdbcTemplate.queryForMap("""
                SELECT COUNT(*) AS employee_count,
                       COALESCE(SUM(CASE WHEN employment_status = 'ACTIVE' THEN 1 ELSE 0 END), 0) AS active_count
                FROM employees
                WHERE department_id IS NULL
                """);
        long unassignedTotal = ((Number) value(unassigned, "employee_count")).longValue();
        if (unassignedTotal > 0) {
            departments.add(Map.of(
                    "department_name", "Unassigned / not mapped",
                    "employee_count", value(unassigned, "employee_count"),
                    "active_count", value(unassigned, "active_count")));
        }

        long totalEmployees = toLong(summary.get("employees"));
        long activeEmployees = departments.stream().mapToLong(d -> toLong(value(d, "active_count"))).sum();
        if (activeEmployees == 0 && totalEmployees > 0) {
            activeEmployees = totalEmployees;
        }
        long inactiveEmployees = Math.max(0L, totalEmployees - activeEmployees);
        long activePct = totalEmployees > 0 ? Math.round((activeEmployees * 100.0) / totalEmployees) : 0;

        blocks.add(new ReportPdfDocument.KpiGridBlock(List.of(
                new ReportPdfDocument.KpiCard("Total Employees", number(totalEmployees), "All workforce records"),
                new ReportPdfDocument.KpiCard("Active Employees", number(activeEmployees), activePct + "% of workforce"),
                new ReportPdfDocument.KpiCard("Inactive Employees", number(inactiveEmployees), "Non-active records"),
                new ReportPdfDocument.KpiCard("Open Opportunities", number(summary.get("openOpportunities")), "Open opportunities"),
                new ReportPdfDocument.KpiCard("Pending Skill Validations", number(summary.get("pendingSkillValidations")), "Pending skill validations"),
                new ReportPdfDocument.KpiCard("Pending Assessments", number(summary.get("pendingAssessmentValidations")), "Pending assessment validations")
        )));

        List<Map<String, Object>> capacity = safeCapacity();
        Map<String, Map<String, Object>> capByName = new LinkedHashMap<>();
        for (Map<String, Object> c : capacity) {
            capByName.put(String.valueOf(value(c, "department_name")), c);
        }

        blocks.add(new ReportPdfDocument.SectionBlock("DEPARTMENT HEADCOUNT", "Total, active, inactive employees, and average utilization by department"));
        if (departments.isEmpty()) {
            blocks.add(new ReportPdfDocument.BulletListBlock(List.of("No department records are available.")));
        } else {
            List<List<String>> deptRows = new ArrayList<>();
            for (Map<String, Object> row : departments) {
                String dName = String.valueOf(value(row, "department_name"));
                long dTotal = toLong(value(row, "employee_count"));
                long dActive = toLong(value(row, "active_count"));
                long dInactive = Math.max(0L, dTotal - dActive);
                Map<String, Object> cap = capByName.get(dName);
                String utilStr = dActive == 0
                        ? "n/a (no active employees)"
                        : (cap != null && cap.get("avg_utilization_percent") instanceof Number n
                        ? String.format(Locale.ROOT, "%.1f%%", n.doubleValue()) : "n/a");
                deptRows.add(List.of(dName, number(dTotal), number(dActive), number(dInactive), utilStr));
            }
            blocks.add(new ReportPdfDocument.TableBlock(
                    null,
                    List.of(
                            new ReportPdfDocument.TableCol("Department", 191f, false),
                            new ReportPdfDocument.TableCol("Total", 55f, true),
                            new ReportPdfDocument.TableCol("Active", 55f, true),
                            new ReportPdfDocument.TableCol("Inactive", 60f, true),
                            new ReportPdfDocument.TableCol("Avg utilization", 150f, true)
                    ),
                    deptRows
            ));
        }

        List<Map<String, Object>> allSkills = queryAllSkillCoverage(activeEmployees);
        int displayLimit = Math.min(8, allSkills.size());
        blocks.add(new ReportPdfDocument.SectionBlock(
                "SKILL COVERAGE (TOP " + displayLimit + " OF " + allSkills.size() + " SKILLS WITH EVIDENCE)",
                "Sorted by validated holders desc, avg level desc, name. Coverage = active validated / active (" + activeEmployees + ")."
        ));
        if (allSkills.isEmpty()) {
            blocks.add(new ReportPdfDocument.BulletListBlock(List.of("No employee skill evidence is available.")));
        } else {
            List<List<String>> skillRows = new ArrayList<>();
            for (Map<String, Object> row : allSkills.subList(0, displayLimit)) {
                long valHolders = toLong(value(row, "validated_holders"));
                long pendHolders = toLong(value(row, "pending_holders"));
                String covText = String.format(Locale.ROOT, "%d of %d active (%s%%)",
                        valHolders, activeEmployees, percentage(value(row, "coverage_percent"), valHolders));
                skillRows.add(List.of(
                        String.valueOf(value(row, "skill_name")),
                        number(valHolders),
                        number(pendHolders),
                        oneDecimal(value(row, "avg_validated_level")),
                        covText,
                        valHolders == 1 ? "Yes" : "No"
                ));
            }
            blocks.add(new ReportPdfDocument.TableBlock(
                    null,
                    List.of(
                            new ReportPdfDocument.TableCol("Skill", 130f, false),
                            new ReportPdfDocument.TableCol("Validated", 58f, true),
                            new ReportPdfDocument.TableCol("Pending", 52f, true),
                            new ReportPdfDocument.TableCol("Avg level (val.)", 83f, true),
                            new ReportPdfDocument.TableCol("Coverage", 138f, false),
                            new ReportPdfDocument.TableCol("Single", 50f, false)
                    ),
                    skillRows
            ));
        }

        // PAGE 2: AI WORKFORCE INTELLIGENCE
        blocks.add(new ReportPdfDocument.PageBreakBlock());
        List<Map<String, Object>> opportunitySkillGaps = queryOpportunitySkillGaps();

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("total_employees", totalEmployees);
        snapshot.put("active_employees", activeEmployees);
        snapshot.put("inactive_employees", inactiveEmployees);
        snapshot.put("open_opportunities", toLong(summary.get("openOpportunities")));
        snapshot.put("pending_skill_validations", toLong(summary.get("pendingSkillValidations")));
        snapshot.put("pending_assessment_validations", toLong(summary.get("pendingAssessmentValidations")));

        List<Map<String, Object>> deptPayload = buildDepartmentPayload(departments, capacity);
        List<String> singleValidatedSkills = allSkills.stream()
                .filter(s -> toLong(value(s, "validated_holders")) == 1)
                .map(s -> String.valueOf(value(s, "skill_name")))
                .toList();
        Map<String, Object> skillCovSummary = Map.of(
                "skills_with_evidence", allSkills.size(),
                "single_validated_holder_count", singleValidatedSkills.size(),
                "single_validated_holder_examples", singleValidatedSkills.subList(0, Math.min(5, singleValidatedSkills.size()))
        );
        List<Map<String, Object>> oppPayload = buildOpportunityPayload(opportunitySkillGaps);
        List<WorkforceAiInsightsService.DeterministicAction> deterministicActions =
                buildDeterministicActions(summary, departments, oppPayload, singleValidatedSkills);

        List<Map<String, Object>> actionPayload = deterministicActions.stream()
                .map(a -> Map.<String, Object>of("id", a.id(), "type", a.actionType(), "text", a.actionText()))
                .toList();

        Map<String, Object> definitions = Map.of(
                "coverage", "active employees with validated evidence / active employees",
                "level_scale", "1 to 5"
        );

        WorkforceAiInsightsService.StructuredMetricsPayload payload =
                new WorkforceAiInsightsService.StructuredMetricsPayload(
                        snapshot, deptPayload, skillCovSummary, oppPayload, actionPayload, definitions);
        WorkforceAiInsightsService.AiInsightsResult insights = aiInsightsService.generateInsights(payload);

        List<String> summaryLines = insights.executiveSummary().stream()
                .map(WorkforceAiInsightsService.ExecutiveFinding::finding)
                .toList();
        blocks.add(new ReportPdfDocument.CalloutBlock(insights.heading(), insights.notice(), summaryLines));

        blocks.add(new ReportPdfDocument.SectionBlock(
                "OPPORTUNITY-WISE SKILL GAP ANALYSIS",
                "Active employees with validated evidence compared against open opportunity requirements"
        ));
        if (oppPayload.isEmpty()) {
            blocks.add(new ReportPdfDocument.BulletListBlock(List.of("No open opportunity skill requirements recorded.")));
        } else {
            Map<String, String> obsByOpp = new LinkedHashMap<>();
            for (WorkforceAiInsightsService.OpportunityObservation o : insights.opportunityObservations()) {
                obsByOpp.put(o.opportunity(), o.observation());
            }
            for (Map<String, Object> opp : oppPayload) {
                String oppName = String.valueOf(opp.getOrDefault("name", "Opportunity"));
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> gaps = (List<Map<String, Object>>) opp.getOrDefault("gaps", List.of());
                @SuppressWarnings("unchecked")
                Map<String, Object> counts = (Map<String, Object>) opp.get("counts");
                List<List<String>> gapRows = new ArrayList<>();
                for (Map<String, Object> g : gaps) {
                    String gType = String.valueOf(g.getOrDefault("classification", ""));
                    String gLabel = switch (gType) {
                        case "requirement_met" -> "Requirement met";
                        case "met_by_inactive_only" -> "Met by inactive employee only";
                        case "pending_validation" -> "Pending validation";
                        case "below_required" -> "Below required";
                        default -> "No evidence";
                    };
                    Object best = g.get("best_validated_level");
                    gapRows.add(List.of(
                            String.valueOf(g.getOrDefault("skill", "")),
                            oneDecimal(g.get("required_level")),
                            String.valueOf(g.getOrDefault("active_meeting", 0)),
                            String.valueOf(g.getOrDefault("inactive_meeting", 0)),
                            best != null ? oneDecimal(best) : "-",
                            gLabel
                    ));
                }
                blocks.add(new ReportPdfDocument.TableBlock(
                        oppName,
                        List.of(
                                new ReportPdfDocument.TableCol("Required Skill", 130f, false),
                                new ReportPdfDocument.TableCol("Req.", 44f, true),
                                new ReportPdfDocument.TableCol("Active meet", 62f, true),
                                new ReportPdfDocument.TableCol("Inact. meet", 60f, true),
                                new ReportPdfDocument.TableCol("Best val.", 58f, true),
                                new ReportPdfDocument.TableCol("Gap Classification", 157f, false)
                        ),
                        gapRows
                ));
                String detSummary = String.format(Locale.ROOT,
                        "%d of %d requirements met; %d met by inactive only; %d pending validation; %d below required; %d no evidence.",
                        toLong(counts.get("requirement_met")),
                        toLong(opp.get("requirements_total")),
                        toLong(counts.get("met_by_inactive_only")),
                        toLong(counts.get("pending_validation")),
                        toLong(counts.get("below_required")),
                        toLong(counts.get("no_evidence")));
                List<String> oppNotes = new ArrayList<>();
                oppNotes.add(detSummary);
                String aiObs = obsByOpp.get(oppName);
                if (aiObs != null && !aiObs.isBlank() && !insights.fallback()) {
                    oppNotes.add("AI observation: " + aiObs);
                }
                blocks.add(new ReportPdfDocument.BulletListBlock(oppNotes));
            }
        }

        // PAGE 3: MANAGEMENT RECOMMENDATIONS & METHODOLOGY
        blocks.add(new ReportPdfDocument.PageBreakBlock());
        blocks.add(new ReportPdfDocument.SectionBlock(
                "PRIORITIZED MANAGEMENT ACTIONS",
                "Deterministic priority order: validation backlog, opportunity gaps, and workforce risks"
        ));
        List<List<String>> actionRows = new ArrayList<>();
        for (WorkforceAiInsightsService.DeterministicAction act : deterministicActions) {
            String rat = insights.actionRationales().get(act.id());
            String evidence = (rat != null && !rat.isBlank()) ? act.evidenceText() + " (" + rat + ")" : act.evidenceText();
            actionRows.add(List.of(
                    String.valueOf(act.priority()),
                    act.actionText(),
                    evidence,
                    act.actionType(),
                    act.owner()
            ));
        }
        blocks.add(new ReportPdfDocument.TableBlock(
                null,
                List.of(
                        new ReportPdfDocument.TableCol("Pri", 28f, true),
                        new ReportPdfDocument.TableCol("Recommended Action", 165f, false),
                        new ReportPdfDocument.TableCol("Supporting Evidence", 138f, false),
                        new ReportPdfDocument.TableCol("Action Type", 82f, false),
                        new ReportPdfDocument.TableCol("Suggested Owner", 98f, false)
                ),
                actionRows
        ));

        String generatedAt = ZonedDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM uuuu HH:mm z"));
        long pendSkill = toLong(summary.get("pendingSkillValidations"));
        List<String> methLines = new ArrayList<>();
        methLines.add("Source: STAFF MySQL database | Generated: " + generatedAt + " | Classification: Confidential");
        methLines.add("Definitions: Active employee = employment status ACTIVE. Validated = distinct active employees with validated evidence. Pending = distinct active employees with pending evidence and no validated evidence for that skill.");
        methLines.add("Gap & Coverage Scope: Both skill coverage and opportunity gap tables use active employees and validated evidence. Avg utilization = average allocation percentage across active department employees (n/a when 0 active). Level scale = 1.0 to 5.0.");
        if (pendSkill > 0) {
            methLines.add("Data Limitations: Skill coverage and opportunity gap results are provisional while " + pendSkill + " skill validations are pending. Headcount and department figures are not affected.");
        }
        if (insights.modelUsed() != null) {
            methLines.add("AI Model: Google Gemini (" + insights.modelUsed() + "). AI-generated content should be verified before acting.");
        }
        blocks.add(new ReportPdfDocument.CalloutBlock("METHODOLOGY & DATA LIMITATIONS", null, methLines));

        return ReportPdfDocument.renderBlocks(blocks);
    }

    private List<Map<String, Object>> buildDepartmentPayload(
            List<Map<String, Object>> departments, List<Map<String, Object>> capacity) {
        Map<String, Map<String, Object>> capByName = new LinkedHashMap<>();
        for (Map<String, Object> c : capacity) {
            capByName.put(String.valueOf(value(c, "department_name")), c);
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map<String, Object> d : departments) {
            String name = String.valueOf(value(d, "department_name"));
            long total = toLong(value(d, "employee_count"));
            long active = toLong(value(d, "active_count"));
            Map<String, Object> cap = capByName.get(name);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("name", name);
            row.put("total", total);
            row.put("active", active);
            row.put("inactive", Math.max(0L, total - active));
            row.put("allocation_sum_pct", cap != null ? value(cap, "total_allocation_percent") : null);
            row.put("avg_utilization_pct", cap != null ? value(cap, "avg_utilization_percent") : null);
            result.add(row);
        }
        return result;
    }

    private List<Map<String, Object>> buildSkillCoveragePayload(
            List<Map<String, Object>> skillSummary, long activeDenominator) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map<String, Object> s : skillSummary) {
            long valHolders = toLong(value(s, "validated_holders"));
            long totalHolders = toLong(value(s, "total_holders"));
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("skill", value(s, "skill_name"));
            row.put("holders", valHolders);
            row.put("pending_holders", toLong(value(s, "pending_holders")));
            row.put("active_denominator", activeDenominator);
            row.put("coverage_pct", value(s, "coverage_percent"));
            row.put("avg_level", value(s, "avg_validated_level"));
            row.put("single_holder", totalHolders == 1);
            result.add(row);
        }
        return result;
    }

    private List<Map<String, Object>> buildOpportunityPayload(List<Map<String, Object>> gapRows) {
        Map<String, List<Map<String, Object>>> byOpp = new LinkedHashMap<>();
        for (Map<String, Object> g : gapRows) {
            String oppTitle = String.valueOf(value(g, "opportunity_title"));
            long activeMeet = toLong(value(g, "active_meeting"));
            long inactiveMeet = toLong(value(g, "inactive_meeting"));
            long activeVal = toLong(value(g, "active_validated_count"));
            long activePend = toLong(value(g, "active_pending_count"));

            String cls = activeMeet > 0 ? "requirement_met"
                    : (inactiveMeet > 0 ? "met_by_inactive_only"
                    : (activePend > 0 && activeVal == 0 ? "pending_validation"
                    : (activeVal > 0 ? "below_required" : "no_evidence")));

            Map<String, Object> gap = new LinkedHashMap<>();
            gap.put("skill", value(g, "skill_name"));
            gap.put("required_level", value(g, "required_level"));
            gap.put("active_meeting", activeMeet);
            gap.put("inactive_meeting", inactiveMeet);
            gap.put("best_validated_level", activeVal > 0 ? value(g, "best_validated_level") : null);
            gap.put("classification", cls);
            byOpp.computeIfAbsent(oppTitle, k -> new ArrayList<>()).add(gap);
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map.Entry<String, List<Map<String, Object>>> e : byOpp.entrySet()) {
            long met = e.getValue().stream().filter(x -> "requirement_met".equals(x.get("classification"))).count();
            long inact = e.getValue().stream().filter(x -> "met_by_inactive_only".equals(x.get("classification"))).count();
            long pend = e.getValue().stream().filter(x -> "pending_validation".equals(x.get("classification"))).count();
            long below = e.getValue().stream().filter(x -> "below_required".equals(x.get("classification"))).count();
            long noEv = e.getValue().stream().filter(x -> "no_evidence".equals(x.get("classification"))).count();
            Map<String, Object> opp = new LinkedHashMap<>();
            opp.put("name", e.getKey());
            opp.put("requirements_total", e.getValue().size());
            opp.put("counts", Map.of(
                    "requirement_met", met,
                    "met_by_inactive_only", inact,
                    "pending_validation", pend,
                    "below_required", below,
                    "no_evidence", noEv
            ));
            opp.put("gaps", e.getValue());
            result.add(opp);
        }
        return result;
    }

    private List<Map<String, Object>> safeCapacity() {
        try {
            return dashboardService.capacity();
        } catch (Exception ex) {
            return List.of();
        }
    }

    private List<Map<String, Object>> queryAllSkillCoverage(long activeDenominator) {
        try {
            return jdbcTemplate.queryForList("""
                    SELECT emp_skill.skill_name,
                           SUM(emp_skill.has_validated) AS validated_holders,
                           SUM(CASE WHEN emp_skill.has_validated = 0 AND emp_skill.has_pending = 1 THEN 1 ELSE 0 END) AS pending_holders,
                           ROUND(AVG(emp_skill.validated_score), 1) AS avg_validated_level,
                           ROUND(SUM(emp_skill.has_validated) * 100.0 / NULLIF(?, 0), 1) AS coverage_percent
                    FROM (
                        SELECT es.employee_id,
                               s.id AS skill_id,
                               s.name AS skill_name,
                               MAX(CASE WHEN es.validation_status = 'VALIDATED' THEN 1 ELSE 0 END) AS has_validated,
                               MAX(CASE WHEN es.validation_status = 'PENDING' THEN 1 ELSE 0 END) AS has_pending,
                               MAX(CASE WHEN es.validation_status = 'VALIDATED' THEN sl.score_value END) AS validated_score
                        FROM employee_skills es
                        JOIN employees e ON e.id = es.employee_id
                        JOIN skills s ON s.id = es.skill_id
                        JOIN skill_levels sl ON sl.id = es.skill_level_id
                        WHERE e.employment_status = 'ACTIVE'
                          AND es.validation_status <> 'REJECTED'
                        GROUP BY es.employee_id, s.id, s.name
                    ) emp_skill
                    GROUP BY emp_skill.skill_id, emp_skill.skill_name
                    ORDER BY validated_holders DESC, avg_validated_level DESC, emp_skill.skill_name ASC
                    """, activeDenominator);
        } catch (Exception ex) {
            return List.of();
        }
    }

    private List<Map<String, Object>> queryOpportunitySkillGaps() {
        try {
            return jdbcTemplate.queryForList("""
                    SELECT o.title AS opportunity_title,
                           s.name AS skill_name,
                           req_lvl.score_value AS required_level,
                           COUNT(DISTINCT CASE WHEN e.employment_status = 'ACTIVE' AND es.validation_status = 'VALIDATED' AND emp_lvl.score_value >= req_lvl.score_value THEN es.employee_id END) AS active_meeting,
                           COUNT(DISTINCT CASE WHEN e.employment_status <> 'ACTIVE' AND es.validation_status = 'VALIDATED' AND emp_lvl.score_value >= req_lvl.score_value THEN es.employee_id END) AS inactive_meeting,
                           COUNT(DISTINCT CASE WHEN e.employment_status = 'ACTIVE' AND es.validation_status = 'VALIDATED' THEN es.employee_id END) AS active_validated_count,
                           COUNT(DISTINCT CASE WHEN e.employment_status = 'ACTIVE' AND es.validation_status = 'PENDING' THEN es.employee_id END) AS active_pending_count,
                           ROUND(MAX(CASE WHEN e.employment_status = 'ACTIVE' AND es.validation_status = 'VALIDATED' THEN emp_lvl.score_value END), 1) AS best_validated_level
                    FROM opportunities o
                    JOIN opportunity_skill_requirements osr ON osr.opportunity_id = o.id
                    JOIN skills s ON s.id = osr.skill_id
                    JOIN skill_levels req_lvl ON req_lvl.id = osr.required_level_id
                    LEFT JOIN employee_skills es ON es.skill_id = osr.skill_id AND es.validation_status <> 'REJECTED'
                    LEFT JOIN employees e ON e.id = es.employee_id
                    LEFT JOIN skill_levels emp_lvl ON emp_lvl.id = es.skill_level_id
                    WHERE o.status = 'OPEN'
                    GROUP BY o.id, o.title, s.id, s.name, req_lvl.score_value
                    ORDER BY active_meeting ASC, required_level DESC, o.title
                    LIMIT 25
                    """);
        } catch (Exception ex) {
            return List.of();
        }
    }

    private List<WorkforceAiInsightsService.DeterministicAction> buildDeterministicActions(
            Map<String, Object> summary,
            List<Map<String, Object>> departments,
            List<Map<String, Object>> oppPayload,
            List<String> singleValidatedSkills) {
        List<WorkforceAiInsightsService.DeterministicAction> actions = new ArrayList<>();
        int pri = 1;

        long pendSkill = toLong(summary.get("pendingSkillValidations"));
        if (pendSkill > 0) {
            actions.add(new WorkforceAiInsightsService.DeterministicAction(
                    "A" + pri, pri++,
                    "Review " + WorkforceAiInsightsService.pluralize(pendSkill, "pending skill validation", "pending skill validations"),
                    "Skill coverage and gap results are provisional until reviewed",
                    "Validate", "HR / Managers"));
        }
        long pendAssess = toLong(summary.get("pendingAssessmentValidations"));
        if (pendAssess > 0) {
            actions.add(new WorkforceAiInsightsService.DeterministicAction(
                    "A" + pri, pri++,
                    "Review " + WorkforceAiInsightsService.pluralize(pendAssess, "pending assessment result", "pending assessment results"),
                    "Verified proficiency updates are delayed",
                    "Validate", "Learning & Development"));
        }

        for (Map<String, Object> opp : oppPayload) {
            String oppName = String.valueOf(opp.get("name"));
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> gaps = (List<Map<String, Object>>) opp.get("gaps");
            for (Map<String, Object> g : gaps) {
                String cls = String.valueOf(g.get("classification"));
                String skill = String.valueOf(g.get("skill"));
                String req = oneDecimal(g.get("required_level"));
                long activeMeet = toLong(g.get("active_meeting"));
                if ("pending_validation".equals(cls)) {
                    actions.add(new WorkforceAiInsightsService.DeterministicAction(
                            "A" + pri, pri++,
                            "Validate pending evidence for " + skill + " (" + oppName + ")",
                            "Required " + req + ", " + activeMeet + " active meeting, pending evidence exists",
                            "Validate", "HR / Managers"));
                } else if ("no_evidence".equals(cls)) {
                    actions.add(new WorkforceAiInsightsService.DeterministicAction(
                            "A" + pri, pri++,
                            "Source " + skill + " for " + oppName,
                            "Required " + req + ", " + activeMeet + " active meeting, no evidence recorded",
                            "Hire / source", "Talent Acquisition"));
                } else if ("below_required".equals(cls)) {
                    actions.add(new WorkforceAiInsightsService.DeterministicAction(
                            "A" + pri, pri++,
                            "Train team on " + skill + " for " + oppName,
                            "Required " + req + ", " + activeMeet + " active meeting, below required",
                            "Train", "Department Leads"));
                } else if ("met_by_inactive_only".equals(cls)) {
                    actions.add(new WorkforceAiInsightsService.DeterministicAction(
                            "A" + pri, pri++,
                            "Backfill " + skill + " for " + oppName,
                            "Required " + req + ", met by inactive employee only",
                            "Investigate", "HR"));
                }
            }
        }

        List<String> zeroActiveDepts = new ArrayList<>();
        long zeroActiveTotal = 0;
        for (Map<String, Object> d : departments) {
            if (toLong(value(d, "employee_count")) > 0 && toLong(value(d, "active_count")) == 0) {
                zeroActiveDepts.add(String.valueOf(value(d, "department_name")));
                zeroActiveTotal += toLong(value(d, "employee_count"));
            }
        }
        if (!zeroActiveDepts.isEmpty()) {
            actions.add(new WorkforceAiInsightsService.DeterministicAction(
                    "A" + pri, pri++,
                    "Review " + WorkforceAiInsightsService.pluralize(zeroActiveTotal, "inactive employee", "inactive employees")
                            + " in " + String.join(" and ", zeroActiveDepts),
                    "Department(s) have no active employees",
                    "Investigate", "HR"));
        }

        if (!singleValidatedSkills.isEmpty()) {
            String named = String.join(", ", singleValidatedSkills);
            actions.add(new WorkforceAiInsightsService.DeterministicAction(
                    "A" + pri, pri++,
                    "Cross-train single-holder skills: " + named,
                    WorkforceAiInsightsService.pluralize(singleValidatedSkills.size(), "skill", "skills") + " with 1 validated active holder",
                    "Reallocate", "Department Leads"));
        }

        return actions;
    }

    private String oneDecimal(Object val) {
        if (val instanceof Number n) {
            return String.format(Locale.ROOT, "%.1f", n.doubleValue());
        }
        return "-";
    }

    private void appendAiSection(List<ReportPdfDocument.Line> lines, String title, String notice, List<String> bullets) {
        lines.add(line(title, ReportPdfDocument.Style.SECTION));
        if (notice != null && !notice.isBlank()) {
            lines.add(line(notice, ReportPdfDocument.Style.SUBTITLE));
        }
        if (bullets == null || bullets.isEmpty()) {
            lines.add(line("No insights available for this section.", ReportPdfDocument.Style.BODY));
            return;
        }
        for (String bullet : bullets) {
            lines.add(line("- " + bullet, ReportPdfDocument.Style.BODY));
        }
    }

    private long toLong(Object val) {
        return val instanceof Number n ? n.longValue() : 0L;
    }

    private void addMetric(List<ReportPdfDocument.Line> lines, String label, Object value) {
        lines.add(line(label + ": " + number(value), ReportPdfDocument.Style.BODY));
    }

    private ReportPdfDocument.Line line(String value, ReportPdfDocument.Style style) {
        return new ReportPdfDocument.Line(value == null ? "" : value, style);
    }

    private Object value(Map<String, Object> row, String key) {
        for (Map.Entry<String, Object> entry : row.entrySet()) {
            if (entry.getKey().equalsIgnoreCase(key)) {
                return entry.getValue() != null ? entry.getValue() : "";
            }
        }
        return "";
    }

    private String number(Object value) {
        if (value instanceof Number numeric) {
            double decimal = numeric.doubleValue();
            if (decimal == Math.rint(decimal)) {
                return NumberFormat.getIntegerInstance(Locale.US).format(numeric.longValue());
            }
            DecimalFormat format = new DecimalFormat("#,##0.##", DecimalFormatSymbols.getInstance(Locale.US));
            return format.format(decimal);
        }
        return value == null ? "0" : value.toString();
    }

    private String percentage(Object value, Object evidenceCount) {
        if (value instanceof Number percent && percent.doubleValue() == 0
                && evidenceCount instanceof Number count && count.longValue() > 0) {
            return "<0.1";
        }
        return number(value);
    }

    private String truncate(String value, int max) {
        if (value.length() <= max) return value;
        return value.substring(0, max - 3) + "...";
    }
}
