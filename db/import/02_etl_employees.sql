-- Step 2: transform the official sample data into the STAFF schema.
-- Run after Flyway has created the schema in staff_db.
-- The import is idempotent; employees are matched on source_emp_no.

USE staff_db;

INSERT INTO departments (company_id, name, description)
SELECT 1, d.dept_name, CONCAT('Imported from MySQL sample (', d.dept_no, ')')
FROM employees.departments d
ON DUPLICATE KEY UPDATE description = VALUES(description);

INSERT INTO job_titles (title, description)
SELECT DISTINCT t.title, 'Imported from MySQL sample'
FROM employees.titles t
WHERE t.to_date = '9999-01-01'
ON DUPLICATE KEY UPDATE description = VALUES(description);

INSERT INTO employees (
    source_emp_no,
    first_name,
    last_name,
    email,
    birth_date,
    gender,
    hire_date,
    department_id,
    job_title_id,
    employment_status
)
SELECT
    e.emp_no,
    e.first_name,
    e.last_name,
    CONCAT(e.emp_no, '@marveltech.example'),
    e.birth_date,
    e.gender,
    e.hire_date,
    d.id,
    jt.id,
    'ACTIVE'
FROM employees.employees e
LEFT JOIN employees.dept_emp de
    ON de.emp_no = e.emp_no AND de.to_date = '9999-01-01'
LEFT JOIN employees.departments dd
    ON dd.dept_no = de.dept_no
LEFT JOIN departments d
    ON d.company_id = 1
   AND d.name COLLATE utf8mb4_unicode_ci = CONVERT(dd.dept_name USING utf8mb4) COLLATE utf8mb4_unicode_ci
LEFT JOIN employees.titles t
    ON t.emp_no = e.emp_no AND t.to_date = '9999-01-01'
LEFT JOIN job_titles jt
    ON jt.title COLLATE utf8mb4_unicode_ci = CONVERT(t.title USING utf8mb4) COLLATE utf8mb4_unicode_ci
ON DUPLICATE KEY UPDATE
    first_name = VALUES(first_name),
    last_name = VALUES(last_name),
    birth_date = VALUES(birth_date),
    gender = VALUES(gender),
    hire_date = VALUES(hire_date),
    department_id = VALUES(department_id),
    job_title_id = VALUES(job_title_id),
    employment_status = VALUES(employment_status);

UPDATE employees e
JOIN (
    SELECT de.emp_no AS employee_emp_no, dm.emp_no AS manager_emp_no
    FROM employees.dept_emp de
    JOIN employees.dept_manager dm
        ON dm.dept_no = de.dept_no AND dm.to_date = '9999-01-01'
    WHERE de.to_date = '9999-01-01'
) m ON m.employee_emp_no = e.source_emp_no
JOIN employees mgr ON mgr.source_emp_no = m.manager_emp_no
SET e.manager_id = mgr.id
WHERE e.source_emp_no IS NOT NULL
  AND mgr.id <> e.id;

SELECT
    COUNT(*) AS imported_employees,
    COUNT(department_id) AS with_department,
    COUNT(job_title_id) AS with_job_title,
    COUNT(manager_id) AS with_manager
FROM employees
WHERE source_emp_no IS NOT NULL;
