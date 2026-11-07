# STAFF Backend

Spring Boot 4.1 / Java 21 backend for the MarvelTech Skills, Talent and Allocation platform. It provides employee records, a skill taxonomy, assessments, a validated skills matrix, opportunity matching, gap analysis, demand forecasting and capacity snapshots.

## Stack

- Java 21, Spring Boot 4.1.2, Maven
- Spring Web MVC, Spring Data JPA, Bean Validation, Spring Security
- MySQL 8 (MariaDB driver is also on the classpath for local testing)
- Flyway SQL migrations
- H2 for the test profile

## Quick start

1. Create the database:

   ```sql
   CREATE DATABASE staff_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. Set the connection (PowerShell example):

   ```powershell
   $env:STAFF_DB_URL="jdbc:mysql://localhost:3306/staff_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8"
   $env:STAFF_DB_USERNAME="root"
   $env:STAFF_DB_PASSWORD="your-password"
   ```

3. Run:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

Flyway creates all tables, views and demo seed data automatically. The API listens on `http://localhost:8080` by default (`PORT` overrides it). Hibernate runs with `ddl-auto=validate`, so the entities must match the migrations.

For a local MariaDB instance, use `jdbc:mariadb://localhost:3306/staff_db` instead; the MariaDB JDBC driver is included.

### Windows first-run setup

On Windows, copy the complete project folder to the PC and run `setup-and-run.bat`. It checks for Java 21+, installs Microsoft OpenJDK 21 and MariaDB Server LTS with WinGet when they are missing, creates the local `staff_db` and a restricted application account, builds the JAR, and starts the server on port `8082`. Spring Flyway creates the schema and included demo seed records automatically on first start. The dashboard is at `http://localhost:8082/api/dashboard/view`.

The first run needs internet access and may request Windows administrator approval for the installers. WinGet must be available. The generated local database credentials are kept in `.staff-local.env`, which is ignored by Git; keep that file on the PC and do not share or commit it. The launcher creates the built-in demo data; importing the optional 300k sample remains a separate step described below.

## Security

All `/api/**` endpoints require authentication (HTTP Basic). Demo in-memory users are configured for development only — replace them with LDAP, a database user store, or OAuth2 before production:

| Username | Password | Role | Access |
| --- | --- | --- | --- |
| `admin` | `admin` | `ADMIN` | Full access |
| `manager` | `manager` | `MANAGER` | Read all; write validations, opportunities, projects, salaries |
| `employee` | `employee` | `EMPLOYEE` | Personal dashboard, own skills, education records and assessments |

Example with `curl`:

```bash
curl -u admin:admin http://localhost:8080/api/dashboard/summary
```

For production, disable the in-memory users and configure `STAFF_SECURITY_*` properties or a custom `UserDetailsService` backed by your identity store. Role-based method security is enabled via `@EnableMethodSecurity`.


## API overview

| Area | Endpoints |
| --- | --- |
| Employees | `GET/POST /api/employees`, `GET/PUT/DELETE /api/employees/{id}`, `PATCH /api/employees/{id}/status` |
| Employee education | `GET/POST /api/employees/{id}/education`, `PUT/DELETE /api/employees/{id}/education/{educationId}` (employees can manage only their own records) |
| Organization | `GET/POST /api/departments`, `GET/POST /api/job-titles` |
| Taxonomy | `GET/POST /api/skill-categories`, `GET/POST /api/skills`, `GET/POST /api/skill-levels`, `GET/POST /api/job-requirements` |
| Employee skills | `GET/PUT /api/employees/{id}/skills`, `GET /api/employee-skills/pending`, `PATCH /api/employee-skills/{id}/validate|reject` |
| Assessments | `GET/POST /api/assessments`, `POST /api/assessments/{id}/assign`, `POST /api/employee-assessments/{id}/submit`, `PATCH /api/employee-assessments/{id}/validate|reject` |
| Opportunities | `GET/POST /api/opportunities`, `POST /api/opportunities/{id}/match`, `GET /api/opportunities/{id}/matches`, `PATCH /api/opportunity-matches/{id}/status`, `POST/GET /api/employees/{id}/skill-gap` |
| Forecasting | `GET/POST /api/forecasts`, `PATCH /api/forecasts/{id}/status`, `GET /api/capacity-snapshots`, `POST /api/capacity-snapshots/generate`, `GET/POST /api/allocations` |
| Dashboards & reports | `GET /api/dashboard/summary`, `/skill-matrix`, `/skill-gaps`, `/capacity`, `/opportunity-matches`, `/api/dashboard/report.pdf` |
| Health | Public `GET /api/hello` |

Employee list supports `search`, `departmentId`, `status`, `page` and `size` query parameters.

Example:

```powershell
Invoke-RestMethod "http://localhost:8080/api/dashboard/summary"
Invoke-RestMethod -Method Post "http://localhost:8080/api/opportunities/1/match"
```

## Import the 300k employee sample

The import scripts live in `db/import`. They expect the official MySQL sample database in a schema named `employees`.

```powershell
git clone --depth 1 https://github.com/datacharmer/test_db.git C:\temp\test_db
cd C:\temp\test_db
mysql -u root -e "CREATE DATABASE IF NOT EXISTS employees"
cmd /c "mysql -u root employees < employees.sql"
```

Then, from this project:

```powershell
Get-Content db\import\01_load_test_db.sql | mysql -u root
Get-Content db\import\02_etl_employees.sql | mysql -u root
Get-Content db\import\03_demo_skills.sql | mysql -u root
# optional, ~2.8M salary rows:
Get-Content db\import\04_optional_salaries.sql | mysql -u root
```

`02_etl_employees.sql` is idempotent: employees are matched on `source_emp_no` and updated in place. Department, job-title and manager mappings are derived from the current `dept_emp`, `dept_manager` and `titles` rows. `03_demo_skills.sql` rates 250 imported employees so dashboard queries stay fast.

## Docker

Build and run with Docker Compose (MySQL 8 + app):

```bash
docker compose up --build
```

The app exposes port `8080` and MySQL exposes port `3306`. Environment variables (`STAFF_DB_URL`, `STAFF_DB_USERNAME`, `STAFF_DB_PASSWORD`, `PORT`) are set in `docker-compose.yml` and can be overridden.

## Tests

```powershell
.\mvnw.cmd test
```

The test profile uses an in-memory H2 database with Flyway disabled and Hibernate schema creation enabled. Tests include a context load test and security integration tests (authenticated/unauthenticated access to `/api/dashboard/summary`).

## Verification Status

The full 300k `test_db` dataset was downloaded, loaded into MariaDB 11.4.5, and the ETL pipeline (`db/import/02`–`03`) was run successfully against it:

- 300,024 employees imported
- 240,124 with department and job title mappings
- 240,115 with manager mappings
- 2,500 demo skill ratings generated
- All API endpoints smoke-tested against the real data (dashboard, employees, skills, opportunities, skill matrix)

Flyway and the API were verified against MariaDB 11.4.5. MySQL Connector/J is included for production MySQL 8 deployments.

## Remaining work (not yet implemented)

- Additional integration tests beyond the security/context tests
- OAuth2/LDAP/database-backed user store (replaces in-memory users for production)
- Production deployment beyond Docker Compose (Kubernetes, Helm, CI/CD pipelines)

## Layout

- `src/main/resources/db/migration` - Flyway migrations (`V1`-`V7`), demo seed (`V1000`), and employee education (`V1001`)
- `src/main/java/.../domain` - JPA entities
- `src/main/java/.../repository` - Spring Data repositories
- `src/main/java/.../service` - business logic
- `src/main/java/.../web` - REST controllers
- `db/import` - 300k employee ETL scripts
- `docs/STAFF_Database_Plan.pdf` - database design document
