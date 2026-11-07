# STAFF Backend — Ready to Share

## Start it on Windows

1. Extract the entire `STAFF-Backend-Ready-to-Send` folder.
2. Run `setup-and-run.bat` from that folder.
3. When the server reports that it is running, open `http://localhost:8082/api/dashboard/view`.

The launcher checks for Java 21 and MariaDB, installs them with WinGet when needed, creates the local `staff_db`, builds the application, and starts the server. A first-time setup needs internet access and may prompt for Windows administrator approval. Keep the project folder together so the Maven wrapper and migrations stay available.

## Demo sign-ins

- `admin` / `admin` — administrator dashboard
- `manager` / `manager` — workforce dashboard and report download
- `employee` / `employee` — employee self-service dashboard

These accounts are for demo use. Configure real authentication before production use.

## Package contents

This bundle includes the Spring Boot source, Flyway migrations and demo seed data, setup launcher, Docker files, database import scripts, testing guide, and project PDFs. The optional 300k employee sample database is not bundled; import instructions are in `README.md` and `db/import/README.md`.

Build artifacts, local database credentials, logs, temporary files, and rendered PDF previews are intentionally excluded. The launcher builds the JAR on the receiving PC.
