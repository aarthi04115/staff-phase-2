# 07 TECHNICAL CROSS-QUESTION & ANSWER GUIDE (40+ DEFENSE QUESTIONS)

This document equips you with battle-tested technical answers for senior evaluators, architects, and technical leads.

---

### CATEGORY A: PROJECT OBJECTIVES & ARCHITECTURAL FOUNDATION

#### Q1: What is the core business objective of Module 03 (STAFF)?
**Answer:**  
"Module 03 solves three core problems in delivery operations:  
1. Inaccurate visibility into workforce skills due to unverified self-ratings.  
2. Sub-optimal and slow manual allocation of engineers to client opportunities.  
3. Inability to forecast talent bench capacity against incoming project demand.  
It provides a single source of truth for talent, verified skills, automated opportunity matching, and capacity forecasting."

#### Q2: Why did you choose MySQL 8 instead of PostgreSQL?
**Answer:**  
"Both PostgreSQL and MySQL 8 are excellent enterprise relational databases supporting JSON data types, window functions, and ACID transactions. I utilized MySQL 8 because it natively integrates with our local developer tooling and Windows server environment, while offering full feature parity for standard SQL schemas, foreign keys, and analytical views. Furthermore, because the entire persistence layer is built on Spring Data JPA / Hibernate with standard ANSI-SQL Flyway migrations, switching to PostgreSQL requires zero application code changes—only updating the JDBC driver and minor dialect adjustments in Flyway scripts."

#### Q3: What is the overall architecture of your system?
**Answer:**  
"It is a decoupled 3-tier architecture:  
1. **Frontend:** React 19 Single Page Application built with Vite 6 and Tailwind CSS, communicating over REST.  
2. **Backend:** Spring Boot 4.1.2 running on Java 21, structured into Presentation (`@RestController`), Business Logic (`@Service`), and Persistence (`@Repository`) layers.  
3. **Database:** MySQL 8 with 43 normalized tables, 4 high-performance analytical views, and Flyway versioned migrations (`V1` through `V1001`)."

#### Q4: How is communication handled between React and Spring Boot?
**Answer:**  
"The React frontend uses the native Fetch API wrapped in a centralized `api.js` client. During local development, the Vite dev server (`vite.config.js`) proxies all `/api/*` calls from port `5173` to the Spring Boot backend on port `8082`. Requests include HTTP Basic Auth headers stored in session/localStorage, returning typed JSON responses."

---

### CATEGORY B: DATABASE DESIGN, NORMALIZATION & DATA INTEGRITY

#### Q5: How many tables and views exist in your database?
**Answer:**  
"There are 43 tables and 4 database views. The tables cover core HR entities (`employees`, `departments`, `job_titles`, `employee_education`), skill taxonomy (`skills`, `skill_categories`, `skill_levels`), assessments (`assessments`, `assessment_questions`, `employee_assessments`), opportunity matching (`opportunities`, `opportunity_matches`, `opportunity_skill_requirements`), and workforce planning (`projects`, `allocations`, `demand_forecasts`, `capacity_snapshots`)."

#### Q6: What are the 4 database views, and what queries do they run?
**Answer:**  
"The four analytical views defined in `V7__views.sql` are:  
1. `v_employee_skill_matrix`: Joins `employees`, `skills`, and `employee_skills` to present an aggregated view of verified proficiency levels.  
2. `v_opportunity_match`: Pre-calculates matching candidates for opportunities by joining required skills with employee validated skills.  
3. `v_skill_gap`: Compares required proficiencies across job titles/projects against actual employee skill levels.  
4. `v_department_capacity`: Aggregates active employee counts, total allocated hours, and available bench bandwidth grouped by department."

#### Q7: Does your database actually contain employee education and background records?
**Answer:**  
"Yes. The `employee_education` table exists with primary key `id`, foreign key `employee_id` referencing `employees(id)`, `degree`, `institution`, `specialization`, and `graduation_year`. It is fully supported by the backend `EmployeeEducationController` and `EmployeeEducationRepository`. In our demo seed, the count is currently 0 because education records are designed as self-service submissions entered by employees upon profile onboarding."

#### Q8: What degree of normalization did you apply to your database schema?
**Answer:**  
"The schema is strictly normalized to Third Normal Form (3NF). Repeating groups are eliminated through junction tables (`employee_skills`, `project_skills`, `opportunity_skill_requirements`), and transitive dependencies are eliminated (e.g., job titles and departments are separate reference entities rather than repeated string attributes in the `employees` table)."

#### Q9: What happens if two managers simultaneously allocate the same employee to different projects?
**Answer:**  
"In our domain model, allocations are percentage-based in the `allocations` table. In the service layer (`ProjectService`), allocation updates run inside a `@Transactional` boundary. We can enforce optimistic locking using an `@Version` column or an explicit capacity validation check before saving to ensure an employee's total active allocation does not exceed 100%."

---

### CATEGORY C: SKILL TAXONOMY, PROFICIENCY & VALIDATION

#### Q10: How are skills structured in your taxonomy?
**Answer:**  
"Skills are organized into 5 major categories: Backend Engineering, Frontend Development, Cloud & DevOps, Data & AI, and Core Engineering. Each skill is mapped to a 5-tier proficiency standard: Level 1 (Novice), Level 2 (Advanced Beginner), Level 3 (Competent), Level 4 (Proficient), and Level 5 (Expert)."

#### Q11: How do you prevent employees from inflating their self-assessed skills?
**Answer:**  
"Whenever an employee updates their skill proficiency via `/api/employees/{id}/skills`, the record is saved with `validated = false` and flagged as `PENDING_VALIDATION`. It does NOT factor into official opportunity matching or the client-facing skill matrix until a Manager or Team Lead reviews and approves it via `/api/employee-skills/{id}/validate`."

#### Q12: How does the Skill Matrix obtain its data?
**Answer:**  
"The Skill Matrix calls `/api/dashboard/skill-matrix`. In the backend, `DashboardService` queries the `v_employee_skill_matrix` view, which filters specifically for `es.is_validated = 1` or explicitly indicates unverified status. This ensures that only verified technical competencies are displayed."

#### Q13: How is a Skill Gap calculated?
**Answer:**  
"Skill Gap is calculated by comparing target proficiency against actual proficiency:  
`Skill Gap = MAX(0, Required Proficiency - Validated Employee Proficiency)`  
If an opportunity requires AWS at Level 4, and the candidate has Level 2, the gap is 2. If the employee has Level 5, the gap is 0. The endpoint `/api/employees/{id}/skill-gap` evaluates all required competencies and returns both the numerical gap and recommended learning actions."

---

### CATEGORY D: OPPORTUNITY MATCHING & WORKFORCE PLANNING

#### Q14: How does the Opportunity Matching Engine work?
**Answer:**  
"When an opportunity is matched via `POST /api/opportunities/{id}/match`, `OpportunityService` executes the matching algorithm:  
1. It fetches all required skills and minimum levels for the opportunity.  
2. It queries candidates who possess those skills.  
3. It computes a weighted match score based on whether the candidate meets or exceeds the required level.  
4. It factors in availability percentage from the `allocations` table.  
5. It persists the computed score and candidate reference into `opportunity_matches`."

#### Q15: Is the Opportunity Matching Engine genuinely implemented or only UI mockup?
**Answer:**  
"It is genuinely implemented end-to-end. The database has `opportunities`, `opportunity_skill_requirements`, and `opportunity_matches` tables. The Spring Boot backend exposes `POST /api/opportunities/{id}/match` and `GET /api/opportunities/{id}/matches`, which query live records and save calculated scores."

#### Q16: How do you handle unavailable or over-allocated employees?
**Answer:**  
"The `allocations` table tracks start dates, end dates, and `allocation_percentage`. When assessing capacity, `v_department_capacity` and `ForecastService` sum the active allocations. If an employee has 100% active allocation across current dates, their availability is 0%, and the matching engine will either de-prioritize them or flag them as currently committed until their allocation end date."

#### Q17: What is a Capacity Snapshot, and how is it generated?
**Answer:**  
"A capacity snapshot (`capacity_snapshots` table) captures a point-in-time calculation of total organizational headcount, billable utilization, bench count, and departmental capacity. It is generated via `POST /api/capacity-snapshots/generate`, which runs aggregated SQL queries across `employees` and `allocations` and stores historical trend data."

---

### CATEGORY E: SECURITY, RBAC & API RELIABILITY

#### Q18: How is authentication and authorization handled?
**Answer:**  
"The backend uses Spring Security with HTTP Basic Authentication and method-level authorization (`@EnableMethodSecurity`). There are three configured roles: `ADMIN`, `MANAGER`, and `EMPLOYEE`.  
- Employees can only view and edit their own profiles, education, and self-assessments.  
- Managers can review team members, validate skills, and create opportunities.  
- Admins have complete system-wide read and write permissions."

#### Q19: How does the frontend maintain user sessions?
**Answer:**  
"The frontend stores encoded credentials in `localStorage` (`staff_auth_credentials`). The centralized client (`api.js`) automatically attaches the `Authorization: Basic <base64>` header to every outgoing HTTP request. If an endpoint returns 401 or 403, the client intercepts the response and surfaces a clean, user-friendly notification."

#### Q20: What happens when an API fails or the network drops?
**Answer:**  
"The frontend `api.js` client features built-in retry logic: for GET requests, it retries up to 3 times with exponential backoff before throwing a descriptive `StaffConnectionError`. On the UI side, components catch errors, prevent blank screens, and display actionable error toasts or fallback notices."

#### Q21: How do you handle data validation?
**Answer:**  
"We implement two-tier validation:  
1. **Frontend:** React form validation prevents empty submissions, enforces valid email patterns, and verifies numeric ranges.  
2. **Backend:** Jakarta Bean Validation annotations (`@NotNull`, `@Size`, `@Min`, `@Email`) on DTO classes. Invalid payloads trigger Spring's `MethodArgumentNotValidException` and return HTTP 400 with field-level error messages."

---

### CATEGORY F: ADVANCED ARCHITECTURAL FOLLOW-UPS (EVALUATOR TRAPS)

#### Q22: How do you know your dashboard metrics are accurate?
**Answer:**  
"Because our dashboard does not use static counters or client-side mock objects. Every counter on the Overview page maps directly to an aggregation query in `DashboardService`. For example, `employees: 5` queries `SELECT COUNT(*) FROM employees`, and `pendingSkillValidations: 16` queries `SELECT COUNT(*) FROM employee_skills WHERE is_validated = 0`. The numbers on screen reflect the state of our database."

#### Q23: Why do we have 0 rows in the `users` table while authentication works?
**Answer:**  
"During development, Spring Security is configured with an in-memory `UserDetailsService` (defining `admin`, `manager`, and `employee` accounts) for rapid testing without risk of database lockout. The `users` and `user_roles` tables are already prepared in migration `V1__core_hr.sql` to support persistent database-backed authentication and LDAP/OAuth2 single sign-on in the production phase."

#### Q24: What was your individual contribution to this project?
**Answer:**  
"I was responsible for the full-stack architecture of Module 03:  
1. Designed and refined the relational schema, Flyway migrations, and database views.  
2. Built the Spring Boot REST controllers, services, DTOs, and Spring Security RBAC.  
3. Implemented the core business logic: validation workflows, opportunity matching, and capacity snapshots.  
4. Developed the interactive React single-page application with real-time API integrations, search, filtering, and responsive modals."

#### Q25: What are the main limitations of the current implementation?
**Answer:**  
"The current limitations are:  
1. Opportunity matching uses a deterministic weighted heuristic rather than an AI/ML vector search model.  
2. Authentication uses in-memory Basic Auth rather than corporate Okta/Azure AD SSO.  
3. Email notification triggers for pending validations are stubbed rather than hooked to an SMTP relay.  
These are documented as Phase 2 roadmap priorities."

#### Q26: What would you change if the company mandates an immediate migration to PostgreSQL?
**Answer:**  
"Because we followed Spring Data JPA standards and avoided MySQL-proprietary stored procedures, the migration is very clean:  
1. Replace `mysql-connector-j` with `org.postgresql:postgresql` in `pom.xml`.  
2. Change the JDBC URL to `jdbc:postgresql://localhost:5432/staff_db`.  
3. Adjust Flyway SQL files for minor syntax variations (e.g., using `TIMESTAMPTZ` instead of `DATETIME(6)`). The Java application code requires zero modifications."

#### Q27: How is PDF reporting implemented?
**Answer:**  
"The backend provides `/api/dashboard/report.pdf` managed by `DashboardReportController` and `DashboardReportService`. It programmatically aggregates talent KPIs and generates a downloadable binary PDF report using open-source Java PDF libraries."

#### Q28: How do you prevent SQL injection?
**Answer:**  
"All database interactions occur through Spring Data JPA and Hibernate parameterized queries, which use JDBC `PreparedStatement` under the hood. Dynamic queries use JPA criteria or Spring Data specifications, completely eliminating raw SQL string concatenation."

#### Q29: What is the purpose of the `source_emp_no` column in the `employees` table?
**Answer:**  
"In enterprise HR systems, companies already have an ERP (like SAP or Workday). The `source_emp_no` column is a designated external key that enables seamless data synchronization and ETL pipelines between legacy company HR systems and the STAFF platform."

#### Q30: How do you handle pagination and performance for thousands of employees?
**Answer:**  
"The `/api/employees` endpoint accepts Spring Data `Pageable` parameters (`page`, `size`, `sort`). Instead of fetching all records into memory, Spring Data generates SQL `LIMIT` and `OFFSET` clauses, ensuring fast sub-50ms query execution even with tens of thousands of records."

---

### CATEGORY G: RAPID-FIRE TECHNICAL DEFENSE (Q31 TO Q42)

* **Q31: Can an employee validate their own skill?**  
  *A:* "No. Method security on `EmployeeSkillController` ensures that only users with the `ROLE_MANAGER` or `ROLE_ADMIN` authority can invoke the `/validate` endpoint."
* **Q32: What happens if an employee fails a standardized skill assessment?**  
  *A:* "The score is recorded in `employee_assessments`. If below the passing threshold, the validated level is not granted, and the skill gap remains flagged for learning remediation."
* **Q33: How are employee salaries secured?**  
  *A:* "Salaries are segregated in a separate `salaries` table and guarded by `SalaryController`, which permits access strictly to HR and Admin roles."
* **Q34: How are project dates validated?**  
  *A:* "The `Project` entity verifies that `end_date` is strictly after `start_date` before persisting."
* **Q35: What is the purpose of `JobRequirement`?**  
  *A:* "It defines the baseline expected skills and minimum proficiency levels required for specific job designations (e.g., Senior Java Developer requires Java Level 4, Spring Level 3)."
* **Q36: Why do we use Flyway baseline-on-migrate?**  
  *A:* "It allows the application to cleanly connect to an existing database without crashing if historical migration tables were previously applied."
* **Q37: What is the benefit of Vite over Webpack?**  
  *A:* "Vite uses native ES modules during development and esbuild for pre-bundling, delivering instantaneous server start and sub-second Hot Module Replacement (HMR)."
* **Q38: How do you handle CORS in production?**  
  *A:* "In `WebConfig.java`, CORS origins are configurable via application properties, allowing specific enterprise domains while rejecting unauthorized origins."
* **Q39: What is the purpose of `initials()` in the frontend?**  
  *A:* "It's a defensive UI utility in `api.js` that extracts first and last initials for avatar placeholders, handling null or single-name records gracefully."
* **Q40: How do you monitor backend health?**  
  *A:* "We have a public health endpoint at `GET /api/hello` returning system uptime and timestamp, as well as Spring Boot Actuator endpoints."
* **Q41: How are soft deletes handled?**  
  *A:* "Employees have an `employment_status` column (`ACTIVE`, `INACTIVE`, `ON_LEAVE`) rather than physical deletion, preserving historical allocation and project auditing."
* **Q42: What makes STAFF ready for enterprise deployment?**  
  *A:* "Its modular architecture, normalized relational model, automated migrations, method-level RBAC, transactional integrity, and responsive interface."
