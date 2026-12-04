# STAFF DATABASE SCHEMA & SQL AUDIT REPORT

## 1. Schema Overview
- **Database Engine:** MySQL Server 8.0.46
- **Database Name:** `staff_demo_db` (also supports `staff_db`)
- **Character Set / Collation:** `utf8mb4` / `utf8mb4_unicode_ci`
- **Total Tables in DB:** 42 Data Tables + 1 Flyway History Table = 43 Tables
- **Total SQL Views:** 4 Analytical Views
- **JPA Entities in Backend:** 31 Active Entities

---

## 2. Database Table Inventory & Mapping

| Table Name | Primary Key | Key Foreign Keys | Purpose & Business Entity | Status in JPA |
|---|---|---|---|---|
| `employees` | `id` (BIGINT AUTO) | `department_id`, `job_title_id`, `manager_id`, `user_id` | Core HR employee master data | `Employee.java` |
| `departments` | `id` (BIGINT AUTO) | `company_id` | Organizational delivery units | `Department.java` |
| `job_titles` | `id` (BIGINT AUTO) | `company_id` | Standardized job designations | `JobTitle.java` |
| `employee_education` | `id` (BIGINT AUTO) | `employee_id` | Academic degrees & institutions | `EmployeeEducation.java` |
| `companies` | `id` (BIGINT AUTO) | None | Multi-tenant organization entities | `Company.java` |
| `salaries` | `id` (BIGINT AUTO) | `employee_id` | Employee compensation records | `Salary.java` |
| `skills` | `id` (BIGINT AUTO) | `category_id` | 40 Cataloged technical skills | `Skill.java` |
| `skill_categories` | `id` (BIGINT AUTO) | None | 5 Core skill categories | `SkillCategory.java` |
| `skill_levels` | `id` (BIGINT AUTO) | None | 5-tier proficiency standard (1-5) | `SkillLevel.java` |
| `employee_skills` | `id` (BIGINT AUTO) | `employee_id`, `skill_id`, `skill_level_id` | Skill proficiencies & validation status | `EmployeeSkill.java` |
| `job_requirements` | `id` (BIGINT AUTO) | `job_title_id`, `skill_id`, `required_level_id` | Baseline skills required per job title | `JobRequirement.java` |
| `assessments` | `id` (BIGINT AUTO) | `skill_id` | Technical competency benchmarks | `Assessment.java` |
| `assessment_questions` | `id` (BIGINT AUTO) | `assessment_id` | Question items for assessments | `AssessmentQuestion.java` |
| `question_options` | `id` (BIGINT AUTO) | `question_id` | Multiple choice option answers | `QuestionOption.java` |
| `employee_assessments` | `id` (BIGINT AUTO) | `employee_id`, `assessment_id` | Assessment assignments & scores | `EmployeeAssessment.java` |
| `assessment_responses` | `id` (BIGINT AUTO) | `employee_assessment_id`, `question_id` | Answers submitted by employees | `AssessmentResponse.java` |
| `opportunities` | `id` (BIGINT AUTO) | `department_id` | Open project positions | `Opportunity.java` |
| `opportunity_skill_requirements` | `id` (BIGINT AUTO) | `opportunity_id`, `skill_id`, `required_level_id` | Required competencies for opportunity | `OpportunitySkillRequirement.java`|
| `opportunity_matches` | `id` (BIGINT AUTO) | `opportunity_id`, `employee_id` | Calculated candidate match scores | `OpportunityMatch.java` |
| `skill_gap_analyses` | `id` (BIGINT AUTO) | `employee_id`, `job_title_id`, `skill_id` | Gaps between required & current levels| `SkillGapAnalysis.java` |
| `projects` | `id` (BIGINT AUTO) | `department_id` | Client delivery engagements | `Project.java` |
| `project_skills` | `id` (BIGINT AUTO) | `project_id`, `skill_id` | Technologies required by projects | `ProjectSkill.java` |
| `employee_projects` | `id` (BIGINT AUTO) | `employee_id`, `project_id` | Project assignment history | `EmployeeProject.java` |
| `allocations` | `id` (BIGINT AUTO) | `employee_id`, `project_id`, `opportunity_id` | Active resource commitment (% time) | `Allocation.java` |
| `demand_forecasts` | `id` (BIGINT AUTO) | `department_id` | Headcount demand projections | `DemandForecast.java` |
| `forecast_lines` | `id` (BIGINT AUTO) | `demand_forecast_id`, `job_title_id`, `skill_id` | Granular skill-wise forecast rows | `ForecastLine.java` |
| `capacity_snapshots` | `id` (BIGINT AUTO) | `department_id`, `job_title_id` | Point-in-time utilization records | `CapacitySnapshot.java` |
| `users` | `id` (BIGINT AUTO) | None | Application accounts (SSO ready) | `User.java` |
| `roles` | `id` (BIGINT AUTO) | None | System roles (`ADMIN`, `MANAGER`, etc.) | `Role.java` |
| `user_roles` | None (Composite) | `user_id`, `role_id` | User-to-role assignment junction | `UserRole.java` |
| `certifications` | `id` (BIGINT AUTO) | None | Industry certifications | Unmapped in JPA |
| `certification_skills` | `id` (BIGINT AUTO) | `certification_id`, `skill_id` | Skills certified | Unmapped in JPA |
| `employee_certifications` | `id` (BIGINT AUTO) | `employee_id`, `certification_id` | Certifications earned by employees | Unmapped in JPA |
| `training_courses` | `id` (BIGINT AUTO) | None | Training and upskilling courses | Unmapped in JPA |
| `course_skills` | `id` (BIGINT AUTO) | `course_id`, `skill_id` | Skills taught by training courses | Unmapped in JPA |
| `employee_courses` | `id` (BIGINT AUTO) | `employee_id`, `course_id` | Course enrollment & completions | Unmapped in JPA |
| `development_plans` | `id` (BIGINT AUTO) | `employee_id` | Career development plans | Unmapped in JPA |
| `development_goals` | `id` (BIGINT AUTO) | `development_plan_id` | Specific upskilling goals | Unmapped in JPA |
| `peer_reviews` | `id` (BIGINT AUTO) | `employee_id`, `reviewer_id` | 360-degree peer feedback sessions | Unmapped in JPA |
| `peer_review_skills` | `id` (BIGINT AUTO) | `peer_review_id`, `skill_id` | Skill ratings from peer reviews | Unmapped in JPA |
| `feedback_sessions` | `id` (BIGINT AUTO) | `employee_id`, `manager_id` | 1-on-1 manager review notes | Unmapped in JPA |

---

## 3. Database Analytical Views (Verified from `V7__views.sql`)

### A. `v_employee_skill_matrix`
- **Definition:** Aggregates employees, active skills, proficiency tiers, and manager validation status.
- **Used by:** `/api/dashboard/skill-matrix`, `/insights` view, and 2D heatmap.

### B. `v_skill_gap`
- **Definition:** Compares `job_requirements.required_level` with the employee's highest validated `employee_skills.score_value`.
- **Gap Formula:** `GREATEST(required_score - COALESCE(current_score, 0), 0)`.
- **Used by:** `/api/dashboard/skill-gaps` and `/insights` role gap table.

### C. `v_department_capacity`
- **Definition:** Aggregates active headcount, sums active allocation percentages from `allocations`, and calculates `avg_utilization_percent`.
- **Used by:** `/api/dashboard/capacity` and `/planning` dashboard.

### D. `v_opportunity_match`
- **Definition:** Joins `opportunity_matches` with `opportunities` and `employees`, returning match score, gaps count, and candidate match status.
- **Used by:** `/api/dashboard/opportunity-matches` and `/opportunities`.

---

## 4. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    DEPARTMENT ||--o{ EMPLOYEE : employs
    JOB_TITLE ||--o{ EMPLOYEE : classifies
    EMPLOYEE ||--o{ EMPLOYEE_SKILL : possesses
    SKILL ||--o{ EMPLOYEE_SKILL : classified_under
    SKILL_CATEGORY ||--o{ SKILL : contains
    SKILL_LEVEL ||--o{ EMPLOYEE_SKILL : grades
    JOB_TITLE ||--o{ JOB_REQUIREMENT : demands
    SKILL ||--o{ JOB_REQUIREMENT : specifies
    OPPORTUNITY ||--o{ OPPORTUNITY_SKILL_REQUIREMENT : requires
    OPPORTUNITY ||--o{ OPPORTUNITY_MATCH : matches
    EMPLOYEE ||--o{ OPPORTUNITY_MATCH : matched_to
    PROJECT ||--o{ ALLOCATION : allocates
    EMPLOYEE ||--o{ ALLOCATION : assigned
    DEPARTMENT ||--o{ CAPACITY_SNAPSHOT : snapshots
    ASSESSMENT ||--o{ ASSESSMENT_QUESTION : contains
    ASSESSMENT ||--o{ EMPLOYEE_ASSESSMENT : assigned_to
```
