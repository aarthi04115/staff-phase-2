# STAFF IMPLEMENTATION GAP ANALYSIS & TRACEABILITY MATRIX

## 1. Traceability Status Matrix

| Capability / Feature | Existing Status | Evidence in Codebase / Database | Missing Work / Gaps | Priority |
|---|---|---|---|---|
| **Employee Master Data** | **IMPLEMENTED** | `Employee.java`, `EmployeeController.java`, `employees` table (5 rows seeded). | Pagination is implemented, but bulk CSV import of legacy employees is pending. | P2 |
| **Employee Education Records** | **IMPLEMENTED** | `EmployeeEducation.java`, `EmployeeEducationController.java`, `employee_education` table. | Dedicated "Education" tab inside React employee modal pending. | P2 |
| **Skill Taxonomy (40 Skills)** | **IMPLEMENTED** | `skills`, `skill_categories`, `skill_levels`, `TaxonomyService.java`. | Hierarchical sub-skills / technology parent-child trees are not modeled. | P3 |
| **Validated Self-Assessment** | **IMPLEMENTED** | `employee_skills`, `EmployeeSkillService.java`, pending queue at `/api/employee-skills/pending`. | Automated email/Slack alerts when self-rating is submitted are pending. | P2 |
| **Skill Matrix & Heatmap** | **IMPLEMENTED** | `v_employee_skill_matrix` view, `InsightsView.jsx`, interactive 2D heatmap. | Exporting matrix view directly to Excel/CSV. | P3 |
| **Opportunity Matching Engine** | **IMPLEMENTED** | `OpportunityService.java` weighted score math, `opportunity_matches` table. | Availability % is tracked in allocations but not currently factored into the match formula. | P1 |
| **Capacity Snapshots** | **IMPLEMENTED** | `ForecastService.java`, `capacity_snapshots` table (18 snapshots seeded), `/planning` view. | Automated nightly cron trigger to take snapshots automatically. | P2 |
| **Bench & Resource Availability**| **IMPLEMENTED** | `allocations` table (4 rows), `v_department_capacity` view. | Automatic alerts when an employee's allocation end date is within 14 days. | P2 |
| **Standardized Assessments** | **IMPLEMENTED** | `assessments`, `assessment_questions`, `employee_assessments`, `AssessmentController.java`. | Timed auto-submission when assessment countdown reaches 0. | P3 |
| **Role-Based Access Control** | **IMPLEMENTED** | `SecurityConfig.java` with `@EnableMethodSecurity`, 3 roles (`ADMIN`, `MANAGER`, `EMPLOYEE`). | In-memory authentication should be connected to database `users` table or corporate SSO. | P1 |
| **AI Resume Skill Extraction** | **NOT IMPLEMENTED** | Zero LLM or Claude dependencies in `pom.xml`. | Complete pipeline needed: PDF parser, Claude API client, taxonomy normalization. | P1 (AI) |
| **Natural Language Search** | **NOT IMPLEMENTED** | Keyword search only in `EmployeeService.java`. | LLM query-to-JSON filter generator and Spring Data specification builder. | P2 (AI) |
| **Predictive Skill Forecasting** | **NOT IMPLEMENTED** | Static SQL snapshots only. | Time-series regression modeling on historical pipeline data. | P3 (AI) |

---

## 2. Priority Fixes & Recommendations

### P1: Opportunity Matching Availability Integration
- **Current Issue:** In `OpportunityService.java`, matching scores are computed solely on technical skill overlap:
  $$\text{MatchScore} = \frac{\sum (\text{weight} \times \text{ratio})}{\sum \text{weight}} \times 100$$
- **Recommendation:** Query active allocations from `AllocationRepository` for the opportunity duration. If candidate allocation is already 100%, either disqualify the candidate or reduce effective match score to reflect unreadiness.

### P1: Enterprise SSO & Database Authentication
- **Current Issue:** `SecurityConfig.java` relies on `InMemoryUserDetailsManager`.
- **Recommendation:** Connect `UserDetailsService` to `UserRepository` and `UserRoleRepository` (schema is already created in `V1__core_hr.sql`) or configure Spring Security OAuth2 Client for Okta / Azure AD.

### P2: Automated Notification Event Listeners
- **Current Issue:** Manager review relies on manually inspecting the pending queue.
- **Recommendation:** Publish Spring `ApplicationEvent` upon `PUT /api/employees/{id}/skills` to send asynchronous alerts to the reporting manager.
