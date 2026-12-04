# STAFF COMPLETE REST API INVENTORY

All endpoints require HTTP Basic Auth credentials (`admin:admin`, `manager:manager`, `employee:employee`) except where marked **Public**.

---

## 1. Core Endpoints Table

| # | Domain | HTTP Method | Endpoint Path | Allowed Roles | DB Interaction | Status |
|---|---|---|---|---|---|---|
| 1 | **System** | `GET` | `/api/hello` | **Public** | None | IMPLEMENTED |
| 2 | **User** | `GET` | `/api/me` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `employees` | IMPLEMENTED |
| 3 | **Dashboard** | `GET` | `/api/dashboard/summary` | `ADMIN`, `MANAGER` | `employees`, `departments`, `skills`, `opportunities`, `employee_skills` | IMPLEMENTED |
| 4 | **Dashboard** | `GET` | `/api/dashboard/skill-matrix` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `v_employee_skill_matrix` view | IMPLEMENTED |
| 5 | **Dashboard** | `GET` | `/api/dashboard/skill-summary` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `v_employee_skill_matrix` view | IMPLEMENTED |
| 6 | **Dashboard** | `GET` | `/api/dashboard/skill-gaps` | `ADMIN`, `MANAGER` | `v_skill_gap` view | IMPLEMENTED |
| 7 | **Dashboard** | `GET` | `/api/dashboard/capacity` | `ADMIN`, `MANAGER` | `v_department_capacity` view | IMPLEMENTED |
| 8 | **Dashboard** | `GET` | `/api/dashboard/opportunity-matches`| `ADMIN`, `MANAGER`| `v_opportunity_match` view | IMPLEMENTED |
| 9 | **Reporting** | `GET` | `/api/dashboard/report.pdf` | `ADMIN`, `MANAGER` | Multiple tables (binary PDF stream) | IMPLEMENTED |
| 10| **Employees** | `GET` | `/api/employees` | `ADMIN`, `MANAGER` | `employees`, `departments`, `job_titles` | IMPLEMENTED |
| 11| **Employees** | `POST`| `/api/employees` | `ADMIN`, `MANAGER` | `employees` | IMPLEMENTED |
| 12| **Employees** | `GET` | `/api/employees/{id}` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `employees`, `employee_skills`, `allocations` | IMPLEMENTED |
| 13| **Employees** | `PUT` | `/api/employees/{id}` | `ADMIN`, `MANAGER` | `employees` | IMPLEMENTED |
| 14| **Employees** | `PATCH`| `/api/employees/{id}/status` | `ADMIN`, `MANAGER` | `employees` | IMPLEMENTED |
| 15| **Employees** | `DELETE`| `/api/employees/{id}` | `ADMIN`, `MANAGER` | `employees` | IMPLEMENTED |
| 16| **Education** | `GET` | `/api/employees/{id}/education` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `employee_education` | IMPLEMENTED |
| 17| **Education** | `POST`| `/api/employees/{id}/education` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `employee_education` | IMPLEMENTED |
| 18| **Education** | `PUT` | `/api/employees/{id}/education/{educationId}` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `employee_education` | IMPLEMENTED |
| 19| **Education** | `DELETE`| `/api/employees/{id}/education/{educationId}`| `ADMIN`, `MANAGER`, `EMPLOYEE` | `employee_education` | IMPLEMENTED |
| 20| **Organization**| `GET`| `/api/departments` | `ADMIN`, `MANAGER` | `departments` | IMPLEMENTED |
| 21| **Organization**| `POST`| `/api/departments` | `ADMIN`, `MANAGER` | `departments` | IMPLEMENTED |
| 22| **Organization**| `GET`| `/api/job-titles` | `ADMIN`, `MANAGER` | `job_titles` | IMPLEMENTED |
| 23| **Organization**| `POST`| `/api/job-titles` | `ADMIN`, `MANAGER` | `job_titles` | IMPLEMENTED |
| 24| **Taxonomy** | `GET` | `/api/skill-categories` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `skill_categories` | IMPLEMENTED |
| 25| **Taxonomy** | `POST`| `/api/skill-categories` | `ADMIN`, `MANAGER` | `skill_categories` | IMPLEMENTED |
| 26| **Taxonomy** | `GET` | `/api/skills` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `skills`, `skill_categories` | IMPLEMENTED |
| 27| **Taxonomy** | `POST`| `/api/skills` | `ADMIN`, `MANAGER` | `skills` | IMPLEMENTED |
| 28| **Taxonomy** | `GET` | `/api/skill-levels` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `skill_levels` | IMPLEMENTED |
| 29| **Taxonomy** | `POST`| `/api/skill-levels` | `ADMIN`, `MANAGER` | `skill_levels` | IMPLEMENTED |
| 30| **Taxonomy** | `GET` | `/api/job-requirements` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `job_requirements` | IMPLEMENTED |
| 31| **Taxonomy** | `POST`| `/api/job-requirements` | `ADMIN`, `MANAGER` | `job_requirements` | IMPLEMENTED |
| 32| **Employee Skills**| `GET`| `/api/employees/{id}/skills` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `employee_skills` | IMPLEMENTED |
| 33| **Employee Skills**| `PUT`| `/api/employees/{id}/skills` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `employee_skills` | IMPLEMENTED |
| 34| **Employee Skills**| `GET`| `/api/employee-skills/pending`| `ADMIN`, `MANAGER` | `employee_skills` | IMPLEMENTED |
| 35| **Employee Skills**| `PATCH`| `/api/employee-skills/{id}/validate` | `ADMIN`, `MANAGER` | `employee_skills` | IMPLEMENTED |
| 36| **Employee Skills**| `PATCH`| `/api/employee-skills/{id}/reject` | `ADMIN`, `MANAGER` | `employee_skills` | IMPLEMENTED |
| 37| **Assessments** | `GET` | `/api/assessments` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `assessments`, `skills` | IMPLEMENTED |
| 38| **Assessments** | `POST`| `/api/assessments` | `ADMIN`, `MANAGER` | `assessments`, `assessment_questions` | IMPLEMENTED |
| 39| **Assessments** | `POST`| `/api/assessments/{id}/assign` | `ADMIN`, `MANAGER` | `employee_assessments` | IMPLEMENTED |
| 40| **Assessments** | `GET` | `/api/assessments/{id}/assignments` | `ADMIN`, `MANAGER` | `employee_assessments` | IMPLEMENTED |
| 41| **Assessments** | `GET` | `/api/employees/{id}/assessments` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `employee_assessments` | IMPLEMENTED |
| 42| **Assessments** | `POST`| `/api/employee-assessments/{id}/submit`| `ADMIN`, `MANAGER`, `EMPLOYEE` | `employee_assessments`, `assessment_responses` | IMPLEMENTED |
| 43| **Assessments** | `PATCH`| `/api/employee-assessments/{id}/validate`| `ADMIN`, `MANAGER`| `employee_assessments` | IMPLEMENTED |
| 44| **Opportunities**| `GET`| `/api/opportunities` | `ADMIN`, `MANAGER` | `opportunities`, `departments` | IMPLEMENTED |
| 45| **Opportunities**| `POST`| `/api/opportunities` | `ADMIN`, `MANAGER` | `opportunities`, `opportunity_skill_requirements` | IMPLEMENTED |
| 46| **Matching Engine**| `POST`| `/api/opportunities/{id}/match`| `ADMIN`, `MANAGER` | `opportunity_skill_requirements`, `employee_skills`, `opportunity_matches` | IMPLEMENTED |
| 47| **Matching Engine**| `GET`| `/api/opportunities/{id}/matches`| `ADMIN`, `MANAGER`| `opportunity_matches`, `employees` | IMPLEMENTED |
| 48| **Matching Engine**| `PATCH`| `/api/opportunity-matches/{id}/status`| `ADMIN`, `MANAGER` | `opportunity_matches` | IMPLEMENTED |
| 49| **Skill Gap** | `GET` | `/api/employees/{id}/skill-gap` | `ADMIN`, `MANAGER`, `EMPLOYEE` | `job_requirements`, `employee_skills` | IMPLEMENTED |
| 50| **Projects** | `GET` | `/api/projects` | `ADMIN`, `MANAGER` | `projects` | IMPLEMENTED |
| 51| **Projects** | `POST`| `/api/projects` | `ADMIN`, `MANAGER` | `projects`, `project_skills` | IMPLEMENTED |
| 52| **Allocations** | `GET` | `/api/allocations` | `ADMIN`, `MANAGER` | `allocations`, `employees`, `projects` | IMPLEMENTED |
| 53| **Allocations** | `POST`| `/api/allocations` | `ADMIN`, `MANAGER` | `allocations` | IMPLEMENTED |
| 54| **Forecasting** | `GET` | `/api/forecasts` | `ADMIN`, `MANAGER` | `demand_forecasts`, `forecast_lines` | IMPLEMENTED |
| 55| **Forecasting** | `POST`| `/api/forecasts` | `ADMIN`, `MANAGER` | `demand_forecasts`, `forecast_lines` | IMPLEMENTED |
| 56| **Forecasting** | `GET` | `/api/capacity-snapshots` | `ADMIN`, `MANAGER` | `capacity_snapshots` | IMPLEMENTED |
| 57| **Forecasting** | `POST`| `/api/capacity-snapshots/generate`| `ADMIN`, `MANAGER` | `capacity_snapshots`, `allocations` | IMPLEMENTED |
| 58| **Salaries** | `GET` | `/api/salaries` | `ADMIN`, `MANAGER` | `salaries`, `employees` | IMPLEMENTED |
| 59| **Salaries** | `POST`| `/api/salaries` | `ADMIN`, `MANAGER` | `salaries` | IMPLEMENTED |
