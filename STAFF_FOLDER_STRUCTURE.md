# STAFF FOLDER & PACKAGE STRUCTURE INVENTORY

## 1. High-Level Project Directory Layout

```text
STAFF-Backend mod3/
├── .mvn/wrapper/                            # Maven wrapper binaries and configuration
├── db/                                      # Database scripts and utility seeds
│   └── import/                              # Optional 300k employee benchmark import scripts
├── docs/                                    # Architectural specifications and diagrams
├── frontend/                                # React 19 Single Page Application (Vite 6)
│   ├── dist/                                # Production build bundle
│   ├── node_modules/                        # Frontend NPM dependencies
│   ├── public/                              # Static HTML/public assets
│   ├── src/                                 # React source code (Components, Views, Services)
│   ├── index.html                           # Single-page HTML entry template
│   ├── package.json                         # Node dependencies (React 19, Vite, Oxlint)
│   ├── vite.config.js                       # Vite dev server configuration & /api proxy to 8082
│   └── README.md                            # Frontend development instructions
├── local_mysql_data/                        # Local MySQL 8 InnoDB data files and logs
├── src/                                     # Spring Boot Java 21 Backend
│   ├── main/
│   │   ├── java/com/marveltech/staff_backend/
│   │   │   ├── config/                      # Spring Security & Web MVC configurations
│   │   │   ├── domain/                      # 31 JPA Entities mapping to MySQL schema
│   │   │   ├── dto/                         # 9 Data Transfer Object classes / Records
│   │   │   ├── exception/                   # Global exception handling & API errors
│   │   │   ├── report/                      # Binary PDF generation engine
│   │   │   ├── repository/                  # 30 Spring Data JPA Repository interfaces
│   │   │   ├── service/                     # 13 Transactional Business Service implementations
│   │   │   └── web/                         # 16 REST Controllers exposing endpoints
│   │   └── resources/
│   │       ├── application.properties       # Datasource, Hibernate, Flyway properties
│   │       ├── db/migration/                # 9 Versioned Flyway SQL scripts (V1 - V1001)
│   │       └── static/ & templates/         # Thymeleaf server-rendered fallback UI
│   └── test/
│       ├── java/com/marveltech/staff_backend/
│       │   ├── SecurityIntegrationTest.java # Integration tests for Spring Security RBAC
│       │   └── StaffBackendApplicationTests.java # Context loading test
│       └── resources/
│           └── application-test.properties  # H2 test database configuration
├── STAFF_PRESENTATION_AUDIT/                # Generated audit and defense preparation package
├── pom.xml                                  # Maven dependencies (Spring Boot 4.1.2, Java 21)
├── setup-and-run.bat                        # Automated Windows bootstrap & startup script
└── README.md                                # Platform setup and operational guide
```

---

## 2. Backend Java Package Breakdown (`com.marveltech.staff_backend`)

### A. Configuration Package (`config/`)
- `SecurityConfig.java`: Configures HTTP Basic Auth, stateless session management, method security (`@EnableMethodSecurity`), and in-memory demo users (`admin`, `manager`, `employee`).
- `WebConfig.java`: Configures CORS cross-origin mappings and resource handlers.

### B. Domain Entities (`domain/`) - 31 Entities
- Core HR: `Employee.java`, `Department.java`, `JobTitle.java`, `Company.java`, `EmployeeEducation.java`, `Salary.java`.
- Taxonomy: `Skill.java`, `SkillCategory.java`, `SkillLevel.java`, `JobRequirement.java`.
- Skills & Assessments: `EmployeeSkill.java`, `Assessment.java`, `AssessmentQuestion.java`, `QuestionOption.java`, `EmployeeAssessment.java`, `AssessmentResponse.java`, `SkillAssessment.java`.
- Matching & Opportunities: `Opportunity.java`, `OpportunitySkillRequirement.java`, `OpportunityMatch.java`, `SkillGapAnalysis.java`.
- Delivery & Allocation: `Project.java`, `ProjectSkill.java`, `EmployeeProject.java`, `Allocation.java`.
- Forecasting & Capacity: `DemandForecast.java`, `ForecastLine.java`, `CapacitySnapshot.java`.
- Auth & Users: `User.java`, `Role.java`, `UserRole.java`.

### C. DTO Package (`dto/`) - 9 DTO Bundles
- `EmployeeDtos.java`, `EmployeeEducationDtos.java`, `OrgDtos.java`, `TaxonomyDtos.java`, `SkillDtos.java`, `AssessmentDtos.java`, `OpportunityDtos.java`, `ProjectDtos.java`, `ForecastDtos.java`.

### D. Repository Layer (`repository/`) - 30 JPA Interfaces
- Extends `JpaRepository<T, ID>` and `JpaSpecificationExecutor<T>` for dynamic query generation and filtering.

### E. Service Layer (`service/`) - 13 Business Services
- `EmployeeService.java`, `EmployeeEducationService.java`, `DepartmentService.java`, `JobTitleService.java`, `TaxonomyService.java`, `EmployeeSkillService.java`, `AssessmentService.java`, `OpportunityService.java` (matching engine & skill gaps), `ProjectService.java`, `ForecastService.java` (capacity snapshots & allocations), `SalaryService.java`, `DashboardService.java` (KPI aggregation), `CurrentEmployeeService.java`.

### F. Controller Layer (`web/`) - 16 REST Controllers
- `EmployeeController.java`, `EmployeeEducationController.java`, `DepartmentController.java`, `JobTitleController.java`, `SkillCategoryController.java`, `SkillController.java`, `SkillLevelController.java`, `JobRequirementController.java`, `EmployeeSkillController.java`, `AssessmentController.java`, `OpportunityController.java`, `ProjectController.java`, `ForecastController.java`, `SalaryController.java`, `DashboardController.java`, `CurrentUserController.java`, `HelloController.java`.

---

## 3. Frontend Architecture Breakdown (`frontend/src/`)

### A. Root & Routing
- `main.jsx`: Mounts the React application into `#root`.
- `App.jsx`: Main application container, tab routing state (`#overview`, `#people`, `#skills`, etc.), and global toast integration.
- `index.css`: Global design system variables and typography.

### B. Core Components (`components/`)
- `Sidebar.jsx`: Main navigation bar with Workspace and Management navigation categories.
- `TopNavigation.jsx`: Header with active breadcrumb, connection status, live role switcher (`admin`/`manager`/`employee`), and authenticated PDF download.
- `ChatWidget.jsx`: Floating assistant connected to live REST endpoints with natural language navigation.
- `Modal.jsx`: Accessible modal dialog wrapper for forms and detail dossiers.

### C. Views (`views/`) - 10 Operational Views
1. `OverviewView.jsx`: Executive KPI dashboard.
2. `PeopleView.jsx`: Employee master directory with initials avatar, status pill, and edit modals.
3. `SkillsView.jsx`: Two-column skill coverage progress bars and pending manager validation queue.
4. `LearningView.jsx`: Assessment catalog and employee quiz assignments.
5. `OpportunitiesView.jsx`: Open billable client roles and live candidate matching engine.
6. `ProjectsView.jsx`: Active delivery engagements and resource allocation percentages.
7. `PlanningView.jsx`: Capacity vs. demand snapshots and headcount utilization.
8. `InsightsView.jsx`: 2D interactive skill gap heatmap, skill matrix table, and role skill gaps.
9. `OrganizationView.jsx`: Department and job title hierarchy.
10. `EmployeeHomeView.jsx`: Employee self-service personal talent portal.

### D. Services & Context (`services/` & `context/`)
- `services/api.js`: Centralized fetch wrapper with Basic Auth attachment, exponential backoff retries, and UI formatting utilities.
- `context/ToastContext.jsx`: Global notification context.
