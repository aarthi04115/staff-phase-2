# Importing the 300,000-employee dataset

This folder loads the official MySQL Employees sample database into `staff_db`.

Source: https://github.com/datacharmer/test_db (CC BY-SA 3.0)

## 1. Load the official sample database

```bash
git clone https://github.com/datacharmer/test_db.git
cd test_db
mysql -u root -p < employees.sql
```

This creates a database named `employees` with six tables and about 300,024 employees.

## 2. Apply the STAFF schema

From the project root:

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS staff_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Start the Spring Boot application once, or run Flyway directly, so that `staff_db` contains the STAFF schema:

```bash
./mvnw flyway:migrate -Dflyway.url=jdbc:mysql://localhost:3306/staff_db -Dflyway.user=root -Dflyway.password=YOUR_PASSWORD
```

## 3. Transform and import

```bash
mysql -u root -p < db/import/02_etl_employees.sql
mysql -u root -p < db/import/03_demo_skills.sql
```

The ETL is idempotent: employees are matched on `source_emp_no`.

## 4. Optional: salary history

The official dataset contains about 2.8 million salary rows. Importing them is optional and significantly increases load time:

```bash
mysql -u root -p < db/import/04_optional_salaries.sql
```
