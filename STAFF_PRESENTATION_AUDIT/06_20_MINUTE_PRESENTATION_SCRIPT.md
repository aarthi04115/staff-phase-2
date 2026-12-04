# 06 20-MINUTE LIVE DASHBOARD PRESENTATION SCRIPT

**Format:** Chronological Live Dashboard Walkthrough  
**Audience:** Senior Technical Evaluators, Engineering Managers & Project Leads  
**Tone:** Confident, professional, clear, and technically grounded.

---

## TIMING BREAKDOWN AT A GLANCE
- **00:00 - 02:00 (2 mins):** Introduction & Architecture Context
- **02:00 - 04:30 (2.5 mins):** Overview Dashboard (`/overview`)
- **04:30 - 07:00 (2.5 mins):** People & Employee Master Records (`/people`)
- **07:00 - 10:00 (3 mins):** Skill Taxonomy & Live Validation Workflow (`/skills`)
- **10:00 - 12:00 (2 mins):** Standardized Assessments (`/learning`)
- **12:00 - 14:30 (2.5 mins):** Opportunity Matching Engine (`/opportunities`)
- **14:30 - 16:30 (2 mins):** Projects & Resource Allocations (`/projects`)
- **16:30 - 18:30 (2 mins):** Workforce Capacity & Demand Planning (`/planning` & `/insights`)
- **18:30 - 20:00 (1.5 mins):** Architecture Summary, Pending Roadmap & Conclusion

---

## 1. Introduction & Architecture Context (00:00 - 02:00)

**What to have on screen:** Your browser open to `http://localhost:5173/` showing the STAFF platform.

**What to say:**
> "Good morning everyone. Today I am excited to present **STAFF – Skills, Talent, and Allocation Framework for Forecasting**, which is Module 03 of our Delivery Operations Suite.
>
> In many software consulting organizations, resource managers struggle with three fundamental problems:
> 1. Inaccurate visibility into actual employee skills.
> 2. Slow manual matching of engineers to billable project opportunities.
> 3. Difficulty in forecasting workforce capacity vs client demand.
>
> To solve this, I built an enterprise full-stack application using **Spring Boot 4.1 on Java 21**, with **MySQL 8** running database-level analytical views and Flyway migrations, and a responsive **React 19 single-page application** powered by Vite.
>
> Today, instead of theoretical slides, I will conduct a live walkthrough of the operational platform, demonstrating how data flows end-to-end from our database to the dashboard."

---

## 2. Overview Dashboard (`/overview`) (02:00 - 04:30)

**What to click/demonstrate:** Click **Overview** in the sidebar. Scroll gently to show the top metric cards, pending approval pills, and department distribution.

**What to say:**
> "Here on the **Overview Page**, managers get an immediate executive snapshot of talent operations.
>
> Notice the top KPI cards:
> - **5 Active Employees** currently tracked.
> - **40 Standardized Skills** cataloged across 5 categories.
> - **3 Open Billable Opportunities** waiting for resource placement.
> - **16 Pending Skill Validations** requiring managerial approval.
>
> This data is not static or mocked. When this page mounts, the React application issues an authenticated GET request to `/api/dashboard/summary`. The Spring Boot `DashboardController` calls `DashboardService`, querying our underlying database to compute real-time counts.
>
> From this single screen, an engineering director can see high-priority validation backlogs and act immediately."

*Transition:* "Let's examine how our employee master data is structured by navigating to the People view."

---

## 3. People & Employee Master Records (`/people`) (04:30 - 07:00)

**What to click/demonstrate:** Click **People** in the sidebar. Type 'Aarav' into the search bar. Click on Aarav Sharma's card to view the employee detail modal showing Job Title, Department, and Skills.

**What to say:**
> "On the **People Page**, we manage MarvelTech's core human capital master records.
>
> We have 5 seed profiles representing different departments: Backend, Frontend, Cloud & DevOps, Data & AI, and QA.
> - The table supports live search, filtering by department, and employment status (Active vs. Inactive).
> - Behind this view is `/api/employees`, which supports pagination and dynamic specification filtering.
> - Clicking an employee brings up their full talent dossier: their department assignment, corporate email, active job title, and their verified proficiency profile.
>
> In addition, our backend includes full CRUD endpoints for employee education at `/api/employees/{id}/education`, allowing employees to self-manage degree, institution, and graduation year records."

*Transition:* "Employee profiles are only as valuable as the skills verified on them. Let's look at our Skill Taxonomy and Validation system."

---

## 4. Skill Taxonomy & Live Validation Workflow (`/skills`) (07:00 - 10:00)

**What to click/demonstrate:** Click **Skills** in the sidebar. 
1. Point out the Skill Categories (Backend, Frontend, Cloud & DevOps, Data & AI, Core Engineering).
2. Show the skill levels from Level 1 (Novice) to Level 5 (Expert).
3. Switch to the **Pending Validations** tab.
4. Click **Validate** on one of the pending employee skills! Observe it update instantly.

**What to say:**
> "The **Skills Module** fulfills one of the most critical requirements: establishing an objective Skill Taxonomy and preventing inflated self-assessments.
>
> We organize 40 granular enterprise skills into 5 distinct categories, rated from Level 1 (Novice) up to Level 5 (Expert).
>
> A common flaw in HR systems is unverified self-rating. In STAFF, when an employee rates themselves in a skill like Spring Boot or Kubernetes, it enters a `PENDING_VALIDATION` state.
>
> As a manager or lead, I can review the employee's claimed proficiency, compare it with peer feedback or project deliverables, and click **Validate** or **Reject**.
>
> Notice when I click 'Validate', a PATCH request is sent to `/api/employee-skills/{id}/validate`. The record updates in the `employee_skills` table, the validated status becomes `true`, and it immediately reflects in our organization's skill matrix."

*Transition:* "Beyond manual peer validation, how do we objectively measure competencies? That brings us to Learning & Assessments."

---

## 5. Standardized Assessments (`/learning`) (10:00 - 12:00)

**What to click/demonstrate:** Click **Learning** in the sidebar. Show the assessment catalog (e.g., Core Java & Spring Boot Proficiency Assessment) and employee assessment submissions.

**What to say:**
> "Under the **Learning & Assessments** view, we provide standardized technical quizzes and practical evaluations.
>
> - Backed by the `assessments`, `assessment_questions`, and `employee_assessments` database entities, managers can assign specific benchmark tests to team members.
> - When an employee completes a test, their submission score is stored. If their score meets the qualification threshold (e.g., 80%), the system automatically certifies their skill level.
> - This delivers verified proof of competency, eliminating guesswork when proposing engineers for client engagements."

*Transition:* "Now that we have verified skills, how do we match these engineers to incoming client projects? Let's inspect the Opportunity Matching Engine."

---

## 6. Opportunity Matching Engine (`/opportunities`) (12:00 - 14:30)

**What to click/demonstrate:** Click **Opportunities** in the sidebar. 
1. Point to the open opportunities: 'Cloud Migration Lead', 'Full Stack Developer', 'Data Platform Architect'.
2. Select an opportunity and click **Run Match** or view the matched candidate list.
3. Highlight the Match Percentage score.

**What to say:**
> "This is the **Opportunity Mapping Engine**, one of the core algorithms of STAFF.
>
> When a client engagement arrives, the delivery manager defines required skills and minimum proficiency levels in the `opportunity_skill_requirements` table.
>
> When we trigger `/api/opportunities/{id}/match`, our Spring Boot service runs our matching algorithm:
> 1. It compares candidate employee skills against the required skill set.
> 2. It calculates a weighted match percentage based on verified proficiency.
> 3. It checks current availability to avoid allocating overbooked engineers.
> 4. It persists the results into the `opportunity_matches` table.
>
> As you can see, Aarav Sharma has an 85% match for the Cloud Migration opportunity because his validated AWS and Spring Boot proficiencies meet or exceed the target benchmark."

*Transition:* "Once an engineer is matched, they are allocated to a delivery project. Let's look at Projects and Allocations."

---

## 7. Projects & Resource Allocations (`/projects`) (14:30 - 16:30)

**What to click/demonstrate:** Click **Projects** in the sidebar. Show active projects ('Fintech Cloud Modernization', 'E-Commerce Platform Re-architecture', 'Supply Chain Analytics') and allocation badges (e.g., 100%, 50%).

**What to say:**
> "On the **Projects Page**, we track live delivery engagements and current resource commitments.
>
> - Backed by the `projects` and `allocations` tables, each record tracks client, project dates, and active team members.
> - Allocations are expressed as a percentage of capacity (e.g., 100% full-time allocation or 50% shared).
> - This prevents resource burn-out and prevents multiple leads from claiming the same engineer on full-time projects simultaneously."

*Transition:* "Finally, looking at the macro level: how do executives plan future hiring and upskilling? Let's check Workforce Planning and Insights."

---

## 8. Workforce Planning & Capacity Forecasting (`/planning` & `/insights`) (16:30 - 18:30)

**What to click/demonstrate:** Click **Planning**, then switch to **Insights**. Point out the Capacity vs. Demand snapshot, Department Utilization chart, and Skill Gap matrix.

**What to say:**
> "Under **Planning and Insights**, we bridge current talent with future business demand.
>
> - The system utilizes our database view `v_department_capacity` to aggregate total headcount, allocated hours, and available bench capacity by department.
> - In addition, the **Skill Gap Analysis** (`v_skill_gap`) compares required project competencies against available organizational talent. If our pipeline requires 10 Senior Kubernetes Architects but we only have 2, the gap analysis flags this deficit immediately.
> - Delivery operations can then proactively initiate internal upskilling programs or trigger external talent acquisition weeks before project kickoff."

*Transition:* "To wrap up, let's review the technical foundation, requirement fulfillment, and roadmap."

---

## 9. Architecture Summary, Pending Roadmap & Conclusion (18:30 - 20:00)

**What to have on screen:** Return to the **Overview** page or show the database table count in terminal.

**What to say:**
> "To summarize what I have accomplished:
> 1. **Complete Relational Model:** 43 normalized tables and 4 analytical views in MySQL 8, managed via automated Flyway migrations.
> 2. **Robust Backend:** Spring Boot 4.1 with clean Controller-Service-Repository separation, DTO validation, and method-level security.
> 3. **Interactive Frontend:** A modern React 19 application providing seamless role-specific workflows for Admins, Managers, and Employees.
> 4. **Core Business Value:** Proven taxonomy, validated skill ratings, opportunity matching engine, and capacity forecasting.
>
> For our upcoming roadmap, I plan to integrate enterprise OAuth2/SSO, implement AI-assisted resume parsing for automatic skill ingestion, and enable automated email triggers for manager validation workflows.
>
> Thank you, and I am now ready to take your questions."
