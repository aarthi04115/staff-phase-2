# STAFF Backend - Complete Testing Guide

This guide walks you through every step needed to test the STAFF backend from scratch.

## Prerequisites

| Item | Required Version | Notes |
|------|-----------------|-------|
| Java | 21+ | Portable JDK available at `C:\Users\sanjay\AppData\Local\Temp\opencode\jdk21\jdk-21.0.13+9` |
| Maven Wrapper | Included | `.\mvnw.cmd` in project root |
| Database | MySQL 8 or MariaDB 11.4+ | MariaDB portable at `C:\Users\sanjay\AppData\Local\Temp\opencode\mariadb\` |
| cURL | Windows system32 | `C:\Windows\System32\curl.exe` |

---

## Phase 1: Quick Test (No Database Required)

### 1.1 Run the Unit Tests

The test profile uses H2 in-memory database — no external database needed.

```powershell
$env:JAVA_HOME='C:\Users\sanjay\AppData\Local\Temp\opencode\jdk21\jdk-21.0.13+9'
$env:Path="$env:JAVA_HOME\bin;$env:Path"
.\mvnw.cmd test
```

**Expected output:**
```
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

**What this tests:**
- Spring application context loads successfully
- Security configuration beans are registered
- UserDetailsService bean exists

---

## Phase 2: Full Integration Test (With Real Database)

### 2.1 Start MariaDB

MariaDB should already be running (PID 17680). Verify:

```powershell
Get-Process mariadbd -ErrorAction SilentlyContinue | Select-Object Id, ProcessName
```

If not running, start it:

```powershell
$mariadbDir = "C:\Users\sanjay\AppData\Local\Temp\opencode\mariadb\mariadb-11.4.5-winx64"
Start-Process -FilePath "$mariadbDir\bin\mariadbd.exe" -ArgumentList "--defaults-file=$mariadbDir\data\my.ini", "--port=3307" -WindowStyle Hidden
Start-Sleep -Seconds 5
```

Verify connection:

```powershell
$mysqlClient = "$mariadbDir\bin\mysql.exe"
$defaultsFile = "$mariadbDir\data\my.ini"
cmd /c """$mysqlClient"" --defaults-file=""$defaultsFile"" --port=3307 -u root -e ""SELECT 1;""
```

**Expected:** `1`

---

### 2.2 Verify Database Has Data

Check that `staff_db` exists with the 300k dataset:

```powershell
cmd /c """$mysqlClient"" --defaults-file=""$defaultsFile"" --port=3307 -u root staff_db -e ""SELECT 'employees' AS tbl, COUNT(*) AS cnt FROM employees UNION ALL SELECT 'departments', COUNT(*) FROM departments UNION ALL SELECT 'skills', COUNT(*) FROM skills;"""
```

**Expected output:**
```
tbl           cnt
employees     300029
departments   14
skills        40
```

---

### 2.3 Start the Spring Boot Application

Create a batch file for easy launching:

```powershell
@"
@echo off
set JAVA_HOME=C:\Users\sanjay\AppData\Local\Temp\opencode\jdk21\jdk-21.0.13+9
set PATH=%JAVA_HOME%\bin;%PATH%
set STAFF_DB_URL=jdbc:mariadb://127.0.0.1:3307/staff_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8
set STAFF_DB_USERNAME=root
set STAFF_DB_PASSWORD=
set PORT=8081
cd /d "C:\Users\sanjay\Downloads\staff-backend\staff-backend"
java -jar target\staff-backend-0.0.1-SNAPSHOT.jar > C:\temp\staff-app.log 2>&1
"@ | Set-Content -Path "C:\temp\run_staff.bat" -Encoding UTF8
```

Launch the app:

```powershell
Start-Process -FilePath "C:\temp\run_staff.bat" -WindowStyle Hidden
```

Wait 25-30 seconds for startup, then verify:

```powershell
Get-Content "C:\temp\staff-app.log" -Tail 5
```

**Expected:** `Started StaffBackendApplication in X seconds`

---

## Phase 3: API Endpoint Tests

All API calls require HTTP Basic Authentication. Use these credentials:

| Username | Password | Role | Access |
|----------|----------|------|--------|
| admin | admin | ADMIN | Full access |
| manager | manager | MANAGER | Read all + write validations/opps/projects/salaries |
| employee | employee | EMPLOYEE | Read skills/assessments/dashboard only |

### 3.1 Authentication Tests

**Test A: Unauthenticated request (should return 401)**
```bash
C:\Windows\System32\curl.exe -s -o /dev/null -w "%{http_code}" "http://localhost:8081/api/dashboard/summary"
```
**Expected:** `401`

**Test B: Admin access (should return 200)**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/dashboard/summary"
```
**Expected:** JSON with employee/department/skill counts

**Test C: Employee accessing restricted endpoint (should return 403)**
```bash
C:\Windows\System32\curl.exe -s -o /dev/null -w "%{http_code}" -u employee:employee "http://localhost:8081/api/departments"
```
**Expected:** `403`

---

### 3.2 Dashboard Tests

**Test D: Dashboard summary**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/dashboard/summary"
```
**Expected:** `{"employees":300029,"departments":14,"skills":40,"openOpportunities":3,"pendingSkillValidations":2515,"pendingAssessmentValidations":1,"forecasts":1}`

**Test E: Skill matrix (with department filter)**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/dashboard/skill-matrix?departmentId=1&page=0&size=5"
```
**Expected:** JSON array of skill matrix rows

**Test F: Skill gaps**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/dashboard/skill-gaps?page=0&size=5"
```
**Expected:** JSON array of skill gap analyses

**Test G: Capacity**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/dashboard/capacity"
```
**Expected:** JSON array of capacity snapshots

**Test H: Opportunity matches**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/dashboard/opportunity-matches"
```
**Expected:** JSON array of opportunity matches

---

### 3.3 Employee Tests

**Test H1: List employees (paginated)**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/employees?size=5"
```
**Expected:** JSON with content array and pagination metadata

**Test H2: Get single employee**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/employees/1"
```
**Expected:** JSON employee object

**Test H3: Search employees**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/employees?search=John&size=5"
```
**Expected:** Filtered results

---

### 3.4 Skill Tests

**Test I1: List all skills**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/skills?size=50"
```
**Expected:** 40 skills with category names

**Test I2: List skill levels**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/skill-levels"
```
**Expected:** 5 levels (Beginner → Strategic)

**Test I3: List skill categories**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/skill-categories"
```
**Expected:** 5 categories (Engineering, Data & Analytics, Cloud & DevOps, Delivery & Project Management, Human Skills)

---

### 3.5 Opportunity Matching Tests

**Test J1: List opportunities**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/opportunities"
```
**Expected:** 3 open opportunities with skill requirements

**Test J2: Match employees to opportunity #1**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin -X POST "http://localhost:8081/api/opportunities/1/match"
```
**Expected:** Array of employees with match scores (e.g., 100.00, 66.67)

**Test J3: List matches for opportunity #1**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/opportunities/1/matches"
```
**Expected:** Match records

---

### 3.6 Project Tests

**Test K1: List projects**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/projects"
```
**Expected:** 3 projects

**Test K2: List project members**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/projects/1/members"
```
**Expected:** Employee assignments

---

### 3.7 Salary Tests

**Test L1: List all salaries**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/salaries?size=5"
```
**Expected:** Salary records

**Test L2: List salaries for employee #1**
```bash
C:\Windows\System32\curl.exe -s -u admin:admin "http://localhost:8081/api/employees/1/salaries"
```
**Expected:** Salary history for employee 1

---

## Phase 4: Automated Test Suite

### 4.1 Run All Tests

```powershell
$env:JAVA_HOME='C:\Users\sanjay\AppData\Local\Temp\opencode\jdk21\jdk-21.0.13+9'
$env:Path="$env:JAVA_HOME\bin;$env:Path"
.\mvnw.cmd test
```

### 4.2 Run Specific Test Class

```powershell
.\mvnw.cmd test -Dtest=SecurityIntegrationTest
```

### 4.3 View Test Reports

```powershell
Get-ChildItem target\surefire-reports\*.txt | Select-Object -First 5 | ForEach-Object { Get-Content $_.FullName -Head 20 }
```

---

## Phase 5: Troubleshooting

### Issue: App fails to start with Flyway validation error

**Cause:** Database schema was modified manually, causing Flyway checksum mismatch.

**Fix:** Drop and recreate `staff_db`, then restart the app:

```powershell
cmd /c """$mysqlClient"" --defaults-file=""$defaultsFile"" --port=3307 -u root -e ""DROP DATABASE IF EXISTS staff_db; CREATE DATABASE staff_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"""
```

Then restart the app.

### Issue: Connection refused on port 8081

**Cause:** App not running or wrong port.

**Fix:** Check if Java process is running:
```powershell
Get-Process java -ErrorAction SilentlyContinue | Select-Object Id, ProcessName, StartTime
```

Check logs:
```powershell
Get-Content "C:\temp\staff-app.log" -Tail 30
```

### Issue: 401 Unauthorized on all endpoints

**Cause:** Missing or incorrect credentials.

**Fix:** Use `-u username:password` with curl:
```bash
curl -u admin:admin http://localhost:8081/api/dashboard/summary
```

### Issue: 403 Forbidden

**Cause:** User role doesn't have access to that endpoint.

**Fix:** Use `admin:admin` for full access, or check the role matrix in PROJECT_REPORT.md.

---

## Phase 6: Complete Test Script (Copy-Paste)

Save this as `C:\temp\test_staff.ps1` and run it:

```powershell
#!/usr/bin/env pwsh
# STAFF Backend Complete Test Script
# Prerequisites: MariaDB running on port 3307, App running on port 8081

$baseUrl = "http://localhost:8081"
$auth = "admin:admin"
$curl = "C:\Windows\System32\curl.exe"

Write-Host "=== STAFF Backend Test Suite ===" -ForegroundColor Cyan

# Test 1: Dashboard
Write-Host "`n[1] Dashboard Summary" -ForegroundColor Yellow
$result = & $curl -s -u $auth "$baseUrl/api/dashboard/summary"
Write-Host $result

# Test 2: Unauthenticated (should fail)
Write-Host "`n[2] Unauthenticated Access (expect 401)" -ForegroundColor Yellow
$result = & $curl -s -o $null -w "%{http_code}" "$baseUrl/api/dashboard/summary"
Write-Host "Status: $result"

# Test 3: Employees
Write-Host "`n[3] Employee List (first 5)" -ForegroundColor Yellow
$result = & $curl -s -u $auth "$baseUrl/api/employees?size=5"
Write-Host ($result | Select-Object -First 3)

# Test 4: Skills
Write-Host "`n[4] Skills List" -ForegroundColor Yellow
$result = & $curl -s -u $auth "$baseUrl/api/skills?size=10"
Write-Host ($result | Select-Object -First 3)

# Test 5: Opportunities
Write-Host "`n[5] Opportunities" -ForegroundColor Yellow
$result = & $curl -s -u $auth "$baseUrl/api/opportunities"
Write-Host ($result | Select-Object -First 3)

# Test 6: Opportunity Matching
Write-Host "`n[6] Match Employees to Opportunity #1" -ForegroundColor Yellow
$result = & $curl -s -u $auth -X POST "$baseUrl/api/opportunities/1/match"
Write-Host ($result | Select-Object -First 3)

# Test 7: Role-based access (employee trying departments)
Write-Host "`n[7] Employee Access to Departments (expect 403)" -ForegroundColor Yellow
$result = & $curl -s -o $null -w "%{http_code}" -u "employee:employee" "$baseUrl/api/departments"
Write-Host "Status: $result"

# Test 8: Manager access to departments
Write-Host "`n[8] Manager Access to Departments (expect 200)" -ForegroundColor Yellow
$result = & $curl -s -u "manager:manager" "$baseUrl/api/departments"
Write-Host ($result | Select-Object -First 2)

Write-Host "`n=== Test Suite Complete ===" -ForegroundColor Cyan
```

Run it:
```powershell
C:\temp\test_staff.ps1
```

---

## Files Created

| File | Purpose |
|------|---------|
| `PROJECT_REPORT.md` | Complete architecture, features, API reference |
| `PITCH_DECK.md` | 12-slide investor/team presentation |
| `TESTING_GUIDE.md` | This file — step-by-step testing instructions |
| `README.md` | Quick start and setup |
| `C:\temp\run_staff.bat` | App launcher script |
| `C:\temp\test_staff.ps1` | Automated test script |

---

*Testing Guide v1.0 — STAFF Backend*
