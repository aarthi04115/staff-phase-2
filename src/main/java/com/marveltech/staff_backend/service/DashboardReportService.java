package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.pdf.ReportPdfDocument;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.NumberFormat;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class DashboardReportService {

    private final DashboardService dashboardService;
    private final JdbcTemplate jdbcTemplate;

    public DashboardReportService(DashboardService dashboardService, JdbcTemplate jdbcTemplate) {
        this.dashboardService = dashboardService;
        this.jdbcTemplate = jdbcTemplate;
    }

    public byte[] createWorkforceReport() {
        List<ReportPdfDocument.Line> lines = new ArrayList<>();
        lines.add(line("STAFF Workforce Report", ReportPdfDocument.Style.TITLE));
        lines.add(line("MarvelTech | Generated " + LocalDate.now().format(DateTimeFormatter.ofPattern("dd MMM uuuu")),
                ReportPdfDocument.Style.SUBTITLE));
        lines.add(line("CURRENT WORKFORCE SNAPSHOT", ReportPdfDocument.Style.SECTION));

        Map<String, Object> summary = dashboardService.summary();
        addMetric(lines, "Employees", summary.get("employees"));
        addMetric(lines, "Departments", summary.get("departments"));
        addMetric(lines, "Skills in taxonomy", summary.get("skills"));
        addMetric(lines, "Open opportunities", summary.get("openOpportunities"));
        addMetric(lines, "Pending skill validations", summary.get("pendingSkillValidations"));
        addMetric(lines, "Pending assessment validations", summary.get("pendingAssessmentValidations"));
        addMetric(lines, "Demand forecasts", summary.get("forecasts"));

        lines.add(line("DEPARTMENT HEADCOUNT", ReportPdfDocument.Style.SECTION));
        lines.add(line(String.format(Locale.ROOT, "%-38s %12s %12s", "Department", "Employees", "Active"),
                ReportPdfDocument.Style.TABLE));
        lines.add(line("-".repeat(64), ReportPdfDocument.Style.TABLE));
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
        if (((Number) value(unassigned, "employee_count")).longValue() > 0) {
            departments.add(Map.of(
                    "department_name", "Unassigned / not mapped",
                    "employee_count", value(unassigned, "employee_count"),
                    "active_count", value(unassigned, "active_count")));
        }
        if (departments.isEmpty()) {
            lines.add(line("No department records are available.", ReportPdfDocument.Style.BODY));
        } else {
            for (Map<String, Object> row : departments) {
                lines.add(line(String.format(Locale.ROOT, "%-38s %12s %12s",
                        truncate(String.valueOf(value(row, "department_name")), 38),
                        number(value(row, "employee_count")), number(value(row, "active_count"))),
                        ReportPdfDocument.Style.TABLE));
            }
        }
        lines.add(line("Unassigned / not mapped includes employees without a department assignment.",
                ReportPdfDocument.Style.SUBTITLE));

        lines.add(line("TOP SKILL COVERAGE", ReportPdfDocument.Style.SECTION));
        lines.add(line("Skill | Employees with evidence | Average level | Active workforce coverage", ReportPdfDocument.Style.TABLE));
        List<Map<String, Object>> skillSummary = dashboardService.skillSummary(null);
        if (skillSummary.isEmpty()) {
            lines.add(line("No employee skill evidence is available.", ReportPdfDocument.Style.BODY));
        } else {
            for (Map<String, Object> row : skillSummary) {
                lines.add(line(String.format(Locale.ROOT, "%s | %s people | %s average | %s%% coverage",
                        value(row, "skill_name"), number(value(row, "employee_count")),
                        value(row, "average_proficiency"),
                        percentage(value(row, "coverage_percent"), value(row, "employee_count"))),
                        ReportPdfDocument.Style.TABLE));
            }
        }

        lines.add(line("Source: current STAFF database records at generation time.", ReportPdfDocument.Style.SUBTITLE));
        lines.add(line("This report summarizes workforce, skill evidence, and opportunity planning indicators.",
                ReportPdfDocument.Style.SUBTITLE));
        return ReportPdfDocument.render(lines);
    }

    private void addMetric(List<ReportPdfDocument.Line> lines, String label, Object value) {
        lines.add(line(label + ": " + number(value), ReportPdfDocument.Style.BODY));
    }

    private ReportPdfDocument.Line line(String value, ReportPdfDocument.Style style) {
        return new ReportPdfDocument.Line(value == null ? "" : value, style);
    }

    private Object value(Map<String, Object> row, String key) {
        return row.entrySet().stream()
                .filter(entry -> entry.getKey().equalsIgnoreCase(key))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElse("");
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
