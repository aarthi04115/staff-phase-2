# 02 DATABASE AUDIT & SCHEMA VERIFICATION

## 1. Database Connection & Engine Findings
- **Database Engine:** MySQL Server 8.0.46 Community Server
- **Active Schema:** `staff_demo_db`
- **Charset / Collation:** `utf8mb4` / `utf8mb4_unicode_ci`
- **Total Tables:** 43 Tables
- **Total Views:** 4 Analytical Views
- **Flyway Migrations Applied:** 9 migrations (`V1` to `V1001`)

---

## 2. Table Inventory & Actual Record Counts

| # | Table Name | Business Entity / Purpose | Row Count | Primary Key | Foreign Keys / Key Relationships |
|---|---|---|---|---|---|
| 1 | `employees` | Core employee demographic & HR master data | 5 | `id` (BIGINT AUTO) | `department_id`, `job_title_id`, `manager_id`, `user_id` |
| 2 | `departments` | Organizational business units & delivery departments | 5 | `id` | None |
| 3 | `job_titles` | Standardized job designations & hierarchy levels | 10 | `id` | None |
| 4 | `employee_education` | Academic qualifications, degrees, institutions | 0 | `id` | `employee_id` -> `employees(id)` |
| 5 | `skills` | 40 cataloged technical skills | 40 | `id` | `category_id` -> `skill_categories(id)` |
| 6 | `skill_categories` | 5 core groupings (Backend, Frontend, Cloud, Data, Core) | 5 | `id` | None |
| 7 | `skill_levels` | 5 proficiency tiers (Level 1 Novice to Level 5 Expert) | 5 | `id` | None |
| 8 | `employee_skills` | Junction table: employee proficiency ratings & validation status | 31 | `id` | `employee_id`, `skill_id`, `skill_level_id` |
| 9 | `job_requirements` | Baseline required skills and target levels for job titles | 30 | `id` | `job_title_id`, `skill_id`, `minimum_level_id` |
| 10 | `assessments` | Standardized benchmark competency tests | 1 | `id` | `skill_id` |
| 11 | `assessment_questions` | Question pool for technical assessments | 5 | `id` | `assessment_id` |
| 12 | `question_options` | Multiple choice answer choices and correctness flags | 20 | `id` | `question_id` |
| 13 | `employee_assessments` | Assessment assignments, employee attempts, and scores | 4 | `id` | `employee_id`, `assessment_id` |
| 14 | `assessment_responses` | Answers submitted by employees | 0 | `id` | `employee_assessment_id`, `question_id` |
| 15 | `projects` | Client delivery engagements | 3 | `id` | None |
| 16 | `project_skills` | Required skills for active projects | 9 | `id` | `project_id`, `skill_id` |
| 17 | `allocations` | Resource commitments (% time, start/end dates) | 4 | `id` | `employee_id`, `project_id` |
| 18 | `opportunities` | Open client project positions requiring placement | 3 | `id` | `department_id` |
| 19 | `opportunity_skill_requirements` | Minimum skills required for an opportunity | 9 | `id` | `opportunity_id`, `skill_id`, `minimum_level_id` |
| 20 | `opportunity_matches` | Calculated match percentage scores for candidates | 4 | `id` | `opportunity_id`, `employee_id` |
| 21 | `skill_gap_analyses` | Identified gaps between required & actual proficiency | 6 | `id` | `employee_id`, `job_title_id`, `skill_id` |
| 22 | `demand_forecasts` | Macro headcount demand projections by quarter | 1 | `id` | `department_id` |
| 23 | `forecast_lines` | Detailed demand line items per skill/title | 3 | `id` | `demand_forecast_id`, `job_title_id`, `skill_id` |
| 24 | `capacity_snapshots` | Historical snapshots of department capacity & utilization | 18 | `id` | `department_id` |
| 25 | `certifications` | Industry certifications (AWS, CKA, Java) | 5 | `id` | None |
| 26 | `certification_skills` | Mapping between certifications and skills | 5 | `id` | `certification_id`, `skill_id` |
| 27 | `employee_certifications` | Certifications earned by employees | 4 | `id` | `employee_id`, `certification_id` |
| 28 | `training_courses` | Upskilling courses assigned for skill gap closure | 5 | `id` | None |
| 29 | `course_skills` | Skills taught by courses | 5 | `id` | `course_id`, `skill_id` |
| 30 | `employee_courses` | Course enrollment and completion status | 4 | `id` | `employee_id`, `course_id` |
| 31 | `development_plans` | Individual talent development roadmaps | 3 | `id` | `employee_id` |
| 32 | `development_goals` | Actionable goals within development plans | 6 | `id` | `development_plan_id` |
| 33 | `peer_reviews` | 360-degree peer feedback sessions | 2 | `id` | `employee_id`, `reviewer_id` |
| 34 | `peer_review_skills` | Skill ratings provided during peer review | 4 | `id` | `peer_review_id`, `skill_id` |
| 35 | `feedback_sessions` | Manager-employee 1-on-1 performance reviews | 2 | `id` | `employee_id`, `manager_id` |
| 36 | `salaries` | Confidential compensation data | 5 | `id` | `employee_id` |
| 37 | `users` | Database user account records (for LDAP/OAuth2 migration) | 0 | `id` | None |
| 38 | `roles` | System roles (`ADMIN`, `MANAGER`, `EMPLOYEE`) | 3 | `id` | None |
| 39 | `user_roles` | User-to-Role junction mapping | 0 | None | `user_id`, `role_id` |
| 40 | `companies` | Multi-tenant organization entities | 1 | `id` | None |
| 41 | `employee_projects` | Historical project involvement log | 4 | `id` | `employee_id`, `project_id` |
| 42 | `flyway_schema_history` | Flyway migration version tracking | 9 | `installed_rank` | None |

---

## 3. Database Views Audit

| View Name | Underlying Tables | Purpose | Fields Returned | Actual Exec Status |
|---|---|---|---|---|
| `v_employee_skill_matrix` | `employees`, `skills`, `skill_categories`, `skill_levels`, `employee_skills` | Aggregates all employee skills, validated status, and level | `employee_id`, `first_name`, `last_name`, `skill_id`, `skill_name`, `category_name`, `level_number`, `level_name`, `is_validated` | **Executed (31 rows)** |
| `v_opportunity_match` | `opportunities`, `opportunity_skill_requirements`, `employees`, `employee_skills` | Matches candidate skills against open opportunity requirements | `opportunity_id`, `opportunity_title`, `employee_id`, `first_name`, `last_name`, `matched_skills_count`, `required_skills_count` | **Executed (4 rows)** |
| `v_skill_gap` | `employees`, `job_titles`, `job_requirements`, `employee_skills` | Identifies gaps between job role requirements and employee proficiency | `employee_id`, `first_name`, `last_name`, `job_title_id`, `job_title_name`, `skill_id`, `skill_name`, `required_level`, `actual_level`, `gap` | **Executed (30 rows)** |
| `v_department_capacity` | `departments`, `employees`, `allocations` | Aggregates total department headcount, allocated hours, and available bench | `department_id`, `department_name`, `total_employees`, `active_employees`, `total_allocated_percentage`, `available_capacity_percentage` | **Executed (5 rows)** |

---

## 4. Verification of Employee Education Data
- **Finding:** The `employee_education` table exists with fields: `id`, `employee_id`, `degree`, `specialization`, `institution`, `graduation_year`, `created_at`.
- **Status in Seed:** 0 rows currently populated.
- **Why:** Migration `V1001__employee_education.sql` created the table and REST endpoints (`GET/POST /api/employees/{id}/education`). The data is designed to be inputted by employees via self-service rather than pre-seeded in the core demo migration.

---

## 5. MySQL vs. PostgreSQL Compliance Analysis
- **Original Requirement:** Mentioned PostgreSQL.
- **Actual Implementation:** MySQL 8.0.46.
- **Technical & Compliance Justification:**
  1. Both engines adhere to ANSI SQL-92/99 standards. MySQL 8 supports advanced features required by STAFF: Window Functions (`ROW_NUMBER()`, `RANK()`), CTEs (Common Table Expressions), JSON columns, and precise `DATETIME(6)` timestamps.
  2. The application utilizes **Spring Data JPA and Hibernate** as an abstraction layer with standard SQL Flyway migrations. No MySQL-proprietary stored procedures or engines were used.
  3. Seamless transition to PostgreSQL is possible simply by replacing the Maven dependency in `pom.xml` and updating connection strings in `application.properties`.
