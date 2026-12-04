package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.repository.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final SkillRepository skillRepository;
    private final OpportunityRepository opportunityRepository;
    private final EmployeeSkillRepository employeeSkillRepository;
    private final EmployeeAssessmentRepository employeeAssessmentRepository;
    private final DemandForecastRepository forecastRepository;
    private final JdbcTemplate jdbcTemplate;

    public DashboardService(EmployeeRepository employeeRepository,
                            DepartmentRepository departmentRepository,
                            SkillRepository skillRepository,
                            OpportunityRepository opportunityRepository,
                            EmployeeSkillRepository employeeSkillRepository,
                            EmployeeAssessmentRepository employeeAssessmentRepository,
                            DemandForecastRepository forecastRepository,
                            JdbcTemplate jdbcTemplate) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.skillRepository = skillRepository;
        this.opportunityRepository = opportunityRepository;
        this.employeeSkillRepository = employeeSkillRepository;
        this.employeeAssessmentRepository = employeeAssessmentRepository;
        this.forecastRepository = forecastRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    public Map<String, Object> summary() {
        Map<String, Object> row = jdbcTemplate.queryForMap("""
                SELECT
                    (SELECT COUNT(*) FROM employees) AS employees,
                    (SELECT COUNT(*) FROM departments) AS departments,
                    (SELECT COUNT(*) FROM skills) AS skills,
                    (SELECT COUNT(*) FROM opportunities WHERE status = 'OPEN') AS open_opportunities,
                    (SELECT COUNT(*) FROM employee_skills WHERE validation_status = 'PENDING') AS pending_skill_validations,
                    (SELECT COUNT(*) FROM employee_assessments WHERE validation_status = 'PENDING') AS pending_assessment_validations,
                    (SELECT COUNT(*) FROM demand_forecasts) AS forecasts
                """);
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("employees", row.get("employees"));
        summary.put("departments", row.get("departments"));
        summary.put("skills", row.get("skills"));
        summary.put("openOpportunities", row.get("open_opportunities"));
        summary.put("pendingSkillValidations", row.get("pending_skill_validations"));
        summary.put("pendingAssessmentValidations", row.get("pending_assessment_validations"));
        summary.put("forecasts", row.get("forecasts"));
        return summary;
    }

    public Map<String, Object> skillMatrix(Long departmentId, Long skillId, String status, int page, int size) {
        StringBuilder where = new StringBuilder(" WHERE 1 = 1");
        List<Object> params = new ArrayList<>();
        if (departmentId != null) {
            where.append(" AND e.department_id = ?");
            params.add(departmentId);
        }
        if (skillId != null) {
            where.append(" AND es.skill_id = ?");
            params.add(skillId);
        }
        if (status != null && !status.isBlank()) {
            where.append(" AND es.validation_status = ?");
            params.add(status.toUpperCase());
        }

        String from = """
                FROM employee_skills es
                JOIN employees e ON e.id = es.employee_id
                JOIN skills s ON s.id = es.skill_id
                JOIN skill_categories c ON c.id = s.category_id
                JOIN skill_levels sl ON sl.id = es.skill_level_id
                LEFT JOIN departments d ON d.id = e.department_id
                """;

        Long total = jdbcTemplate.queryForObject("SELECT COUNT(*)" + from + where, Long.class, params.toArray());

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(size);
        pageParams.add((long) page * size);

        List<Map<String, Object>> content = jdbcTemplate.queryForList("""
                SELECT e.id AS employee_id,
                       CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
                       d.name AS department_name,
                       c.name AS category_name,
                       s.name AS skill_name,
                       sl.name AS proficiency_level,
                       sl.score_value AS proficiency_score,
                       es.assessor_type,
                       es.validation_status,
                       es.last_assessed_date
                """ + from + where + " ORDER BY e.last_name, e.first_name, s.name LIMIT ? OFFSET ?",
                pageParams.toArray());

        return page(content, total == null ? 0 : total, page, size);
    }

    public List<Map<String, Object>> departments() {
        return jdbcTemplate.queryForList("SELECT id, name FROM departments ORDER BY name");
    }

    public List<Map<String, Object>> skillSummary(Long departmentId) {
        // Keep an explicit line break around the optional clause. Without it, the
        // following GROUP BY text can be joined to the parameter marker when the
        // query is assembled for MariaDB.
        String departmentFilter = departmentId == null ? "\n" : "\n AND e.department_id = ?\n";
        String activeHeadcount = departmentId == null
                ? "SELECT COUNT(*) FROM employees WHERE employment_status = 'ACTIVE'"
                : "SELECT COUNT(*) FROM employees WHERE department_id = ? AND employment_status = 'ACTIVE'";

        String sql = """
                SELECT s.name AS skill_name,
                       COUNT(*) AS employee_count,
                       ROUND(AVG(employee_skill.current_score), 1) AS average_proficiency,
                       ROUND(COUNT(*) * 100.0 / NULLIF((
                """ + activeHeadcount + """
                ), 0), 1) AS coverage_percent
                FROM (
                    SELECT es.employee_id,
                           es.skill_id,
                           COALESCE(
                               MAX(CASE WHEN es.validation_status = 'VALIDATED' THEN sl.score_value END),
                               MAX(sl.score_value)
                           ) AS current_score
                    FROM employee_skills es
                    JOIN skill_levels sl ON sl.id = es.skill_level_id
                    WHERE es.validation_status <> 'REJECTED'
                    GROUP BY es.employee_id, es.skill_id
                ) employee_skill
                JOIN employees e ON e.id = employee_skill.employee_id
                JOIN skills s ON s.id = employee_skill.skill_id
                WHERE e.employment_status = 'ACTIVE'
                """ + departmentFilter + """
                GROUP BY s.id, s.name
                ORDER BY employee_count DESC, s.name
                LIMIT 8
                """;

        List<Object> params = new ArrayList<>();
        if (departmentId != null) {
            params.add(departmentId);
            params.add(departmentId);
        }
        return jdbcTemplate.queryForList(sql, params.toArray());
    }

    public Map<String, Object> skillGaps(Long departmentId, int page, int size) {
        StringBuilder where = new StringBuilder(" WHERE rl.score_value > COALESCE(cur.current_score, 0)");
        List<Object> params = new ArrayList<>();
        if (departmentId != null) {
            where.append(" AND e.department_id = ?");
            params.add(departmentId);
        }

        String from = """
                FROM employees e
                LEFT JOIN departments d ON d.id = e.department_id
                JOIN job_titles jt ON jt.id = e.job_title_id
                JOIN job_requirements jr ON jr.job_title_id = e.job_title_id
                JOIN skills s ON s.id = jr.skill_id
                JOIN skill_levels rl ON rl.id = jr.required_level_id
                LEFT JOIN (
                    SELECT es.employee_id, es.skill_id, MAX(sl.score_value) AS current_score
                    FROM employee_skills es
                    JOIN skill_levels sl ON sl.id = es.skill_level_id
                    WHERE es.validation_status <> 'REJECTED'
                    GROUP BY es.employee_id, es.skill_id
                ) cur ON cur.employee_id = e.id AND cur.skill_id = jr.skill_id
                """;

        Long total = jdbcTemplate.queryForObject("SELECT COUNT(*)" + from + where, Long.class, params.toArray());

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(size);
        pageParams.add((long) page * size);

        List<Map<String, Object>> content = jdbcTemplate.queryForList("""
                SELECT e.id AS employee_id,
                       CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
                       d.name AS department_name,
                       jt.title AS target_job_title,
                       s.name AS skill_name,
                       rl.name AS required_level,
                       rl.score_value AS required_score,
                       COALESCE(cur.current_score, 0) AS current_score,
                       GREATEST(rl.score_value - COALESCE(cur.current_score, 0), 0) AS gap
                """ + from + where + " ORDER BY gap DESC, employee_name LIMIT ? OFFSET ?",
                pageParams.toArray());

        return page(content, total == null ? 0 : total, page, size);
    }

    public List<Map<String, Object>> capacity() {
        return jdbcTemplate.queryForList("SELECT * FROM v_department_capacity ORDER BY department_name");
    }

    public List<Map<String, Object>> opportunityMatches(Long opportunityId) {
        if (opportunityId == null) {
            return jdbcTemplate.queryForList("""
                    SELECT * FROM v_opportunity_match
                    ORDER BY match_score DESC
                    LIMIT 100
                    """);
        }
        return jdbcTemplate.queryForList("""
                SELECT * FROM v_opportunity_match
                WHERE opportunity_id = ?
                ORDER BY match_score DESC
                """, opportunityId);
    }

    private Map<String, Object> page(List<Map<String, Object>> content, long total, int page, int size) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("content", content);
        result.put("page", page);
        result.put("size", size);
        result.put("totalElements", total);
        return result;
    }
}
