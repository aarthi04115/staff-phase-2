-- Step 3: assign a realistic spread of skills to a subset of imported employees.
-- The full 300,000-employee dataset is intentionally left unrated so that the
-- skills matrix and dashboard queries stay fast during development.

USE staff_db;

INSERT IGNORE INTO employee_skills (
    employee_id,
    skill_id,
    skill_level_id,
    assessor_type,
    validation_status,
    last_assessed_date,
    evidence_note
)
SELECT
    e.id,
    s.id,
    ((e.id + s.id) % 5) + 1,
    'SELF',
    'PENDING',
    CURDATE(),
    'Generated demo rating for imported employee'
FROM (
    SELECT id
    FROM employees
    WHERE source_emp_no IS NOT NULL
    ORDER BY id
    LIMIT 250
) e
JOIN skills s ON s.active = b'1'
WHERE (e.id + s.id) % 4 = 0;

SELECT
    COUNT(*) AS generated_skill_ratings
FROM employee_skills
WHERE evidence_note = 'Generated demo rating for imported employee';
