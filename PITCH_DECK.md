# STAFF Backend - Pitch Deck

## Slide 1: Title

# STAFF Backend
## Skills, Talent, Allocation, Forecasting & Human Capital Platform

**MarvelTech** | Java 21 | Spring Boot 4.1.2 | MySQL 8  
**Version:** 0.0.1-SNAPSHOT | **Status:** Production-ready core

---

## Slide 2: The Problem

### Enterprises are flying blind on skills

- **300,000+ employees** but no centralized skills inventory
- **Internal mobility is broken** — managers don't know who has what skills
- **Skill gaps go undetected** until it's too late to hire or train
- **Forecasting is guesswork** — no data-driven demand planning
- **Existing solutions fail**: Enterprise HCM is too expensive; open-source options are GPL-licensed and missing skills/opportunity/forecasting modules

**Result:** Missed projects, over-hiring, under-training, and attrition.

---

## Slide 3: The Solution

### STAFF — A skills intelligence platform

One backend that answers:

- Who works here and what are they good at?
- Who is the best match for this internal opportunity?
- Where are our skill gaps by department?
- How many developers will we need next quarter?
- Who needs training, certification, or a development plan?

**Built for scale:** Verified against 300,000 employee dataset with 2.8M salary records.

---

## Slide 4: Core Features

| Module | What It Does |
|--------|-------------|
| **Employee Management** | CRUD employees, departments, job titles, org hierarchy, managers |
| **Skill Taxonomy** | 40+ skills × 5 categories × 5 proficiency levels |
| **Skills Validation** | Manager/self validation workflow (PENDING → VALIDATED) |
| **Assessments** | Question banks, scoring, employee attempts |
| **Opportunity Matching** | Skill-based employee matching with gap analysis |
| **Forecasting & Capacity** | Demand forecasts, capacity snapshots, utilization |
| **Projects & Salaries** | Project assignments, salary history |
| **Development** | Development plans, certifications, training, feedback, peer reviews |
| **Dashboards** | Summary, skill matrix, gaps, capacity, matches |
| **Security** | Role-based access (ADMIN / MANAGER / EMPLOYEE) |

---

## Slide 5: Technical Architecture

```
Client → REST Controllers → Service Layer → JPA Repositories → MySQL 8
         (JSON/HTTP)       (Business Logic)  (Database Queries)   (47 tables)
```

**Stack:**
- Java 21, Spring Boot 4.1.2
- Spring Web MVC, Spring Data JPA, Bean Validation
- Spring Security (HTTP Basic, role-based)
- Flyway (schema versioning), Lombok, H2 (tests)
- Maven build, Docker-ready

**Database:** 47 tables + 5 views, `ddl-auto=validate` for schema safety

---

## Slide 6: Verified at Scale

**Tested against 300k employee dataset:**

| Metric | Value |
|--------|-------|
| Employees imported | 300,024 |
| With department/job title | 240,124 |
| With manager mapping | 240,115 |
| Salary records | 2,844,047 |
| Demo skill ratings | 2,500 |
| API endpoints | 40+ |
| Database tables | 47 |

**Smoke tests passed:** Dashboard, employee CRUD, skills, opportunities, matching, matrix, security (401/403).

---

## Slide 7: API Overview (Sample)

```
GET    /api/dashboard/summary        → {employees: 300029, departments: 14, skills: 40, ...}
GET    /api/employees?size=5         → Paginated employee list
GET    /api/skills                   → 40 skills with categories
GET    /api/opportunities            → 3 open internal roles
POST   /api/opportunities/1/match    → Employees ranked by fit score (0-100)
GET    /api/dashboard/skill-matrix   → Department × skill proficiency matrix
GET    /api/dashboard/skill-gaps     → Identified skill gaps
GET    /api/dashboard/capacity       → Team utilization %
```

**Security:** HTTP Basic Auth — `admin:admin`, `manager:manager`, `employee:employee`

---

## Slide 8: Deployment

**Docker Compose (one command):**
```bash
docker compose up --build
```
- App container (Java 21 JRE)
- MySQL 8 container with healthcheck
- Named volume for data persistence

**Environment variables:** `STAFF_DB_URL`, `STAFF_DB_USERNAME`, `STAFF_DB_PASSWORD`, `PORT`

---

## Slide 9: Roadmap

| Phase | Status | Deliverable |
|-------|--------|-------------|
| Core backend | ✅ Complete | Employees, skills, assessments, opportunities, forecasts |
| Security | ✅ Complete | RBAC with ADMIN/MANAGER/EMPLOYEE |
| 300k data import | ✅ Complete | ETL pipeline verified |
| Docker | ✅ Complete | Multi-stage build + compose |
| Integration tests | ⏳ Partial | Context + security tests |
| Production auth | ⬜ Next | LDAP/DB/OAuth2 user store |
| CI/CD + K8s | ⬜ Future | Helm charts, pipelines |
| Mobile frontend | ⬜ Future | React Native / Flutter |

---

## Slide 10: Business Value

| Use Case | Before STAFF | After STAFF |
|----------|-------------|-------------|
| Find someone with AWS + Docker skills | Ask around, hope | Query dashboard in seconds |
| Fill internal opening | Post and pray | Match ranked by skill fit |
| Plan Q3 hiring | Spreadsheet guesswork | Data-driven demand forecast |
| Identify skill gaps | Manual review | Automated gap analysis |
| Track certifications | Scattered docs | Centralized registry |

**ROI:** Faster staffing, reduced external hiring costs, better retention through internal mobility, data-driven workforce planning.

---

## Slide 11: Get Started

```powershell
# 1. Set Java 21
$env:JAVA_HOME='C:\path\to\jdk21'
$env:Path="$env:JAVA_HOME\bin;$env:Path"

# 2. Configure database
$env:STAFF_DB_URL="jdbc:mariadb://127.0.0.1:3307/staff_db"
$env:STAFF_DB_USERNAME="root"
$env:STAFF_DB_PASSWORD=""
$env:PORT="8081"

# 3. Run
.\mvnw.cmd spring-boot:run

# 4. Test
curl -u admin:admin http://localhost:8081/api/dashboard/summary
```

**Demo credentials:** admin/admin | manager/manager | employee/employee

---

## Slide 12: Contact

**MarvelTech Engineering**  
STAFF Backend Platform  
Repository: staff-backend  
Documentation: README.md, PROJECT_REPORT.md, docs/STAFF_Database_Plan.pdf

---

*End of Pitch Deck*
