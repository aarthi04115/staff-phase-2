# STAFF Backend - Complete Project Report

## Executive Summary

**Project:** STAFF Backend (Skills, Talent, Allocation, Forecasting, and Human Capital Platform)  
**Company:** MarvelTech  
**Version:** 0.0.1-SNAPSHOT  
**Language:** Java 21  
**Framework:** Spring Boot 4.1.2  
**Database:** MySQL 8 (production), MariaDB 11.4.5 (local dev), H2 (testing)  
**Build Tool:** Maven (via mvnw)  
**Status:** Production-ready core, verified against 300k employee dataset

---

## 1. Business Problem

MarvelTech needed a centralized platform to:
- Track employee skills across 300,000+ employees
- Match employees to internal opportunities based on skill fit
- Identify skill gaps for hiring and training decisions
- Forecast demand for roles and skills
- Manage employee development plans, certifications, and training

Existing solutions were either too expensive (enterprise HCM suites), wrong license (GPL), or missing key features (skills matrix, opportunity matching, forecasting).

---

## 2. Solution Overview

STAFF is a RESTful backend service that provides:

| Module | Capability |
|--------|-----------|
| **Employee Management** | CRUD employees, departments, job titles, org hierarchy, manager relationships |
| **Skill Taxonomy** | 40+ skills across 5 categories, 5 proficiency levels (Beginner to Strategic) |
| **Employee Skills** | Assign skills to employees with level, assessor type, validation status |
| **Skills Validation** | Manager/self validation workflow (PENDING → VALIDATED/REJECTED) |
| **Assessments** | Question banks, multiple-choice questions, scoring, employee assessment attempts |
| **Opportunity Matching** | Internal job postings with skill requirements, employee match scoring, gap analysis |
| **Forecasting & Capacity** | Demand forecasts, capacity snapshots, utilization tracking |
| **Projects** | Project CRUD, required skills per project, employee project assignments |
| **Salaries** | Salary history records per employee |
| **Development** | Development plans, goals, training courses, certifications, feedback, peer reviews |
| **Dashboards** | Summary counts, skill matrix, skill gaps, capacity, opportunity matches |
| **Security** | Role-based access control (ADMIN, MANAGER, EMPLOYEE) via Spring Security |

---

## 3. Technical Architecture

### 3.1 Layered Architecture

```
┌─────────────────────────────────────────┐
│           Client (Frontend/Mobile)       │
└─────────────────────────────────────────┘
                    ↓ HTTP/JSON
┌─────────────────────────────────────────┐
│         REST Controllers (Web Layer)     │
│   /api/employees, /api/skills, /api/     │
│   /api/opportunities, /api/dashboard     │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│          Service Layer (Business Logic)   │
│   EmployeeService, SkillService,         │
│   AssessmentService, OpportunityService  │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│      Spring Data JPA Repositories        │
│   (Database queries, CRUD operations)    │
└─────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────┐
│         Database (MySQL 8 / MariaDB)      │
│   47 tables + 5 views + Flyway migrations│
└─────────────────────────────────────────┘
```

### 3.2 Database Schema

**47 Tables** organized into domains:

| Domain | Tables |
|--------|--------|
| Core HR | companies, departments, job_titles, employees, roles, users, user_roles |
| Skills | skill_categories, skill_levels, skills, job_requirements, skill_assessments |
| Employee Skills | employee_skills |
| Assessments | assessments, assessment_questions, question_options, employee_assessments, assessment_responses |
| Opportunities | opportunities, opportunity_skill_requirements, opportunity_matches, skill_gap_analyses |
| Projects | projects, project_skills, employee_projects, allocations |
| Forecasting | demand_forecasts, forecast_lines, capacity_snapshots |
| Salaries | salaries |
| Development | certifications, certification_skills, employee_certifications, training_courses, course_skills, employee_courses, development_plans, development_goals, feedback_sessions, peer_reviews, peer_review_skills |
| Views | v_department_capacity, v_employee_skill_matrix, v_opportunity_match, v_skill_gap |

### 3.3 Seed Data (V1000 Migration)

| Entity | Count |
|--------|-------|
| Companies | 1 (MarvelTech) |
| Departments | 5 |
| Job Titles | 10 |
| Skill Categories | 5 |
| Skills | 40 |
| Skill Levels | 5 |
| Employees | 5 (demo) |
| Employee Skills | 30 |
| Assessments | 1 (with 5 questions) |
| Employee Assessments | 2 |
| Projects | 3 |
| Project Skills | 7 |
| Employee Projects | 4 |
| Opportunities | 3 |
| Opportunity Skill Requirements | 16 |
| Opportunity Matches | 4 |
| Skill Gap Analyses | 1 |
| Demand Forecasts | 1 |
| Forecast Lines | 3 |
| Capacity Snapshots | 3 |
| Allocations | 4 |
| Certifications | 2 |
| Employee Certifications | 2 |
| Training Courses | 2 |
| Employee Courses | 2 |
| Development Plans | 1 |
| Development Goals | 2 |
| Feedback Sessions | 1 |
| Peer Reviews | 1 |

---

## 4. API Endpoints

### 4.1 Employees
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | /api/employees | List employees (paginated, filterable) | ADMIN, MANAGER, EMPLOYEE |
| GET | /api/employees/{id} | Get employee by ID | ADMIN, MANAGER, EMPLOYEE |
| POST | /api/employees | Create employee | ADMIN, MANAGER |
| PUT | /api/employees/{id} | Update employee | ADMIN, MANAGER |
| PATCH | /api/employees/{id}/status | Update employment status | ADMIN, MANAGER |
| DELETE | /api/employees/{id} | Delete employee | ADMIN |

### 4.2 Organization
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET/POST | /api/departments | List/create departments | ADMIN, MANAGER |
| GET/POST | /api/job-titles | List/create job titles | ADMIN, MANAGER |

### 4.3 Skill Taxonomy
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET/POST | /api/skill-categories | List/create skill categories | ADMIN, MANAGER, EMPLOYEE |
| GET/POST | /api/skills | List/create skills | ADMIN, MANAGER, EMPLOYEE |
| GET/POST | /api/skill-levels | List/create skill levels | ADMIN, MANAGER, EMPLOYEE |
| GET/POST | /api/job-requirements | List/create job-skill requirements | ADMIN, MANAGER |

### 4.4 Employee Skills
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET/PUT | /api/employees/{id}/skills | Get/update employee skills | ADMIN, MANAGER, EMPLOYEE |
| GET | /api/employee-skills/pending | List pending validations | ADMIN, MANAGER |
| PATCH | /api/employee-skills/{id}/validate\|reject | Validate/reject skill | ADMIN, MANAGER |

### 4.5 Assessments
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET/POST | /api/assessments | List/create assessments | ADMIN, MANAGER, EMPLOYEE |
| POST | /api/assessments/{id}/assign | Assign assessment to employee | ADMIN, MANAGER |
| POST | /api/employee-assessments/{id}/submit | Submit assessment answers | EMPLOYEE |
| PATCH | /api/employee-assessments/{id}/validate\|reject | Validate/reject assessment | ADMIN, MANAGER |

### 4.6 Opportunities
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET/POST | /api/opportunities | List/create opportunities | ADMIN, MANAGER |
| POST | /api/opportunities/{id}/match | Match employees to opportunity | ADMIN, MANAGER |
| GET | /api/opportunities/{id}/matches | List opportunity matches | ADMIN, MANAGER |
| PATCH | /api/opportunity-matches/{id}/status | Update match status | ADMIN, MANAGER |
| POST/GET | /api/employees/{id}/skill-gap | Skill gap analysis | ADMIN, MANAGER, EMPLOYEE |

### 4.7 Forecasting & Capacity
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET/POST | /api/forecasts | List/create forecasts | ADMIN, MANAGER |
| PATCH | /api/forecasts/{id}/status | Update forecast status | ADMIN, MANAGER |
| GET | /api/capacity-snapshots | List capacity snapshots | ADMIN, MANAGER |
| POST | /api/capacity-snapshots/generate | Generate capacity snapshot | ADMIN, MANAGER |
| GET/POST | /api/allocations | List/create allocations | ADMIN, MANAGER |

### 4.8 Projects
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET/POST | /api/projects | List/create projects | ADMIN, MANAGER |
| GET/PUT/DELETE | /api/projects/{id} | Project CRUD | ADMIN, MANAGER |
| POST | /api/projects/{id}/skills | Add required skill to project | ADMIN, MANAGER |
| DELETE | /api/skills/{projectSkillId} | Remove project skill | ADMIN, MANAGER |
| POST | /api/projects/{id}/members | Assign employee to project | ADMIN, MANAGER |
| GET | /api/projects/{id}/members | List project members | ADMIN, MANAGER |
| DELETE | /api/members/{memberId} | Remove project member | ADMIN, MANAGER |

### 4.9 Salaries
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | /api/salaries | List salaries (filter by employee) | ADMIN, MANAGER |
| GET | /api/employees/{id}/salaries | List employee salaries | ADMIN, MANAGER |
| POST | /api/employees/{id}/salaries | Create salary record | ADMIN, MANAGER |
| DELETE | /api/salaries/{id} | Delete salary record | ADMIN |

### 4.10 Dashboards
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | /api/dashboard/summary | Summary counts | ADMIN, MANAGER, EMPLOYEE |
| GET | /api/dashboard/skill-matrix | Skill matrix (paginated) | ADMIN, MANAGER, EMPLOYEE |
| GET | /api/dashboard/skill-gaps | Skill gap analyses | ADMIN, MANAGER |
| GET | /api/dashboard/capacity | Capacity utilization | ADMIN, MANAGER |
| GET | /api/dashboard/opportunity-matches | Opportunity matches | ADMIN, MANAGER |

---

## 5. Security Model

### 5.1 Authentication
- HTTP Basic Authentication
- Spring Security filter chain on `/api/**`
- Stateless sessions (no HTTP sessions)

### 5.2 Authorization (Role-Based)
| Role | Permissions |
|------|-------------|
| **ADMIN** | Full access to all endpoints |
| **MANAGER** | Read all; write departments, job titles, opportunities, projects, salaries, validations |
| **EMPLOYEE** | Read skills, assessments, dashboard, own profile |

### 5.3 Demo Credentials
| Username | Password | Role |
|----------|----------|------|
| admin | admin | ADMIN |
| manager | manager | MANAGER |
| employee | employee | EMPLOYEE |

---

## 6. Data Import Pipeline (300k Employees)

### 6.1 Source
MySQL Employees Sample Database (datacharmer/test_db, CC BY-SA 3.0)
- 300,024 employees
- 2,844,047 salary records
- 443,308 title records
- 331,603 dept_emp records

### 6.2 ETL Scripts
| Script | Purpose |
|--------|---------|
| 01_load_test_db.sql | Verify source database loaded |
| 02_etl_employees.sql | Import employees, departments, job titles, managers |
| 03_demo_skills.sql | Generate demo skill ratings for 2,500 employees |
| 04_optional_salaries.sql | Import salary history (~2.8M rows, optional) |

### 6.3 Import Results
| Metric | Value |
|--------|-------|
| Employees imported | 300,024 |
| With department mapping | 240,124 |
| With job title mapping | 240,124 |
| With manager mapping | 240,115 |
| Demo skill ratings | 2,500 |

### 6.4 Cross-Collation Fix
Source tables were `latin1_swedish_ci`, target is `utf8mb4_unicode_ci`. Fixed using `CONVERT(column USING utf8mb4)` in JOIN conditions.

---

## 7. DevOps

### 7.1 Docker
- **Dockerfile**: Multi-stage build (Eclipse Temurin 21 JDK → JRE)
- **docker-compose.yml**: App + MySQL 8 service with healthcheck

### 7.2 Configuration
| Property | Description | Default |
|----------|-------------|---------|
| STAFF_DB_URL | JDBC connection URL | jdbc:mysql://localhost:3306/staff_db |
| STAFF_DB_USERNAME | Database username | root |
| STAFF_DB_PASSWORD | Database password | (empty) |
| PORT | Server port | 8080 |

### 7.3 Flyway Migrations
- V1__core_hr.sql - Core HR tables
- V2__skills_taxonomy.sql - Skill taxonomy tables
- V3__assessments.sql - Assessment tables
- V4__matrix_opportunities.sql - Matrix, opportunities, forecasting
- V5__development.sql - Development, certifications, training
- V6__forecasting.sql - Forecasting tables
- V7__views.sql - Database views
- V1000__seed_taxonomy_and_demo.sql - Seed data

`ddl-auto=validate` ensures entity/schema consistency at startup.

---

## 8. Testing

### 8.1 Unit/Integration Tests
- `StaffBackendApplicationTests` - Context load test (H2)
- `SecurityIntegrationTest` - Security bean registration tests
- All tests pass: 4 tests, 0 failures

### 8.2 Smoke Tests (against real 300k data)
| Test | Result |
|------|--------|
| Dashboard summary | ✅ 300,029 employees, 14 depts, 40 skills |
| Employee listing | ✅ Paginated, 300k+ records |
| Skills listing | ✅ 40 skills with categories |
| Opportunities | ✅ 3 open opportunities |
| Opportunity matching | ✅ Match scores 100.00, 66.67 |
| Skill matrix | ✅ Department-filtered matrix |
| Employee CRUD | ✅ Create, read, update, delete |
| Security | ✅ 401 unauthenticated, 403 forbidden |

---

## 9. Current Limitations

1. **Authentication**: In-memory users only (replace with LDAP/DB/OAuth2 for production)
2. **Integration tests**: Limited to security/context tests
3. **MySQL 8 validation**: Tested on MariaDB 11.4.5; MySQL Connector/J included but not directly tested against MySQL 8
4. **Deployment**: Docker Compose only; no Kubernetes/Helm/CI-CD pipelines

---

## 10. File Structure

```
staff-backend/
├── pom.xml                          # Maven dependencies & build config
├── Dockerfile                       # Multi-stage Docker build
├── docker-compose.yml               # App + MySQL orchestration
├── README.md                        # Setup & usage instructions
├── src/
│   ├── main/
│   │   ├── java/com/marveltech/staff_backend/
│   │   │   ├── config/              # SecurityConfig, WebConfig
│   │   │   ├── domain/              # 30 JPA entities
│   │   │   ├── dto/                 # Request/response records
│   │   │   ├── exception/           # Global error handling
│   │   │   ├── repository/          # 29 Spring Data repositories
│   │   │   ├── service/             # Business logic services
│   │   │   └── web/                 # 16 REST controllers
│   │   └── resources/
│   │       ├── application.properties
│   │       └── db/migration/        # Flyway V1-V7 + V1000
│   └── test/
│       └── java/com/marveltech/staff_backend/
│           ├── StaffBackendApplicationTests.java
│           └── SecurityIntegrationTest.java
└── db/import/
    ├── 01_load_test_db.sql
    ├── 02_etl_employees.sql
    ├── 03_demo_skills.sql
    ├── 04_optional_salaries.sql
    ├── README.md
    └── NOTICE.md
```

---

## 11. Quick Start Commands

### Using Maven (Local)
```powershell
$env:JAVA_HOME='C:\path\to\jdk21'
$env:STAFF_DB_URL="jdbc:mariadb://127.0.0.1:3307/staff_db"
$env:STAFF_DB_USERNAME="root"
$env:STAFF_DB_PASSWORD=""
.\mvnw.cmd spring-boot:run
```

### Using Docker
```bash
docker compose up --build
```

### Running Tests
```powershell
.\mvnw.cmd test
```

### API Base URL
`http://localhost:8080` (or `PORT` env var override)

---

*Report generated: STAFF Backend v0.0.1-SNAPSHOT*
