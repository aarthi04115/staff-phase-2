# 09 DEMO CHECKLIST & RAPID STARTUP GUIDE

## 1. Quick URLs & Credentials

| Resource | URL | Credentials |
|---|---|---|
| **Frontend React App (Recommended for Demo)** | `http://localhost:5173/` | Default admin in `localStorage` (`admin` / `admin`) |
| **Backend REST API Root** | `http://localhost:8082/api/` | HTTP Basic Auth |
| **Backend SSR Dashboard (Thymeleaf/Static)** | `http://localhost:8082/api/dashboard/view` | `admin` / `admin` |
| **Health Check Endpoint** | `http://localhost:8082/api/hello` | Public (No Auth required) |

### Demo Accounts for Role-Based Access:
- **Admin**: `admin` / `admin` (Full read/write across all modules)
- **Manager**: `manager` / `manager` (Can validate skills, view team, create projects/opportunities)
- **Employee**: `employee` / `employee` (Self-service skills, own assessments, employee home)

---

## 2. Startup Verification & Recovery Commands

Both servers are currently **RUNNING AND HEALTHY**:
- **MySQL 8.0**: Listening on `localhost:3306` (Database: `staff_demo_db`)
- **Backend (Spring Boot 4.1.2)**: Running on PID `14052`, port `8082`
- **Frontend (Vite + React)**: Running on port `5173` (Proxies `/api` to `http://localhost:8082`)

### Emergency Restart Script (If accidentally closed):
If your laptop restarts or processes close, open PowerShell and run:

```powershell
# 1. Start Backend:
cd "c:\Users\Aarthi G D\Downloads\STAFF-Backend mod3"
$env:STAFF_DB_URL="jdbc:mysql://127.0.0.1:3306/staff_demo_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8"
$env:STAFF_DB_USERNAME="staff_local"
$env:STAFF_DB_PASSWORD="21645a96-350b-4f53-bc78-9ea10d1a193e"
$env:PORT="8082"
java -jar "target\staff-backend-0.0.1-SNAPSHOT.jar"

# 2. In another terminal, start Frontend:
cd "c:\Users\Aarthi G D\Downloads\STAFF-Backend mod3\frontend"
npm run dev -- --port 5173
```

---

## 3. Demo Route Sequence (15-20 Minutes Live Walkthrough)

Open your browser to: **`http://localhost:5173/`**

1. **Overview Dashboard (`/overview`)** [2 mins]
   - Shows key metrics: 5 Employees, 5 Departments, 40 Skills, 3 Open Opportunities.
   - Highlights quick actions: Validate Skills, Add Assessment, Review Opportunities.
2. **People / Employees (`/people`)** [2.5 mins]
   - Show Aarav Sharma, Priya Nair, Rohan Mehta, Ananya Iyer, Vikram Rao.
   - Click an employee to open details modal (Job Title, Department, Status, Skills).
3. **Skills & Taxonomy (`/skills`)** [3 mins]
   - Show 40 skills classified across 5 categories (Backend, Frontend, Cloud/DevOps, Data/AI, Core Engineering).
   - Show pending skill approvals and validate one directly!
4. **Learning & Assessments (`/learning`)** [2 mins]
   - Show standardized skill assessments and pending employee submissions.
5. **Opportunities & Matching (`/opportunities`)** [3 mins]
   - Demonstrate Opportunity Match calculation! (Live matching algorithm against required skills).
6. **Projects & Allocations (`/projects`)** [2.5 mins]
   - Show active projects and resource allocations with assigned percentage.
7. **Workforce Planning (`/planning`)** [2 mins]
   - Show Capacity vs Demand snapshot, department utilization, and headcount forecasting.
8. **Insights & Analytics (`/insights`)** [1.5 mins]
   - Show Skill Gap Analysis breakdown across departments.
9. **Personal Employee Home (`/employee-home`)** [1.5 mins]
   - Show the employee self-service view (My Skills, My Gap, My Next Opportunities).

---

## 4. Contingency / Backup Plan
- If Vite frontend encounters an unexpected browser error: Switch immediately to `http://localhost:8082/api/dashboard/view` (the built-in Spring Boot Thymeleaf dashboard), which connects directly to the same database!
- If an API returns slow: Keep PowerShell open and show live Swagger/cURL command:
  `Invoke-RestMethod -Uri "http://localhost:8082/api/dashboard/summary" -Headers @{Authorization = "Basic YWRtaW46YWRtaW4="}`
