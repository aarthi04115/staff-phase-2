# 01 PROJECT OVERVIEW & ARCHITECTURE INVENTORY

## 1. Executive Summary & Purpose
The **STAFF (Skills, Talent and Allocation Framework for Forecasting)** platform is Module 03 of the Delivery Operations Suite for MarvelTech. It serves as an end-to-end workforce intelligence system designed to catalog employee technical proficiencies, validate self-assessments, visualize skill matrices, match internal talent to billable client opportunities, and forecast departmental capacity against future demand.

---

## 2. Technology Stack & Framework Inventory

### A. Frontend Layer
- **Framework:** React 19 Single Page Application (SPA)
- **Tooling & Build:** Vite 6 with React plugin (`@vitejs/plugin-react`)
- **Styling:** Modern CSS3, custom utility design system, Tailwind-like styling rules in `index.css` and `App.css`
- **Icons:** Lucide React (`lucide-react`)
- **State Management & Communication:** React Hooks (`useState`, `useEffect`, `useCallback`, `useMemo`), centralized Context API (`ToastContext.jsx`), Fetch API wrapper (`api.js`) with automatic Basic Auth attachment and exponential backoff retry.
- **Port:** Configured on port `5173`. Proxies `/api` requests to backend on port `8082`.

### B. Backend Layer
- **Language & Runtime:** Java 21 (Microsoft OpenJDK 21)
- **Framework:** Spring Boot 4.1.2 (Web MVC, Spring Data JPA, Spring Security, Bean Validation)
- **Build Tool:** Apache Maven 3.9+ via Maven Wrapper (`mvnw.cmd`)
- **Security:** Spring Security with method-level authorization (`@EnableMethodSecurity`), HTTP Basic Auth, password encoding, and role-based access control (`ROLE_ADMIN`, `ROLE_MANAGER`, `ROLE_EMPLOYEE`).
- **Database Access:** Spring Data JPA over Hibernate 6.x with strict schema validation (`ddl-auto=validate`).
- **Database Migrations:** Flyway Database Migrations (`flyway-core`, `flyway-mysql`).
- **Port:** Configured on port `8082` (`server.port=8082`).

### C. Database Layer
- **Engine:** MySQL Server 8.0.46 Community Edition (Port `3306`)
- **Database Name:** `staff_demo_db`
- **Character Set & Collation:** `utf8mb4` with `utf8mb4_unicode_ci`
- **Schema Management:** 9 automated Flyway SQL migration scripts (`V1` to `V1001`) executed on startup.

---

## 3. Directory Structure

```text
STAFF-Backend mod3/
│
├── .mvn/wrapper/                  # Maven wrapper executables and properties
├── db/
│   └── import/                    # Scripts for importing optional 300k employee benchmark datasets
├── docs/                          # Architectural documentation and specification guides
├── frontend/                      # React 19 Frontend application
│   ├── dist/                      # Production build assets
│   ├── public/                    # Static assets
│   ├── src/
│   │   ├── assets/                # Logos, SVGs, and hero banners
│   │   ├── components/            # Reusable UI components (Sidebar, TopNavigation, Modal, ChatWidget)
│   │   ├── context/               # Global state contexts (ToastContext)
│   │   ├── services/              # API client (api.js) with fetch wrappers and formatting helpers
│   │   ├── views/                 # 9 Dashboard views (Overview, People, Skills, Opportunities, etc.)
│   │   ├── App.jsx                # Root application layout, routing, and modal triggers
│   │   ├── main.jsx               # Application entry point
│   │   └── index.css              # Global styling rules
│   ├── package.json               # Dependencies and scripts
│   └── vite.config.js             # Vite configuration with API proxy to port 8082
│
├── local_mysql_data/              # Local MySQL InnoDB tablespace files
├── src/main/java/com/marveltech/staff_backend/
│   ├── config/                    # SecurityConfig, WebConfig (CORS, Basic Auth, Method Security)
│   ├── domain/                    # 30+ JPA Entities (Employee, Skill, Opportunity, Allocation, etc.)
│   ├── dto/                       # Typed Data Transfer Objects for validation and response packaging
│   ├── repository/                # 30 Spring Data JPA Repositories
│   ├── service/                   # 13 Business Services (Matching engine, Validation, Forecasting)
│   └── web/                       # 16 REST Controllers exposing 30+ API endpoints
│
├── src/main/resources/
│   ├── application.properties     # Application configuration, datasource URL, Flyway settings
│   ├── db/migration/              # 9 Flyway migration SQL scripts (V1 through V1001)
│   └── templates/ / static/       # Thymeleaf server-rendered dashboard templates and fallback UI
│
├── STAFF_PRESENTATION_AUDIT/      # Complete audit findings, presentation guides, and defense prep
├── pom.xml                        # Maven dependencies and build plugins
├── setup-and-run.bat              # Automated Windows setup and launcher script
└── README.md                      # Project setup documentation
```

---

## 4. Architectural Component Responsibilities

| Layer / Component | File / Location | Responsibility | Connection to Other Components | Status |
|---|---|---|---|---|
| **API Client** | `frontend/src/services/api.js` | Dispatches HTTP requests with Basic Auth, handles retries, provides UI formatting helpers. | Imported across all 9 React views. | **Active & Verified** |
| **Root Shell** | `frontend/src/App.jsx` | Orchestrates navigation state, renders Sidebar, TopNav, and current view container. | Renders views and handles global modal states. | **Active & Verified** |
| **Security Config** | `SecurityConfig.java` | Configures HTTP Basic Auth, CORS, CSRF, and user roles (`ADMIN`, `MANAGER`, `EMPLOYEE`). | Guards all `/api/**` routes. | **Active & Verified** |
| **Employee Module** | `EmployeeController.java`, `EmployeeService.java`, `EmployeeRepository.java` | Handles employee pagination, search, status updates, and profile dossiers. | Interacts with `employees`, `departments`, `job_titles`. | **Active & Verified** |
| **Taxonomy Module** | `TaxonomyService.java`, `SkillController.java`, `SkillCategoryController.java` | Manages 40 technical skills, 5 categories, and 5 proficiency levels. | Interacts with `skills`, `skill_categories`, `skill_levels`. | **Active & Verified** |
| **Skill Validation** | `EmployeeSkillController.java`, `EmployeeSkillService.java` | Handles employee skill ratings, pending approval queues, and manager validation. | Updates `employee_skills` table and `v_employee_skill_matrix` view. | **Active & Verified** |
| **Matching Engine**| `OpportunityController.java`, `OpportunityService.java` | Calculates skill match percentage between candidate skills and opportunity demands. | Reads `opportunity_skill_requirements`, writes to `opportunity_matches`. | **Active & Verified** |
| **Forecasting** | `ForecastController.java`, `ForecastService.java` | Generates capacity snapshots and departmental bench utilization metrics. | Interacts with `allocations`, `capacity_snapshots`, `v_department_capacity`. | **Active & Verified** |
| **PDF Reporting** | `DashboardReportController.java`, `DashboardReportService.java` | Generates downloadable executive summary PDF reports. | Exposes `/api/dashboard/report.pdf`. | **Active & Verified** |
