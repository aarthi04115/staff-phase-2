-- Step 1: verify that the official MySQL Employees sample database is loaded.
--
-- Load it first:
--   git clone https://github.com/datacharmer/test_db.git
--   cd test_db
--   mysql -u root -p < employees.sql
--
-- Then run this script:
--   mysql -u root -p < db/import/01_load_test_db.sql

SELECT
    COUNT(*) AS source_employees
FROM employees.employees;

SELECT
    COUNT(*) AS source_departments
FROM employees.departments;

SELECT
    COUNT(*) AS source_salaries
FROM employees.salaries;

SELECT
    COUNT(*) AS source_titles
FROM employees.titles;
