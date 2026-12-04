# 04 DASHBOARD PAGE-BY-PAGE AUDIT

This audit systematically evaluates each of the 9 views available in the STAFF React frontend navigation.

---

### View 1: Overview Dashboard (`/overview`)
- **Purpose:** Executive command center providing high-level talent intelligence, pending managerial approval queues, and capacity alerts.
- **Main UI Components:**
  - Metric Summary Cards (Employees, Departments, Skills, Open Opportunities).
  - Quick Action Banners (Pending Skill Validations, Pending Assessment Approvals).
  - Department Headcount Distribution chart.
  - Recent activity feed.
- **Data Source:** Live database via `GET /api/dashboard/summary`.
- **Backend Endpoints:** `/api/dashboard/summary`, `/api/employee-skills/pending`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Immediate proof that the platform aggregates live numbers across multiple database tables.

---

### View 2: People / Employees (`/people`)
- **Purpose:** Employee master directory for browsing, searching, and managing talent profiles.
- **Main UI Components:**
  - Search input (live text filtering on employee names).
  - Department filter dropdown.
  - Employment status filter (Active, Inactive, All).
  - Employee list cards with department, title, email, and status badges.
  - Modal detail view displaying full profile, contact info, and associated skill ratings.
- **Data Source:** Live database via `GET /api/employees` (supports search, departmentId, status parameters).
- **Backend Endpoints:** `/api/employees`, `/api/departments`, `/api/employees/{id}`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Show search filtering (e.g., search 'Priya' or 'Aarav') and click to open the talent profile dossier modal.

---

### View 3: Skills & Taxonomy (`/skills`)
- **Purpose:** Centralized skill catalog management, proficiency definition, and manager validation workflow.
- **Main UI Components:**
  - Category selector tabs (Backend, Frontend, Cloud & DevOps, Data & AI, Core Engineering).
  - 40 Skill cards with description and standard level benchmarks (Level 1 to 5).
  - **Pending Approvals Queue:** Displays unvalidated employee skill claims.
  - Action buttons: `Validate` and `Reject`.
- **Data Source:** Live database via `GET /api/skills`, `GET /api/skill-categories`, `GET /api/employee-skills/pending`.
- **Backend Endpoints:** `/api/skills`, `/api/skill-categories`, `/api/employee-skills/pending`, `/api/employee-skills/{id}/validate`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Click **Validate** on a pending skill item during the live demo; observe immediate removal from the queue and database confirmation!

---

### View 4: Learning & Assessments (`/learning`)
- **Purpose:** Standardized technical evaluations, employee competency benchmarks, and quiz scoring.
- **Main UI Components:**
  - Assessment Catalog card (e.g., Core Java & Spring Boot Proficiency Assessment).
  - Assessment Assignment trigger modal.
  - Submissions table showing employee score, pass/fail status, and date.
- **Data Source:** Live database via `GET /api/assessments`, `GET /api/employee-assessments`.
- **Backend Endpoints:** `/api/assessments`, `/api/assessments/{id}/assign`, `/api/employee-assessments/{id}/submit`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Point out that passing benchmark assessments automatically upgrades an employee's verified skill level.

---

### View 5: Opportunities & Matching (`/opportunities`)
- **Purpose:** Demand allocation engine matching qualified internal talent to open client positions.
- **Main UI Components:**
  - Open opportunity cards ('Cloud Migration Lead', 'Full Stack Developer', 'Data Platform Architect').
  - Opportunity details panel showing required competencies, minimum proficiency, and target department.
  - **Run Matching Engine Button**: Triggers real-time skill matching algorithm.
  - Candidate match list ranked by match percentage (e.g., Aarav Sharma: 85%).
- **Data Source:** Live database via `GET /api/opportunities`, `POST /api/opportunities/{id}/match`, `GET /api/opportunities/{id}/matches`.
- **Backend Endpoints:** `/api/opportunities`, `/api/opportunities/{id}/match`, `/api/opportunities/{id}/matches`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Select an opportunity and show the calculated match scores, explaining how required skills compare against verified candidate profiles.

---

### View 6: Projects & Allocations (`/projects`)
- **Purpose:** Monitoring active delivery projects, milestone timelines, and resource commitment percentages.
- **Main UI Components:**
  - Project cards ('Fintech Cloud Modernization', 'E-Commerce Platform Re-architecture', 'Supply Chain Analytics').
  - Resource allocation list showing assigned employees and percentage allocation (e.g., 100%, 50%).
  - Client and date range badges.
- **Data Source:** Live database via `GET /api/projects`, `GET /api/allocations`.
- **Backend Endpoints:** `/api/projects`, `/api/allocations`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Explain how tracking percentage allocation prevents double-booking engineers on multiple concurrent engagements.

---

### View 7: Workforce Planning (`/planning`)
- **Purpose:** Strategic talent capacity planning, utilization monitoring, and hiring demand projections.
- **Main UI Components:**
  - Capacity vs. Demand snapshot breakdown.
  - Bench capacity indicators by department.
  - Snapshot generation trigger (`Generate Snapshot`).
- **Data Source:** Live database via `GET /api/capacity-snapshots`, `GET /api/forecasts`, `POST /api/capacity-snapshots/generate`.
- **Backend Endpoints:** `/api/capacity-snapshots`, `/api/forecasts`, `/api/dashboard/capacity`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Explain the `v_department_capacity` view aggregating active headcount and available capacity.

---

### View 8: Insights & Analytics (`/insights`)
- **Purpose:** Macro-level organizational talent insights, skill gap matrix, and capability heatmaps.
- **Main UI Components:**
  - Skill Gap analysis table comparing required vs actual employee proficiency.
  - Department skill distribution cards.
  - PDF Report Download button (`/api/dashboard/report.pdf`).
- **Data Source:** Live database via `GET /api/dashboard/skill-gaps`, `GET /api/dashboard/skill-matrix`.
- **Backend Endpoints:** `/api/dashboard/skill-gaps`, `/api/dashboard/skill-matrix`, `/api/dashboard/report.pdf`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Show how skill gaps directly inform training recommendations.

---

### View 9: Employee Self-Service Home (`/employee-home`)
- **Purpose:** Personal portal for individual engineers to review their validated profile, self-rate new skills, and explore internal opportunities.
- **Main UI Components:**
  - Welcome greeting with user initials.
  - Personal skill list with validated vs unvalidated tags.
  - Assigned assessments and progress status.
  - Recommended internal opportunities.
- **Data Source:** Live database via `/api/employees/{id}`, `/api/employees/{id}/skills`, `/api/employees/{id}/education`.
- **Status:** **FULLY FUNCTIONAL & VERIFIED LIVE**.
- **Demonstration Highlight:** Demonstrates role-based tailoring where individual employees experience a focused view of their career growth.
