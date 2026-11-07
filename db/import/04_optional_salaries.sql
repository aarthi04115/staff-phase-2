-- Optional step 4: import salary history (about 2.8 million rows).
-- This can take several minutes and substantially increases database size.

USE staff_db;

INSERT INTO salaries (employee_id, amount, from_date, to_date)
SELECT e.id, s.salary, s.from_date, s.to_date
FROM employees.salaries s
JOIN employees e ON e.source_emp_no = s.emp_no
WHERE NOT EXISTS (
    SELECT 1
    FROM salaries existing
    WHERE existing.employee_id = e.id
      AND existing.from_date = s.from_date
      AND existing.to_date = s.to_date
);

SELECT COUNT(*) AS imported_salary_rows FROM salaries;
