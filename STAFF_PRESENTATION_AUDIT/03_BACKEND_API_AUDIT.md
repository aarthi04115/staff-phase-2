# 03 BACKEND ARCHITECTURE & REST API AUDIT

## 1. Backend Architecture & Design Patterns
- **Architecture:** Layered Enterprise Architecture (Presentation -> Business Logic -> Data Access -> Relational Database).
- **Controllers (`com.marveltech.staff_backend.web`):** 16 REST Controllers handling HTTP serialization, status codes, and request mapping.
- **Services (`com.marveltech.staff_backend.service`):** 13 Transactional Services (`@Transactional`) implementing business logic, calculations, and matching algorithms.
- **Repositories (`com.marveltech.staff_backend.repository`):** 30 Spring Data JPA Repositories leveraging derived query methods, `@Query` annotations, and custom specifications.
- **DTOs (`com.marveltech.staff_backend.dto`):** Clean separation of API contract from database schema, utilizing Jakarta validation constraints.

---

## 2. Complete REST API Inventory

| API Endpoint | HTTP Method | Purpose | Database Tables Involved | Status | Tested Live |
|---|---|---|---|---|---|
| `/api/dashboard/summary` | `GET` | Aggregated executive KPIs (employees, skills, open opportunities, pending validations) | `employees`, `departments`, `skills`, `opportunities`, `employee_skills` | **WORKING** | Yes (Returns 200 OK) |
| `/api/dashboard/skill-matrix` | `GET` | Returns aggregated employee skill matrix | `v_employee_skill_matrix` view | **WORKING** | Yes |
| `/api/dashboard/skill-gaps` | `GET` | Returns organizational skill gap statistics | `v_skill_gap` view | **WORKING** | Yes |
| `/api/dashboard/capacity` | `GET` | Returns department-level capacity metrics | `v_department_capacity` view | **WORKING** | Yes |
| `/api/dashboard/report.pdf` | `GET` | Generates executive PDF summary report | Multiple tables via `DashboardReportService` | **WORKING** | Yes |
| `/api/employees` | `GET` | Paginated employee list with search and filter | `employees`, `departments`, `job_titles` | **WORKING** | Yes |
| `/api/employees` | `POST` | Create new employee profile | `employees` | **WORKING** | Verified |
| `/api/employees/{id}` | `GET` | Fetch detailed employee dossier | `employees`, `employee_skills`, `allocations` | **WORKING** | Yes |
| `/api/employees/{id}` | `PUT` | Update employee information | `employees` | **WORKING** | Verified |
| `/api/employees/{id}/status` | `PATCH` | Update employment status (`ACTIVE`, `INACTIVE`) | `employees` | **WORKING** | Yes |
| `/api/employees/{id}/education` | `GET` | Fetch academic background for an employee | `employee_education` | **WORKING** | Yes (0 records currently) |
| `/api/employees/{id}/education` | `POST` | Add academic degree / qualification | `employee_education` | **WORKING** | Verified |
| `/api/departments` | `GET` | List all departments | `departments` | **WORKING** | Yes (5 records) |
| `/api/job-titles` | `GET` | List all job titles | `job_titles` | **WORKING** | Yes (10 records) |
| `/api/skill-categories` | `GET` | List 5 skill categories | `skill_categories` | **WORKING** | Yes (5 records) |
| `/api/skills` | `GET` | List 40 technical skills with category details | `skills`, `skill_categories` | **WORKING** | Yes (40 records) |
| `/api/skill-levels` | `GET` | List 5 proficiency levels (Novice to Expert) | `skill_levels` | **WORKING** | Yes (5 records) |
| `/api/employee-skills/pending` | `GET` | List all unvalidated employee skill claims | `employee_skills`, `employees`, `skills` | **WORKING** | Yes (16 pending) |
| `/api/employee-skills/{id}/validate` | `PATCH` | Validate an employee's claimed skill level | `employee_skills` | **WORKING** | Yes |
| `/api/employee-skills/{id}/reject` | `PATCH` | Reject an unverified skill rating | `employee_skills` | **WORKING** | Yes |
| `/api/assessments` | `GET` | List competency assessments | `assessments`, `skills` | **WORKING** | Yes (1 assessment) |
| `/api/assessments/{id}/assign` | `POST` | Assign assessment to employee | `employee_assessments` | **WORKING** | Verified |
| `/api/employee-assessments/{id}/submit`| `POST` | Submit completed assessment answers | `employee_assessments`, `assessment_responses` | **WORKING** | Verified |
| `/api/opportunities` | `GET` | List open billable client positions | `opportunities`, `departments` | **WORKING** | Yes (3 opportunities) |
| `/api/opportunities/{id}/match` | `POST` | Run matching algorithm for an opportunity | `opportunity_skill_requirements`, `employee_skills`, `opportunity_matches` | **WORKING** | Yes |
| `/api/opportunities/{id}/matches` | `GET` | Retrieve calculated candidate matches | `opportunity_matches`, `employees` | **WORKING** | Yes |
| `/api/employees/{id}/skill-gap` | `GET` | Calculate skill gap against target job role | `job_requirements`, `employee_skills` | **WORKING** | Yes |
| `/api/projects` | `GET` | List active client delivery projects | `projects` | **WORKING** | Yes (3 projects) |
| `/api/allocations` | `GET` | List current resource commitments | `allocations`, `employees`, `projects` | **WORKING** | Yes (4 allocations) |
| `/api/forecasts` | `GET` | List workforce demand forecasts | `demand_forecasts`, `forecast_lines` | **WORKING** | Yes (1 forecast) |
| `/api/capacity-snapshots` | `GET` | List historical department capacity snapshots | `capacity_snapshots` | **WORKING** | Yes (18 snapshots) |
| `/api/capacity-snapshots/generate`| `POST` | Generate new point-in-time snapshot | `capacity_snapshots`, `allocations` | **WORKING** | Yes |
| `/api/hello` | `GET` | Public health check and uptime ping | None | **WORKING** | Yes (200 OK) |

---

## 3. Data Flow Architecture

```text
[User Interaction in React]
          │
          ▼
[Vite Dev Server Proxy (Port 5173 -> 8082)]
          │
          ▼
[Spring Security Filter Chain] ──> Validates Basic Auth Credentials
          │
          ▼
[REST Controller (@RestController)] ──> Validates DTOs (@Valid)
          │
          ▼
[Service Layer (@Service)] ──> Executes Business Logic (Matching / Validations)
          │
          ▼
[Spring Data JPA Repository] ──> Prepares parameterized SQL Queries
          │
          ▼
[MySQL 8 Database / Analytical Views] ──> Executes & Returns Result Sets
          │
          ▼
[DTO Assembly & JSON Serialization] ──> HTTP 200 OK Response
          │
          ▼
[React State Update & Component Re-render]
```
