# STAFF Module – Complete Database Architecture & Audit Report

**Product:** MarvelTech COE – Delivery Operations Suite (Module 03: STAFF)  
**Audit Date:** 2026-12-02  
**Audit Scope:** Read-Only Inspection of MySQL (`staff_db` & `staff_demo_db`), Spring Boot Backend, Flyway Migrations, JPA Entities, and REST APIs  

---

## 1. Executive Summary

This report documents the complete, verified database architecture of the **STAFF (Talent Management)** module by inspecting the actual Spring Boot backend source code and performing **read-only** queries against both MySQL schemas visible in MySQL Workbench: **`staff_db`** and **`staff_demo_db`**.

### Key Findings at a Glance
1. **Active Application Database:** Your running Spring Boot application connects to **`staff_demo_db`** on `127.0.0.1:3306` (configured via `application.properties`, `.staff-local.env`, and `setup-and-run.bat`).
2. **Why `staff_db` Exists:** `staff_db` is an **earlier/legacy prototype schema** containing only **5 tables** (`employee`, `flyway_schema_history`, `skill_categories`, `skill_levels`, `skills`) and **0 views**. Its `flyway_schema_history` shows a baseline at v1 over an old `employee` table (`id, name, designation, email`) followed by a failed `V2__skills_taxonomy.sql` migration (`success = 0`) on `2026-11-04`. It is **not** used by your current local application, though `docker-compose.yml` still references the name `staff_db` for containerized deployments.
3. **Production-Ready Schema (`staff_demo_db`):** `staff_demo_db` contains the complete **43 base tables** (42 domain tables + `flyway_schema_history`), **4 SQL views**, **75 foreign keys**, **30 unique constraints**, and **146 indexes**, with all **9 Flyway migrations** (`V1`–`V7`, `V1000`, `V1001`) successfully applied (`success = 1`).
4. **Domain Coverage & Gaps:**
   - **31 of 42 domain tables** are mapped to JPA `@Entity` classes and exposed via REST APIs.
   - **11 tables** from `V5__development.sql` (Certifications, Training Courses, Development Plans/Goals, Feedback Sessions, Peer Reviews) exist and hold seed data in MySQL, but have **no JPA entities or REST endpoints yet**.
   - **`users` and `user_roles`** exist in MySQL with `0` rows because `SecurityConfig.java` currently uses an `InMemoryUserDetailsManager` (`admin`, `manager`, `employee`).
   - **No `audit_logs` table** exists in either database.

---

## 2. Phase 1: Actual Database Identification

### Verified Configuration Evidence
| Configuration Source | Database Target | Host & Port | Driver / ORM | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| [application.properties](file:///c:/Users/Aarthi%20G%20D/Downloads/STAFF-Backend%20mod3/src/main/resources/application.properties) | `staff_demo_db` (default fallback) | `localhost:3306` | `mysql-connector-j` + Hibernate JPA (`ddl-auto=validate`) + Flyway | Primary Spring Boot runtime config |
| `.staff-local.env` | `staff_demo_db` (via `STAFF_DB_URL`) | `127.0.0.1:3306` | MySQL 8.0 | Local environment overrides (credentials masked) |
| [setup-and-run.bat](file:///c:/Users/Aarthi%20G%20D/Downloads/STAFF-Backend%20mod3/setup-and-run.bat) | `staff_demo_db` (line 27) | `127.0.0.1:3306` | Launches JAR on port `8082` | Windows launcher script |
| [grant.sql](file:///c:/Users/Aarthi%20G%20D/Downloads/STAFF-Backend%20mod3/grant.sql) | `staff_demo_db` (line 1) | `localhost` | MySQL privilege script | Grants access on `staff_demo_db.*` |
| [docker-compose.yml](file:///c:/Users/Aarthi%20G%20D/Downloads/STAFF-Backend%20mod3/docker-compose.yml) | `staff_db` (lines 7, 27) | `db:3306` | MySQL 8.0 container | Containerized setup (not active locally) |
| [application-test.properties](file:///c:/Users/Aarthi%20G%20D/Downloads/STAFF-Backend%20mod3/src/test/resources/application-test.properties) | `staffdb` (H2 in-memory) | In-memory | `org.h2.Driver` (`MODE=MySQL`) | Automated unit/integration tests (`flyway.enabled=false`) |

### Direct Answers
1. **Is the application using `staff_db` or `staff_demo_db`?**  
   It is using **`staff_demo_db`**.
2. **How was this verified?**  
   By inspecting `application.properties` (`STAFF_DB_URL` defaults to `jdbc:mysql://localhost:3306/staff_demo_db`), `setup-and-run.bat` (defaults `STAFF_DB_URL` to `staff_demo_db`), `.staff-local.env`, and `pom.xml` (`spring-boot-starter-data-jpa`, `mysql-connector-j`, `spring-boot-starter-flyway`).
3. **Are both databases referenced anywhere in the code?**  
   Yes. `staff_demo_db` is referenced in `application.properties`, `setup-and-run.bat`, `.staff-local.env`, and `grant.sql`. `staff_db` is referenced in `docker-compose.yml` and `README.md`.
4. **What happens if one database is unavailable?**  
   - If **`staff_demo_db`** is unavailable or MySQL is stopped, the Spring Boot application **fails to start** during startup (`FlywayMigrationInitializer` throws `Communications link failure` / `HikariPool` connection error).  
   - If **`staff_db`** is unavailable, the local application is **completely unaffected** because it does not connect to `staff_db`.

### Startup Connection Flow
1. `StaffBackendApplication.main()` starts Spring Boot 4.1.2 on Java 21.
2. `HikariDataSource` initializes a connection pool using `spring.datasource.url` (`127.0.0.1:3306/staff_demo_db`) and `mysql-connector-j`.
3. `FlywayMigrationInitializer` runs **before** Hibernate JPA, validating the 9 migration files (`V1`..`V1001`) against `staff_demo_db.flyway_schema_history`.
4. `HibernateJpaConfiguration` (`spring.jpa.hibernate.ddl-auto=validate`) verifies that every `@Entity` class matches the actual MySQL tables and columns.
5. `TomcatWebServer` binds port `8082` and begins serving REST requests.

---

## 3. Phase 2: Complete Database Inventory

### Summary Metrics Comparison
| Metric | `staff_db` | `staff_demo_db` |
| :--- | :---: | :---: |
| **Base Tables** | 5 | 43 (42 domain + 1 Flyway) |
| **SQL Views** | 0 | 4 |
| **Stored Procedures** | 0 | 0 |
| **Functions** | 0 | 0 |
| **Triggers** | 0 | 0 |
| **Total Indexes** | 11 | 146 |
| **Primary Keys** | 5 | 43 |
| **Unique Constraints** | 4 | 30 |
| **Foreign Key Relationships** | 1 | 75 |

---

### Inventory A: `staff_db` (5 Base Tables, 0 Views)
| Table Name | Columns | Exact Records | Primary Key | Purpose |
| :--- | :---: | :---: | :--- | :--- |
| `employee` | 4 | 4 | `id` | Legacy prototype employee table (`id, designation, email, name`) |
| `flyway_schema_history` | 10 | 2 | `installed_rank` | Flyway migration log (v1 baseline + failed v2) |
| `skill_categories` | 5 | 0 | `id` | Empty table created during failed `V2` migration |
| `skill_levels` | 4 | 0 | `id` | Empty table created during failed `V2` migration |
| `skills` | 7 | 0 | `id` | Empty table created during failed `V2` migration |

---

### Inventory B: `staff_demo_db` (43 Base Tables, 4 Views)
| # | Table Name | Columns | Exact Records | Primary Key | Business Purpose |
| :---: | :--- | :---: | :---: | :--- | :--- |
| 1 | `companies` | 6 | 1 | `id` | Top-level organization master (`MarvelTech`) |
| 2 | `departments` | 6 | 5 | `id` | Organizational departments under a company |
| 3 | `job_titles` | 5 | 10 | `id` | Standardized corporate roles (Software Engineer, Tech Lead, etc.) |
| 4 | `roles` | 3 | 3 | `id` | RBAC security roles (`ADMIN`, `MANAGER`, `EMPLOYEE`) |
| 5 | `users` | 9 | 0 | `id` | Application login accounts (currently unused; in-memory auth active) |
| 6 | `user_roles` | 3 | 0 | `id` | Many-to-many mapping between `users` and `roles` |
| 7 | `employees` | 16 | 5 | `id` | Core employee master records, hierarchy, and status |
| 8 | `employee_education` | 7 | 1 | `id` | Academic degrees and graduation history per employee |
| 9 | `salaries` | 5 | 0 | `id` | Effective-dated employee compensation history |
| 10 | `skill_categories` | 5 | 5 | `id` | Top-level skill taxonomy groups (e.g., Engineering, Cloud & DevOps) |
| 11 | `skill_levels` | 4 | 5 | `id` | 1–5 proficiency scale (Beginner to Strategic) |
| 12 | `skills` | 7 | 40 | `id` | Master catalog of technical & human competencies |
| 13 | `assessments` | 8 | 3 | `id` | Skill assessment templates/tests |
| 14 | `skill_assessments` | 3 | 2 | `id` | Links assessments to the skills they measure |
| 15 | `assessment_questions` | 6 | 9 | `id` | Questions belonging to an assessment |
| 16 | `question_options` | 5 | 32 | `id` | Multiple-choice options and correctness flags |
| 17 | `employee_assessments` | 11 | 6 | `id` | Assigned/completed assessment instances per employee |
| 18 | `assessment_responses` | 6 | 15 | `id` | Individual answers submitted by employees |
| 19 | `employee_skills` | 12 | 36 | `id` | Employee skill ratings, assessor type, and manager validation |
| 20 | `job_requirements` | 4 | 52 | `id` | Required skill proficiencies for each `job_title` |
| 21 | `projects` | 9 | 3 | `id` | Delivery projects with start/end dates and status |
| 22 | `project_skills` | 4 | 8 | `id` | Skills required to deliver a project |
| 23 | `employee_projects` | 7 | 4 | `id` | Historical/current project roster and role descriptions |
| 24 | `opportunities` | 11 | 3 | `id` | Open internal/client roles or project staffing needs |
| 25 | `opportunity_skill_requirements` | 5 | 12 | `id` | Weighted skill requirements for an opportunity |
| 26 | `opportunity_matches` | 8 | 4 | `id` | Computed candidate match scores and gap counts |
| 27 | `skill_gap_analyses` | 6 | 10 | `id` | Point-in-time gap summaries for an employee vs. target role |
| 28 | `certifications` | 4 | 2 | `id` | Industry certifications catalog |
| 29 | `certification_skills` | 3 | 2 | `id` | Skills validated by a certification |
| 30 | `employee_certifications` | 6 | 2 | `id` | Certifications earned by employees |
| 31 | `training_courses` | 5 | 2 | `id` | Internal/external learning courses catalog |
| 32 | `course_skills` | 4 | 2 | `id` | Target skills taught by a training course |
| 33 | `employee_courses` | 5 | 2 | `id` | Employee course enrollments and completion status |
| 34 | `development_plans` | 7 | 1 | `id` | Individual employee growth plans with mentors |
| 35 | `development_goals` | 6 | 2 | `id` | Specific skill targets within a development plan |
| 36 | `feedback_sessions` | 6 | 1 | `id` | 1:1 manager feedback notes and action items |
| 37 | `peer_reviews` | 5 | 1 | `id` | Peer-to-peer review headers |
| 38 | `peer_review_skills` | 5 | 1 | `id` | Per-skill peer ratings inside a peer review |
| 39 | `demand_forecasts` | 9 | 1 | `id` | Workforce demand forecast headers by horizon |
| 40 | `forecast_lines` | 9 | 3 | `id` | Skill/role headcount demand lines per forecast |
| 41 | `capacity_snapshots` | 8 | 18 | `id` | Historical/periodic department & role utilization metrics |
| 42 | `allocations` | 8 | 4 | `id` | Active/planned employee percentage allocations to projects/opportunities |
| 43 | `flyway_schema_history` | 10 | 9 | `installed_rank` | Flyway migration version history |

**SQL Views in `staff_demo_db` (4 Views):**
1. `v_department_capacity` (5 rows) – Aggregates active headcount, total allocation %, and average utilization % per department.
2. `v_employee_skill_matrix` (36 rows) – Flattens employee, department, category, skill, level, assessor type, and validation status.
3. `v_opportunity_match` (4 rows) – Joins `opportunity_matches` with `opportunities`, `employees`, and `departments`.
4. `v_skill_gap` (30 rows) – Computes live skill gaps (`required_score - current_score`) per employee against their `job_requirements`.

---

## 4. Phase 3: Table-by-Table Analysis

> **Beginner's Glossary of Database Terms Used Below:**
> - **Primary Key (PK):** A unique ID column (like `id`) that identifies every single row in a table.
> - **Foreign Key (FK):** A column that points to the Primary Key of another table to link them together and prevent invalid references.
> - **Unique Constraint (UK):** A rule ensuring no two rows can have the same value (or combination of values), such as employee `email`.
> - **Nullable (`YES`/`NO`):** Whether a column is allowed to be empty (`NULL`).
> - **Auto-Increment:** MySQL automatically assigns `1, 2, 3...` when a new row is inserted.
> - **Index (`BTREE`):** A sorted lookup structure (like a book's index) that makes `WHERE` searches and `JOIN`s fast.

### Part A: `staff_db` Tables (5 Tables)
1. **`employee`** (4 rows | PK: `id` `bigint AUTO_INCREMENT`)
   - Columns: `id` (`bigint`, NOT NULL, PK, auto_increment), `designation` (`varchar(255)`, NULL), `email` (`varchar(255)`, NULL), `name` (`varchar(255)`, NULL).
   - Constraints/Indexes: Only `PRIMARY (id)`. No FKs, no Unique keys.
   - Masked Sample: `(1, 'Software Engineer', '***@example.com', 'Pr***')`, `(4, 'Software Engineer', '***@priya-email', '  ***')`.
2. **`flyway_schema_history`** (2 rows | PK: `installed_rank` `int`) – Tracks baseline v1 (`success=1`) and failed v2 (`success=0`).
3. **`skill_categories`** (0 rows), **`skill_levels`** (0 rows), **`skills`** (0 rows) – Identical structure to `staff_demo_db` (`V2__skills_taxonomy.sql`), created before `V2` failed.

---

### Part B: `staff_demo_db` Tables (43 Base Tables)

#### Domain 1: Core HR & Security (`V1__core_hr.sql`, `V1001__employee_education.sql`)

**1. `companies`** (1 row | PK: `id` | UK: `uk_companies_name (name)`)
| Column | Type | Nullable | Default / Extra | Purpose |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `bigint` | NO | `auto_increment` | Primary Key |
| `name` | `varchar(255)` | NO | — | Company name |
| `industry` | `varchar(100)` | YES | `NULL` | Industry sector |
| `website` | `varchar(255)` | YES | `NULL` | Company URL |
| `created_at` / `updated_at` | `datetime(6)` | NO | `CURRENT_TIMESTAMP(6)` | Audit timestamps |
- *Sample:* `(1, 'MarvelTech', 'Information Technology', 'https://marveltechus.com')`.

**2. `departments`** (5 rows | PK: `id` | FK: `company_id -> companies(id)` ON DELETE CASCADE | UK: `(company_id, name)`)
| Column | Type | Nullable | Default / Extra |
| :--- | :--- | :---: | :--- |
| `id` | `bigint` | NO | `auto_increment` |
| `company_id` | `bigint` | NO | FK -> `companies.id` |
| `name` | `varchar(100)` | NO | Indexed (`idx_departments_name`) |
| `description` | `varchar(1000)` | YES | `NULL` |
| `created_at` / `updated_at` | `datetime(6)` | NO | `CURRENT_TIMESTAMP(6)` |
- *Sample:* `Engineering`, `Data & Analytics`, `Cloud Operations`, `Delivery`, `People`.

**3. `job_titles`** (10 rows | PK: `id` | UK: `uk_job_titles_title (title)`)
- Columns: `id` (`bigint`, PK, auto_increment), `title` (`varchar(100)`, NOT NULL, UK), `description` (`varchar(1000)`), `created_at`, `updated_at` (`datetime(6)`).
- *Sample:* `Software Engineer`, `Senior Software Engineer`, `Tech Lead`, `QA Engineer`, `Data Analyst`, `DevOps Engineer`, `Project Manager`.

**4. `roles`** (3 rows | PK: `id` | UK: `uk_roles_name (name)`)
- Columns: `id` (`bigint`, PK, auto_increment), `name` (`varchar(50)`, NOT NULL, UK), `description` (`varchar(500)`).
- *Sample:* `(1, 'ADMIN', 'Full administrative access')`, `(2, 'MANAGER', 'Team and validation access')`, `(3, 'EMPLOYEE', 'Employee self-service access')`.

**5. `users`** (0 rows | PK: `id` | UK: `uk_users_email (email)`)
- Columns: `id` (`bigint`), `email` (`varchar(255)`, NOT NULL, UK), `password_hash` (`varchar(255)`, NOT NULL), `first_name` (`varchar(100)`), `last_name` (`varchar(100)`), `phone` (`varchar(50)`, NULL), `enabled` (`bit(1)`, default `b'1'`), `created_at`, `updated_at`.

**6. `user_roles`** (0 rows | PK: `id` | FKs: `user_id -> users(id)` CASCADE, `role_id -> roles(id)` CASCADE | UK: `(user_id, role_id)`)
- Columns: `id` (`bigint`), `user_id` (`bigint`, NOT NULL), `role_id` (`bigint`, NOT NULL).

**7. `employees`** (5 rows | PK: `id` | FKs: `user_id -> users(id)`, `department_id -> departments(id)`, `job_title_id -> job_titles(id)`, `manager_id -> employees(id)` [all ON DELETE SET NULL] | UKs: `email`, `source_emp_no`, `user_id`)
| Column | Type | Nullable | Default / Extra |
| :--- | :--- | :---: | :--- |
| `id` | `bigint` | NO | `auto_increment` |
| `source_emp_no` | `int` | YES | UK |
| `user_id` | `bigint` | YES | FK + UK |
| `department_id` | `bigint` | YES | FK (`idx_employees_department`) |
| `job_title_id` | `bigint` | YES | FK (`idx_employees_job_title`) |
| `manager_id` | `bigint` | YES | Self-FK (`idx_employees_manager`) |
| `first_name`, `last_name` | `varchar(100)` | NO | Indexed |
| `email` | `varchar(255)` | NO | UK (`uk_employees_email`) |
| `phone` | `varchar(50)` | YES | `NULL` |
| `birth_date`, `hire_date` | `date` | YES | `NULL` |
| `gender` | `varchar(10)` | YES | `NULL` |
| `employment_status` | `varchar(30)` | NO | `'ACTIVE'` (`idx_employees_status`) |
| `created_at` / `updated_at` | `datetime(6)` | NO | `CURRENT_TIMESTAMP(6)` |
- *Masked Sample:* `(1, dept=1, title=1, mgr=NULL, 'A*** S***', '***@marveltech.example', 'ACTIVE')`, `(3, dept=3, title=6, mgr=1, 'R*** M***', '***@marveltech.example', 'INACTIVE')`.

**8. `employee_education`** (1 row | PK: `id` | FK: `employee_id -> employees(id)` CASCADE | Index: `(employee_id, graduation_year)`)
- Columns: `id` (`bigint`), `employee_id` (`bigint`, NOT NULL), `degree` (`varchar(150)`, NOT NULL), `specialization` (`varchar(150)`), `institution` (`varchar(200)`, NOT NULL), `graduation_year` (`int`), `created_at` (`datetime(6)`).

**9. `salaries`** (0 rows | PK: `id` | FK: `employee_id -> employees(id)` CASCADE | Index: `idx_salaries_employee`)
- Columns: `id` (`bigint`), `employee_id` (`bigint`, NOT NULL), `amount` (`decimal(12,2)`, NOT NULL), `from_date` (`date`, NOT NULL), `to_date` (`date`, NOT NULL).

---

#### Domain 2: Skill Taxonomy (`V2__skills_taxonomy.sql`)

**10. `skill_categories`** (5 rows | PK: `id` | UK: `name`)
- Columns: `id` (`bigint`), `name` (`varchar(100)`, NOT NULL, UK), `description` (`varchar(1000)`), `created_at`, `updated_at`.
- *Sample:* `Engineering`, `Data & Analytics`, `Cloud & DevOps`, `Delivery & Project Management`, `Human Skills`.

**11. `skill_levels`** (5 rows | PK: `id` | UKs: `name`, `score_value`)
- Columns: `id` (`bigint`), `name` (`varchar(50)`, NOT NULL, UK), `score_value` (`int`, NOT NULL, UK), `description` (`varchar(500)`).
- *Sample:* `1: Beginner`, `2: Intermediate`, `3: Advanced`, `4: Expert`, `5: Strategic`.

**12. `skills`** (40 rows | PK: `id` | FK: `category_id -> skill_categories(id)` RESTRICT | UK: `(category_id, name)` | Index: `idx_skills_name`)
- Columns: `id` (`bigint`), `category_id` (`bigint`, NOT NULL), `name` (`varchar(100)`, NOT NULL), `description` (`varchar(1000)`), `active` (`bit(1)`, default `b'1'`), `created_at`, `updated_at`.
- *Sample:* `Java`, `Spring Boot`, `Hibernate / JPA`, `REST APIs`, `JavaScript`, `React`, `TypeScript`, `SQL`.

---

#### Domain 3: Assessments & Self-Assessment (`V3__assessments.sql`)

**13. `assessments`** (3 rows | PK: `id` | FK: `creator_id -> users(id)` SET NULL | Index: `idx_assessments_status`)
- Columns: `id` (`bigint`), `title` (`varchar(255)`, NOT NULL), `description` (`varchar(2000)`), `creator_id` (`bigint`), `duration_minutes` (`int`), `status` (`varchar(30)`, default `'DRAFT'`), `created_at`, `updated_at`.

**14. `skill_assessments`** (2 rows | PK: `id` | FKs: `skill_id -> skills(id)` CASCADE, `assessment_id -> assessments(id)` CASCADE | UK: `(skill_id, assessment_id)`)
- Columns: `id` (`bigint`), `skill_id` (`bigint`, NOT NULL), `assessment_id` (`bigint`, NOT NULL).

**15. `assessment_questions`** (9 rows | PK: `id` | FK: `assessment_id -> assessments(id)` CASCADE | Index: `idx_assessment_questions_assessment`)
- Columns: `id` (`bigint`), `assessment_id` (`bigint`, NOT NULL), `question_text` (`varchar(2000)`, NOT NULL), `question_type` (`varchar(50)`, NOT NULL), `points` (`int`, default `1`), `sort_order` (`int`, default `0`).

**16. `question_options`** (32 rows | PK: `id` | FK: `question_id -> assessment_questions(id)` CASCADE | Index: `idx_question_options_question`)
- Columns: `id` (`bigint`), `question_id` (`bigint`, NOT NULL), `option_text` (`varchar(1000)`, NOT NULL), `is_correct` (`bit(1)`, default `b'0'`), `sort_order` (`int`, default `0`).

**17. `employee_assessments`** (6 rows | PK: `id` | FKs: `employee_id -> employees(id)` CASCADE, `assessment_id -> assessments(id)` CASCADE, `validated_by -> employees(id)` SET NULL | UK: `(employee_id, assessment_id)`)
- Columns: `id` (`bigint`), `employee_id` (`bigint`), `assessment_id` (`bigint`), `assigned_date` (`date`), `completed_date` (`date`), `score` (`decimal(5,2)`), `status` (`varchar(30)`, default `'ASSIGNED'`), `assessor_type` (`varchar(30)`, default `'SELF'`), `validation_status` (`varchar(30)`, default `'PENDING'`), `validated_by` (`bigint`), `validated_at` (`datetime(6)`).

**18. `assessment_responses`** (15 rows | PK: `id` | FKs: `employee_assessment_id -> employee_assessments(id)` CASCADE, `question_id -> assessment_questions(id)` CASCADE, `chosen_option_id -> question_options(id)` SET NULL | UK: `(employee_assessment_id, question_id)`)
- Columns: `id` (`bigint`), `employee_assessment_id` (`bigint`), `question_id` (`bigint`), `chosen_option_id` (`bigint`), `text_response` (`varchar(4000)`), `score_earned` (`int`, default `0`).

---

#### Domain 4: Skill Matrix, Projects & Opportunity Mapping (`V4__matrix_opportunities.sql`)

**19. `employee_skills`** (36 rows | PK: `id` | FKs: `employee_id -> employees(id)` CASCADE, `skill_id -> skills(id)` CASCADE, `skill_level_id -> skill_levels(id)` RESTRICT, `validated_by -> employees(id)` SET NULL | UK: `(employee_id, skill_id, assessor_type)`)
- Columns: `id`, `employee_id`, `skill_id`, `skill_level_id`, `assessor_type` (`'SELF'`), `validation_status` (`'PENDING'`), `validated_by`, `validated_at`, `last_assessed_date`, `evidence_note` (`varchar(1000)`), `created_at`, `updated_at`.

**20. `job_requirements`** (52 rows | PK: `id` | FKs: `job_title_id -> job_titles(id)` CASCADE, `skill_id -> skills(id)` CASCADE, `required_level_id -> skill_levels(id)` RESTRICT | UK: `(job_title_id, skill_id)`).

**21. `projects`** (3 rows | PK: `id` | FK: `department_id -> departments(id)` SET NULL | Indexes: `department_id`, `status`)
- Columns: `id`, `department_id`, `name` (`varchar(255)`), `description` (`varchar(2000)`), `start_date`, `end_date`, `status` (`'PLANNED'`), `created_at`, `updated_at`.
- *Sample:* `STAFF Platform Backend` (`ACTIVE`), `Data Warehouse Modernization` (`ACTIVE`), `Cloud Migration` (`PLANNED`).

**22. `project_skills`** (8 rows | PK: `id` | FKs: `project_id -> projects(id)` CASCADE, `skill_id -> skills(id)` CASCADE, `required_level_id -> skill_levels(id)` RESTRICT | UK: `(project_id, skill_id)`).

**23. `employee_projects`** (4 rows | PK: `id` | FKs: `employee_id -> employees(id)` CASCADE, `project_id -> projects(id)` CASCADE | UK: `(employee_id, project_id)`)
- Columns: `id`, `employee_id`, `project_id`, `role_description` (`varchar(500)`), `allocation_percent` (`decimal(5,2)`), `start_date`, `end_date`.

**24. `opportunities`** (3 rows | PK: `id` | FKs: `department_id -> departments(id)` SET NULL, `job_title_id -> job_titles(id)` SET NULL)
- Columns: `id`, `title` (`varchar(255)`), `description` (`varchar(2000)`), `type` (`'PROJECT'`), `department_id`, `job_title_id`, `status` (`'OPEN'`), `open_date`, `close_date`, `created_at`, `updated_at`.

**25. `opportunity_skill_requirements`** (12 rows | PK: `id` | FKs: `opportunity_id` CASCADE, `skill_id` CASCADE, `required_level_id` RESTRICT | UK: `(opportunity_id, skill_id)`)
- Columns: `id`, `opportunity_id`, `skill_id`, `required_level_id`, `weight` (`decimal(5,2)`, default `1.00`).

**26. `opportunity_matches`** (4 rows | PK: `id` | FKs: `opportunity_id` CASCADE, `employee_id` CASCADE | UK: `(opportunity_id, employee_id)`)
- Columns: `id`, `opportunity_id`, `employee_id`, `match_score` (`decimal(5,2)`, default `0.00`), `gaps_count` (`int`, default `0`), `match_status` (`varchar(30)`, default `'SUGGESTED'`), `created_at`, `updated_at`.

**27. `skill_gap_analyses`** (10 rows | PK: `id` | FKs: `employee_id` CASCADE, `target_job_title_id -> job_titles(id)` CASCADE)
- Columns: `id`, `employee_id`, `target_job_title_id`, `analysis_date`, `gaps_count` (`int`), `summary` (`varchar(2000)`).

---

#### Domain 5: Learning, Certifications & Development (`V5__development.sql` — Unmapped in JPA)
- **28. `certifications`** (2 rows | PK: `id` | UK: `name`) – `id`, `name`, `issuing_organization`, `validity_months`.
- **29. `certification_skills`** (2 rows | PK: `id` | UK: `(certification_id, skill_id)`).
- **30. `employee_certifications`** (2 rows | PK: `id` | UK: `(employee_id, certification_id)` | Index: `expiry_date`).
- **31. `training_courses`** (2 rows | PK: `id` | UK: `title`) – `id`, `title`, `description`, `provider`, `duration_hours`.
- **32. `course_skills`** (2 rows | PK: `id` | UK: `(course_id, skill_id)` | FKs: `course_id`, `skill_id`, `target_level_id`).
- **33. `employee_courses`** (2 rows | PK: `id` | UK: `(employee_id, course_id)`) – `status` (`'ASSIGNED'`), `completion_date`.
- **34. `development_plans`** (1 row | PK: `id` | FKs: `employee_id` CASCADE, `mentor_id -> employees(id)` SET NULL).
- **35. `development_goals`** (2 rows | PK: `id` | FKs: `development_plan_id` CASCADE, `skill_id` CASCADE, `target_level_id` RESTRICT).
- **36. `feedback_sessions`** (1 row | PK: `id` | FKs: `employee_id` CASCADE, `manager_id` CASCADE).
- **37. `peer_reviews`** (1 row | PK: `id` | FKs: `reviewer_id` CASCADE, `reviewee_id` CASCADE).
- **38. `peer_review_skills`** (1 row | PK: `id` | UK: `(peer_review_id, skill_id)`).

---

#### Domain 6: Forecasting & Capacity (`V6__forecasting.sql`)
- **39. `demand_forecasts`** (1 row | PK: `id` | FKs: `department_id` SET NULL, `created_by -> users(id)` SET NULL).
- **40. `forecast_lines`** (3 rows | PK: `id` | FKs: `forecast_id` CASCADE, `job_title_id` SET NULL, `skill_id` SET NULL, `required_level_id` SET NULL).
- **41. `capacity_snapshots`** (18 rows | PK: `id` | UK: `(snapshot_date, department_id, job_title_id)` | FKs: `department_id` SET NULL, `job_title_id` SET NULL).
- **42. `allocations`** (4 rows | PK: `id` | FKs: `employee_id` CASCADE, `project_id` SET NULL, `opportunity_id` SET NULL) – `allocation_percent` (`decimal(5,2)`), `status` (`'PLANNED'`, `'ACTIVE'`).

#### Domain 7: Flyway Metadata
- **43. `flyway_schema_history`** (9 rows | PK: `installed_rank`).

> **Check Constraints Note:** Verified via `information_schema.CHECK_CONSTRAINTS`: neither `staff_db` nor `staff_demo_db` defines SQL `CHECK` constraints; validation is enforced at the Java/Bean Validation layer (`@Min`, `@Max`, `@NotBlank`).

---

## 5. Phase 4: Relationship Analysis & ER Diagram

### Key Relationship Patterns & Delete Rules
- **1:N (One-to-Many):** `companies -> departments -> employees`, `skill_categories -> skills`, `assessments -> assessment_questions -> question_options`, `demand_forecasts -> forecast_lines`.
- **Self-Referencing 1:N:** `employees.manager_id -> employees.id` (`ON DELETE SET NULL` so deleting a manager does not delete subordinates).
- **1:1 (Unique FK):** `employees.user_id -> users.id` (`uk_employees_user`, `ON DELETE SET NULL`).
- **M:N (Junction Tables with Attributes):**
  - `employee_skills` (links `employees` & `skills` with `skill_level_id`, `assessor_type`, `validation_status`).
  - `opportunity_matches` (links `opportunities` & `employees` with `match_score`, `gaps_count`).
  - `allocations` (links `employees` to `projects` or `opportunities` with `allocation_percent`).
- **Delete Semantics:**
  - `CASCADE` is used on child operational records (`employee_skills`, `allocations`, `assessment_questions`, `opportunity_matches`) so removing a parent cleans up dependent rows automatically.
  - `RESTRICT` is used on reference lookup tables (`skill_categories` from `skills`, `skill_levels` from `employee_skills`/`job_requirements`) to prevent accidental deletion of active taxonomy levels.
  - `SET NULL` is used on optional or historical audit links (`validated_by`, `manager_id`, `department_id` on `employees`/`projects`).

```mermaid
erDiagram
    companies ||--o{ departments : "has"
    departments ||--o{ employees : "contains"
    departments ||--o{ projects : "owns"
    departments ||--o{ opportunities : "posts"
    job_titles ||--o{ employees : "classifies"
    job_titles ||--o{ job_requirements : "requires"
    employees ||--o{ employees : "manages"
    users ||--o| employees : "authenticates"
    users ||--o{ user_roles : "assigned"
    roles ||--o{ user_roles : "grants"

    skill_categories ||--o{ skills : "groups"
    skills ||--o{ employee_skills : "rated_in"
    skill_levels ||--o{ employee_skills : "scores"
    employees ||--o{ employee_skills : "possesses"
    employees ||--o{ employee_education : "completed"
    employees ||--o{ salaries : "earns"

    assessments ||--o{ assessment_questions : "contains"
    assessment_questions ||--o{ question_options : "offers"
    assessments ||--o{ employee_assessments : "assigned_as"
    employees ||--o{ employee_assessments : "takes"
    employee_assessments ||--o{ assessment_responses : "records"

    opportunities ||--o{ opportunity_skill_requirements : "needs"
    opportunities ||--o{ opportunity_matches : "generates"
    employees ||--o{ opportunity_matches : "matched_to"
    employees ||--o{ allocations : "allocated_via"
    projects ||--o{ allocations : "staffed_by"
    opportunities ||--o{ allocations : "filled_by"
    demand_forecasts ||--o{ forecast_lines : "details"
```

---

## 6. Phase 5: Actual Data Analysis & Data Quality

### `staff_demo_db` Data Quality Inspection (Verified via Read-Only SQL)
1. **Orphan Foreign Keys:** `0` orphan rows detected across `employees -> departments`, `employee_skills -> employees`, and `allocations -> employees` (enforced by InnoDB FKs).
2. **Duplicate Emails:** `0` duplicate emails in `employees` (enforced by `uk_employees_email`).
3. **Important `NULL` Counts:**
   - `employees`: `5` total rows; `user_id` is `NULL` on all `5` rows (login accounts not yet linked); `manager_id` is `NULL` on `1` row (top-level lead); `birth_date` and `gender` are `NULL` on `1` row.
   - `employee_skills`: `36` total rows (`22` `PENDING`, `14` `VALIDATED`); `19` rows have `NULL` for `validated_by` and `validated_at`; `22` rows have `NULL` for `evidence_note`.
   - `allocations`: `4` total rows; all `4` link to `project_id` (`0` NULL), and all `4` have `opportunity_id = NULL`.
4. **Business Logic Inconsistency Found:**
   - **1 `INACTIVE` employee (`id=3`, `R*** M***`) has an `ACTIVE` 100% allocation** on `Cloud Migration` (`allocations.id = 3`). In production, setting an employee to `INACTIVE` should automatically end or flag active allocations.

### `staff_db` Data Quality Inspection
- `employee` has `4` rows with **no `UNIQUE` email constraint**, leading/blank spaces in `name` on rows 2–4, and an invalid email format (`***@priya-email`) on row 4.
- `skill_categories`, `skill_levels`, `skills` all have `0` rows.

---

## 7. Phase 6: Backend & Database Connection Trace

### Request-to-MySQL Flow
`React UI (Vite :5173)` → `fetch() + HTTP Basic Auth` → `Spring SecurityFilterChain` → `@RestController (/api/...)` → `@Service (@Transactional)` → `Spring Data JPA Repository` → `Hibernate ORM` → `HikariCP Pool` → `MySQL 8.0 (staff_demo_db :3306)` → `JSON/PDF Response` → `React State`.

### Key API-to-Database Mapping
| Controller | Endpoints | HTTP Methods | Tables Read / Modified |
| :--- | :--- | :--- | :--- |
| `EmployeeController` | `/api/employees`, `/api/employees/{id}`, `/api/employees/{id}/status` | `GET, POST, PUT, PATCH, DELETE` | `employees`, `departments`, `job_titles`, `employee_projects` |
| `EmployeeEducationController` | `/api/employees/{id}/education` | `GET, POST, DELETE` | `employee_education` |
| `SkillController`, `SkillCategoryController`, `SkillLevelController` | `/api/skills`, `/api/skill-categories`, `/api/skill-levels` | `GET, POST, PUT, DELETE` | `skills`, `skill_categories`, `skill_levels` |
| `EmployeeSkillController` | `/api/employee-skills`, `/api/employee-skills/pending`, `.../validate`, `.../reject` | `GET, POST, PATCH` | `employee_skills`, `employees`, `skills`, `skill_levels` |
| `AssessmentController` | `/api/assessments`, `.../assign`, `.../submit`, `.../validate` | `GET, POST, PATCH` | `assessments`, `assessment_questions`, `question_options`, `employee_assessments`, `assessment_responses` |
| `OpportunityController` | `/api/opportunities`, `.../match`, `.../skill-gap` | `GET, POST, PATCH` | `opportunities`, `opportunity_skill_requirements`, `opportunity_matches`, `skill_gap_analyses` |
| `ProjectController` | `/api/projects`, `.../skills`, `.../members` | `GET, POST, PUT, DELETE` | `projects`, `project_skills`, `employee_projects` |
| `ForecastController` | `/api/forecasts`, `/api/capacity` | `GET, POST` | `demand_forecasts`, `forecast_lines`, `capacity_snapshots`, `allocations` |
| `DashboardController` & `DashboardReportController` | `/api/dashboard/summary`, `/skill-matrix`, `/skill-gaps`, `/report.pdf` | `GET` | Queries across `employees`, `departments`, `skills`, `employee_skills`, `job_requirements`, `allocations`, `opportunities` |
| `AIController` | `/api/v1/ai/skills/extract`, `.../rationale`, `.../learning-pathway`, `.../workforce/query` | `POST, GET` | `employees`, `skills`, `employee_skills`, `opportunities`, `projects`, `allocations` |
| `SalaryController` | `/api/salaries`, `/api/employees/{id}/salaries` | `GET, POST, DELETE` | `salaries` |

---

## 8. Phase 7: STAFF Module Business Mapping

| Business Area | Supporting Tables | Implementation Status |
| :--- | :--- | :--- |
| **Employee Management & Master** | `companies`, `departments`, `job_titles`, `employees`, `employee_education`, `salaries` | **Implemented** (CRUD + search/filter + status toggle) |
| **Skill Taxonomy** | `skill_categories`, `skill_levels`, `skills` | **Implemented** (5 categories, 5 levels, 40 skills) |
| **Employee Skills & Validated Self-Assessment** | `employee_skills`, `assessments`, `skill_assessments`, `assessment_questions`, `question_options`, `employee_assessments`, `assessment_responses` | **Implemented** (Submit, manager approve/reject, quiz engine) |
| **Skill Matrix & Gap Visualization** | `employee_skills`, `job_requirements`, `skill_gap_analyses`, `v_employee_skill_matrix`, `v_skill_gap` | **Implemented** (2D Heatmap + Gap Dashboard) |
| **Opportunity Mapping** | `opportunities`, `opportunity_skill_requirements`, `opportunity_matches`, `v_opportunity_match` | **Implemented** (Weighted matching + AI rationale) |
| **Demand Forecasting & Capacity Planning** | `demand_forecasts`, `forecast_lines`, `capacity_snapshots`, `allocations`, `v_department_capacity` | **Implemented** (Forecasting + utilization tracking) |
| **User Management & RBAC** | `users`, `roles`, `user_roles` | **Partial** (Tables exist with 0 users; runtime uses `InMemoryUserDetailsManager`) |
| **Learning, Certs, Mentoring & Reviews** | `certifications`, `training_courses`, `development_plans`, `feedback_sessions`, `peer_reviews` (+ junction tables) | **Schema Only** (11 tables exist in MySQL; no Java entities/APIs yet) |
| **Audit Logs** | *None* | **Missing** (No `audit_logs` table exists) |
| **Reports & Dashboards** | All core tables + 4 SQL views | **Implemented** (JSON KPIs + PDF report download) |

---

## 9. Phase 8: Database Difference Report (`staff_db` vs `staff_demo_db`)

| Comparison | `staff_db` | `staff_demo_db` |
| :--- | :--- | :--- |
| **Base Tables** | 5 (`employee`, `flyway_schema_history`, `skill_categories`, `skill_levels`, `skills`) | 43 (42 STAFF domain tables + `flyway_schema_history`) |
| **Records** | 4 in `employee`, 2 in `flyway_schema_history`, 0 in skill tables | Full seed dataset (5 employees, 40 skills, 52 job reqs, 36 employee skills, etc.) |
| **Foreign Keys** | 1 (`fk_skills_category`) | 75 foreign keys across all domains |
| **Indexes** | 11 | 146 |
| **Views** | 0 | 4 (`v_department_capacity`, `v_employee_skill_matrix`, `v_opportunity_match`, `v_skill_gap`) |
| **Schema State** | Incomplete/broken (`V1` skipped via baseline, `V2` failed with `success=0`) | Healthy, complete (`V1`–`V7`, `V1000`, `V1001` all `success=1`) |
| **Application Usage** | Not used locally (referenced only in `docker-compose.yml` / `README.md`) | **Active database** used by Spring Boot (`application.properties`, `setup-and-run.bat`) |

**Conclusion:** `staff_demo_db` is your active, authoritative STAFF database. `staff_db` appears to be an earlier prototype database where Flyway was later baselined over an old `employee` table and failed on `V2`. Keep both untouched until you intentionally decide to archive or repurpose `staff_db` for Docker.

---

## 10. Phase 9: Personalized SQL Learning Roadmap (Using Your Real STAFF Tables)

> Run all `SELECT` practice queries against `staff_demo_db` in MySQL Workbench (`USE staff_demo_db;`).

### LEVEL 1 – SQL Basics (`SELECT`, `DISTINCT`, `WHERE`, `ORDER BY`, `LIMIT`)
- **Concept:** Retrieving specific columns, removing duplicates (`DISTINCT`), filtering rows (`WHERE`), sorting (`ORDER BY`), and capping output (`LIMIT`).
- **Syntax:** `SELECT [DISTINCT] col1, col2 FROM table WHERE condition ORDER BY col1 ASC|DESC LIMIT n;`
- **STAFF Example:** List active employees sorted by hire date:
  ```sql
  SELECT id, first_name, last_name, employment_status, hire_date
  FROM employees
  WHERE employment_status = 'ACTIVE'
  ORDER BY hire_date ASC
  LIMIT 5;
  ```
  *Expected Output:* Returns 4 active employees (`Aarav Sharma`, `Priya Nair`, `Ananya Iyer`, `Vikram Rao`; `Rohan Mehta` is excluded because his status is `INACTIVE`).
- **Real STAFF Use Case:** Populating the **People Directory** page with active staff.
- **Practice Queries:**
  1. *(Beginner)* Select `id` and `name` of all `departments`.
  2. *(Beginner)* Select `DISTINCT` values of `validation_status` from `employee_skills`.
  3. *(Beginner)* List the top 10 `skills` ordered alphabetically by `name`.
  4. *(Intermediate)* Find all `opportunities` with `status = 'OPEN'` ordered by `open_date DESC`.
  5. *(Intermediate)* Show the 3 most recent `allocations` ordered by `start_date DESC`.

### LEVEL 2 – Filtering (`AND`, `OR`, `NOT`, `IN`, `BETWEEN`, `LIKE`, `IS NULL`)
- **Concept:** Combining multiple conditions, matching ranges (`BETWEEN`), lists (`IN`), text patterns (`LIKE`), and empty values (`IS NULL`).
- **STAFF Example:** Find pending skill claims that have no evidence note yet:
  ```sql
  SELECT id, employee_id, skill_id, validation_status
  FROM employee_skills
  WHERE validation_status = 'PENDING' AND evidence_note IS NULL;
  ```
  *Expected Output:* Returns rows from the 22 `PENDING` skill records missing an `evidence_note`.
- **Real STAFF Use Case:** Filtering the **Review Queue** for unverified skills or searching employees by name.
- **Practice Queries:**
  1. *(Beginner)* Find employees whose `first_name` starts with `'A'` (`LIKE 'A%'`).
  2. *(Beginner)* Find employees where `manager_id IS NULL`.
  3. *(Beginner)* Find `allocations` where `allocation_percent BETWEEN 50 AND 100`.
  4. *(Intermediate)* Find `skills` where `name IN ('Java', 'Spring Boot', 'SQL', 'React')` AND `active = 1`.
  5. *(Intermediate)* Find `employees` hired between `'2020-01-01'` and `'2023-12-31'` who are NOT `'INACTIVE'`.

### LEVEL 3 – Database Structure (`CREATE`, `ALTER`, `DROP`, Types, Keys, Constraints)
- **Concept:** Defining tables (`DDL`), data types (`BIGINT`, `VARCHAR`, `DECIMAL(5,2)`, `DATE`), Primary Keys, Foreign Keys, and `UNIQUE` constraints.
- **STAFF Example (Hypothetical `audit_logs` table, since STAFF is currently missing one):**
  ```sql
  -- Hypothetical example for STAFF
  CREATE TABLE audit_logs (
      id BIGINT NOT NULL AUTO_INCREMENT,
      actor_employee_id BIGINT NULL,
      action_type VARCHAR(50) NOT NULL,
      entity_name VARCHAR(100) NOT NULL,
      created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
      PRIMARY KEY (id),
      CONSTRAINT fk_audit_actor FOREIGN KEY (actor_employee_id) REFERENCES employees(id) ON DELETE SET NULL
  );
  ```
- **Real STAFF Use Case:** Adding new modules like Audit Logging via Flyway migrations (`V8__audit_logs.sql`).
- **Practice Queries:** (Write DDL in a scratch database, not `staff_demo_db`):
  1. *(Beginner)* Write a `CREATE TABLE` for a `skill_tags` lookup table with `id` PK and unique `tag_name`.
  2. *(Beginner)* Write an `ALTER TABLE` statement to add a `notes VARCHAR(500)` column.
  3. *(Beginner)* Write a `DROP TABLE IF EXISTS` statement.
  4. *(Intermediate)* Create a junction table linking `employees` and `skill_tags` with Foreign Keys `ON DELETE CASCADE`.
  5. *(Intermediate)* Add a `UNIQUE` constraint on `(employee_id, tag_id)`.

### LEVEL 4 – Data Manipulation (`INSERT`, `UPDATE`, `DELETE`)
- **Concept:** Adding, modifying, and removing rows safely (always test `WHERE` with `SELECT` first!).
- **STAFF Example (Hypothetical — do NOT run on production data):**
  ```sql
  -- Approve a pending employee skill
  UPDATE employee_skills
  SET validation_status = 'VALIDATED', validated_by = 1, validated_at = NOW()
  WHERE id = 10 AND validation_status = 'PENDING';
  ```
- **Real STAFF Use Case:** Manager approval/rejection in **Skills & Reviews**, updating employee status in **People**.
- **Practice Queries (Read/Draft Only):**
  1. *(Beginner)* Draft an `INSERT` to add a new skill `'GraphQL'` under category `1`.
  2. *(Beginner)* Draft an `UPDATE` to change `projects.status` from `'PLANNED'` to `'ACTIVE'` for `id = 3`.
  3. *(Beginner)* Draft a `DELETE` to remove a draft assessment with `id = 99`.
  4. *(Intermediate)* Draft an `UPDATE` to set `allocation_percent = 50.00` for an employee's allocation.
  5. *(Intermediate)* Draft an `INSERT` into `opportunity_matches` for a suggested candidate.

### LEVEL 5 – Aggregation (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `GROUP BY`, `HAVING`)
- **Concept:** Summarizing rows into metrics. `WHERE` filters *before* grouping; `HAVING` filters *after* grouping.
- **STAFF Example:** Count pending vs. validated skills in `employee_skills`:
  ```sql
  SELECT validation_status, COUNT(*) AS total_claims
  FROM employee_skills
  GROUP BY validation_status;
  ```
  *Expected Output:* `PENDING: 22`, `VALIDATED: 14`.
- **Real STAFF Use Case:** Powering KPI cards on the **Overview Dashboard** and **Department Utilization**.
- **Practice Queries:**
  1. *(Beginner)* Count total `skills` per `category_id`.
  2. *(Beginner)* Find the `AVG(allocation_percent)` and `SUM(allocation_percent)` in `allocations`.
  3. *(Beginner)* Find the `MIN(hire_date)` and `MAX(hire_date)` in `employees`.
  4. *(Intermediate)* Group `employee_skills` by `employee_id` and show only employees with `COUNT(*) > 5` (`HAVING`).
  5. *(Intermediate)* Count how many `job_requirements` exist per `job_title_id`, ordered highest first.

### LEVEL 6 – Joins (`INNER`, `LEFT`, `RIGHT`, `SELF`, `CROSS`, `FULL OUTER` Workaround)
- **Concept:** Combining columns from multiple related tables using Foreign Keys.
- **STAFF Example (Self Join – Manager Hierarchy):**
  ```sql
  SELECT CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
         CONCAT(m.first_name, ' ', m.last_name) AS manager_name
  FROM employees e
  LEFT JOIN employees m ON e.manager_id = m.id;
  ```
  *Expected Output:* Shows all 5 employees alongside their manager's name (`NULL` for `Aarav Sharma`).
- **MySQL `FULL OUTER JOIN` Workaround:** Combine `LEFT JOIN` + `UNION` + `RIGHT JOIN` (e.g., all employees and all projects via `allocations`).
- **Real STAFF Use Case:** Building the **Skill Matrix**, **Org Chart**, and **Project Staffing** views.
- **Practice Queries:**
  1. *(Beginner)* `INNER JOIN` `skills` and `skill_categories` to show skill name + category name.
  2. *(Beginner)* `LEFT JOIN` `employees` and `departments` to list all employees and their department name.
  3. *(Beginner)* `CROSS JOIN` `departments` and `skill_categories` to generate every dept-category pair (for heatmap axes!).
  4. *(Intermediate)* Multi-table `JOIN` (`employees` → `employee_skills` → `skills` → `skill_levels`) to list each employee's skill levels.
  5. *(Intermediate)* `LEFT JOIN` `employees` to `allocations` to find employees with `0%` active allocation (bench capacity).

### LEVEL 7 – Advanced SQL (Subqueries, CTEs, Views, Indexes, Transactions)
- **Concept:** Breaking complex logic into readable steps (`WITH` CTEs), reusable virtual tables (`VIEW`), speedups (`INDEX`), and atomic all-or-nothing updates (`START TRANSACTION` / `COMMIT` / `ROLLBACK`).
- **STAFF Example (CTE for Employee Utilization):**
  ```sql
  WITH active_alloc AS (
      SELECT employee_id, SUM(allocation_percent) AS total_pct
      FROM allocations
      WHERE status IN ('ACTIVE', 'PLANNED')
      GROUP BY employee_id
  )
  SELECT e.first_name, e.last_name, COALESCE(a.total_pct, 0) AS allocated_pct,
         (100 - COALESCE(a.total_pct, 0)) AS bench_pct
  FROM employees e
  LEFT JOIN active_alloc a ON a.employee_id = e.id;
  ```
- **Real STAFF Use Case:** Calculating real-time bench availability for the **AI Talent Search** and **`v_skill_gap`** view.
- **Practice Queries:**
  1. *(Beginner)* Query the existing view `SELECT * FROM v_skill_gap WHERE gap > 0;`.
  2. *(Beginner)* Use a subquery in `WHERE` to find `skills` that have never been claimed in `employee_skills` (`NOT IN`).
  3. *(Beginner)* Run `SHOW INDEX FROM employee_skills;` to inspect existing indexes.
  4. *(Intermediate)* Write a CTE that ranks employees by their average `score_value` across validated skills.
  5. *(Intermediate)* Explain why approving an assessment and updating `employee_skills` should be wrapped in a `TRANSACTION`.

---

## 11. Recommendations for Improving the Database

1. **Resolve the `INACTIVE` Employee Active Allocation:** Add a service-layer rule (or MySQL trigger/check) so marking an employee `INACTIVE` automatically closes or flags their `ACTIVE` rows in `allocations`.
2. **Connect `users` & `user_roles` to Spring Security:** Replace `InMemoryUserDetailsManager` in `SecurityConfig.java` with a database-backed `UserDetailsService` reading `users`, `user_roles`, and `roles`, and link `employees.user_id`.
3. **Add an `audit_logs` Table (Flyway `V8`):** Track who validated skills, changed allocations, or edited employee records with timestamps.
4. **Implement Entities & APIs for `V5__development.sql`:** Expose the 11 existing L&D/Certification/Peer-Review tables in Java so employees can track certifications and development plans.
5. **Align `docker-compose.yml` & Archive Legacy `staff_db`:** Update `docker-compose.yml` to use `staff_demo_db` (or standardize the name across environments) so local and Docker environments match.
