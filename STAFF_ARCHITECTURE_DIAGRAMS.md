# STAFF ARCHITECTURE DIAGRAMS & DATA FLOWS

## 1. Current Layered Architecture (Monolithic Layered Application)

```mermaid
flowchart TD
    subgraph Presentation [Client / Presentation Layer]
        SPA[React 19 Single Page App - Vite 6]
        VIEWS[10 Dashboard Views: Overview, People, Skills, Insights, etc.]
        API_JS[Centralized API Client - api.js with Basic Auth]
    end

    subgraph Transport [API Gateway / Transport]
        PROXY[Vite Reverse Proxy: Port 5173 to 8082]
        SEC_FILTER[Spring Security Filter Chain - HTTP Basic Auth / Stateless]
    end

    subgraph Backend_Layer [Spring Boot 4.1.2 Backend - Layered Monolith]
        REST[16 REST Controllers - com.marveltech.staff_backend.web]
        SVC[13 Transactional Services - com.marveltech.staff_backend.service]
        REPO[30 Spring Data JPA Repositories - com.marveltech.staff_backend.repository]
        PDF[PDF Document Generator - com.marveltech.staff_backend.report]
    end

    subgraph Persistence [Database Layer - MySQL 8.0]
        SCHEMA[(MySQL Schema: staff_demo_db / 43 Tables)]
        VIEWS_SQL[(4 SQL Analytical Views: Skill Matrix, Gaps, Capacity, Matches)]
        FLYWAY[Flyway Migrations: V1 to V1001]
    end

    SPA --> API_JS
    API_JS --> PROXY
    PROXY --> SEC_FILTER
    SEC_FILTER --> REST
    REST --> SVC
    REST --> PDF
    SVC --> REPO
    REPO --> SCHEMA
    REPO --> VIEWS_SQL
    FLYWAY -.->|Startup Migration| SCHEMA
```

---

## 2. End-to-End Data Flow Sequence (Skill Validation Example)

```mermaid
sequenceDiagram
    autonumber
    actor Manager as Resource Manager
    participant UI as React SkillsView
    participant Client as api.js Client
    participant Proxy as Vite Proxy (:5173 -> :8082)
    participant Sec as Spring Security Filter
    participant Ctrl as EmployeeSkillController
    participant Svc as EmployeeSkillService
    participant Repo as EmployeeSkillRepository
    participant DB as MySQL (employee_skills)

    Manager->>UI: Clicks "Validate" on Aarav's AWS skill
    UI->>Client: api('/api/employee-skills/31/validate', PATCH)
    Client->>Proxy: HTTP PATCH with Basic Auth (manager:manager)
    Proxy->>Sec: Forward to :8082
    Sec->>Ctrl: Verify ROLE_MANAGER authority
    Ctrl->>Svc: validate(31, validatorId=1)
    Svc->>Repo: findById(31)
    Repo->>DB: SELECT * FROM employee_skills WHERE id = 31
    DB-->>Repo: Return EmployeeSkill Entity
    Svc->>Svc: Update is_validated = true, status = 'VALIDATED'
    Svc->>Repo: save(updatedSkill)
    Repo->>DB: UPDATE employee_skills SET is_validated = 1 ...
    DB-->>Repo: Confirm Row Updated
    Svc-->>Ctrl: Return EmployeeSkillDto.Response
    Ctrl-->>Sec: HTTP 200 OK (JSON)
    Sec-->>UI: Response received
    UI->>Manager: Toast: "Skill evidence marked as validate." & Row refreshed
```

---

## 3. Opportunity Matching Engine Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Delivery Manager
    participant UI as OpportunitiesView
    participant Ctrl as OpportunityController
    participant Svc as OpportunityService
    participant ReqRepo as OpportunitySkillRequirementRepository
    participant SkillRepo as EmployeeSkillRepository
    participant MatchRepo as OpportunityMatchRepository
    participant DB as MySQL Database

    User->>UI: Clicks "Run Matching Engine" for Opportunity #1
    UI->>Ctrl: POST /api/opportunities/1/match
    Ctrl->>Svc: match(1)
    Svc->>ReqRepo: findByOpportunityId(1)
    ReqRepo->>DB: Fetch required skills and minimum levels
    DB-->>Svc: Requirements (e.g., AWS L3, Spring Boot L4)
    Svc->>SkillRepo: findEmployeesWithSkills()
    SkillRepo->>DB: Fetch candidate talent pool
    DB-->>Svc: Candidate profiles and scores
    loop For each Candidate
        Svc->>Svc: Compute weighted score ratio & count gaps
        Svc->>MatchRepo: save(OpportunityMatch: score=85.00%, gaps=0)
    end
    MatchRepo->>DB: INSERT / UPDATE opportunity_matches
    Svc-->>Ctrl: List of MatchResponse DTOs
    Ctrl-->>UI: HTTP 200 OK with ranked candidates
    UI->>User: Displays ranked talent cards with percentage bars
```
