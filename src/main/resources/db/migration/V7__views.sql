CREATE OR REPLACE VIEW v_employee_skill_matrix AS
SELECT
    e.id AS employee_id,
    CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
    d.name AS department_name,
    c.name AS category_name,
    s.name AS skill_name,
    sl.name AS proficiency_level,
    sl.score_value AS proficiency_score,
    es.assessor_type,
    es.validation_status,
    es.last_assessed_date
FROM employees e
JOIN employee_skills es ON es.employee_id = e.id
JOIN skills s ON s.id = es.skill_id
JOIN skill_categories c ON c.id = s.category_id
JOIN skill_levels sl ON sl.id = es.skill_level_id
LEFT JOIN departments d ON d.id = e.department_id;

CREATE OR REPLACE VIEW v_skill_gap AS
SELECT
    e.id AS employee_id,
    CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
    jt.title AS target_job_title,
    s.name AS skill_name,
    rl.name AS required_level,
    rl.score_value AS required_score,
    COALESCE(cur.current_score, 0) AS current_score,
    GREATEST(rl.score_value - COALESCE(cur.current_score, 0), 0) AS gap
FROM employees e
JOIN job_requirements jr ON jr.job_title_id = e.job_title_id
JOIN job_titles jt ON jt.id = e.job_title_id
JOIN skills s ON s.id = jr.skill_id
JOIN skill_levels rl ON rl.id = jr.required_level_id
LEFT JOIN (
    SELECT es.employee_id, es.skill_id, MAX(sl.score_value) AS current_score
    FROM employee_skills es
    JOIN skill_levels sl ON sl.id = es.skill_level_id
    WHERE es.validation_status <> 'REJECTED'
    GROUP BY es.employee_id, es.skill_id
) cur ON cur.employee_id = e.id AND cur.skill_id = jr.skill_id;

CREATE OR REPLACE VIEW v_department_capacity AS
SELECT
    d.id AS department_id,
    d.name AS department_name,
    COUNT(DISTINCT e.id) AS headcount,
    COALESCE(SUM(CASE WHEN a.status IN ('PLANNED', 'ACTIVE') THEN a.allocation_percent ELSE 0 END), 0) AS total_allocation_percent,
    CASE
        WHEN COUNT(DISTINCT e.id) = 0 THEN 0
        ELSE ROUND(
            COALESCE(SUM(CASE WHEN a.status IN ('PLANNED', 'ACTIVE') THEN a.allocation_percent ELSE 0 END), 0)
            / COUNT(DISTINCT e.id), 2)
    END AS avg_utilization_percent
FROM departments d
LEFT JOIN employees e ON e.department_id = d.id AND e.employment_status = 'ACTIVE'
LEFT JOIN allocations a ON a.employee_id = e.id
GROUP BY d.id, d.name;

CREATE OR REPLACE VIEW v_opportunity_match AS
SELECT
    om.id AS match_id,
    o.id AS opportunity_id,
    o.title AS opportunity_title,
    o.status AS opportunity_status,
    e.id AS employee_id,
    CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
    d.name AS department_name,
    om.match_score,
    om.gaps_count,
    om.match_status
FROM opportunity_matches om
JOIN opportunities o ON o.id = om.opportunity_id
JOIN employees e ON e.id = om.employee_id
LEFT JOIN departments d ON d.id = e.department_id;
