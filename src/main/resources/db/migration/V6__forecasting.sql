CREATE TABLE demand_forecasts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    department_id BIGINT NULL,
    horizon_start DATE NOT NULL,
    horizon_end DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    created_by BIGINT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_demand_forecasts_department (department_id),
    KEY idx_demand_forecasts_horizon (horizon_start, horizon_end),
    CONSTRAINT fk_demand_forecasts_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
    CONSTRAINT fk_demand_forecasts_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE forecast_lines (
    id BIGINT NOT NULL AUTO_INCREMENT,
    forecast_id BIGINT NOT NULL,
    job_title_id BIGINT NULL,
    skill_id BIGINT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    required_headcount INT NOT NULL DEFAULT 0,
    required_level_id BIGINT NULL,
    notes VARCHAR(1000) NULL,
    PRIMARY KEY (id),
    KEY idx_forecast_lines_forecast (forecast_id),
    KEY idx_forecast_lines_job_title (job_title_id),
    KEY idx_forecast_lines_skill (skill_id),
    CONSTRAINT fk_forecast_lines_forecast FOREIGN KEY (forecast_id) REFERENCES demand_forecasts (id) ON DELETE CASCADE,
    CONSTRAINT fk_forecast_lines_job_title FOREIGN KEY (job_title_id) REFERENCES job_titles (id) ON DELETE SET NULL,
    CONSTRAINT fk_forecast_lines_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE SET NULL,
    CONSTRAINT fk_forecast_lines_level FOREIGN KEY (required_level_id) REFERENCES skill_levels (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE capacity_snapshots (
    id BIGINT NOT NULL AUTO_INCREMENT,
    snapshot_date DATE NOT NULL,
    department_id BIGINT NULL,
    job_title_id BIGINT NULL,
    headcount INT NOT NULL DEFAULT 0,
    available_hours DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    allocated_hours DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    utilization_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    PRIMARY KEY (id),
    UNIQUE KEY uk_capacity_snapshots (snapshot_date, department_id, job_title_id),
    KEY idx_capacity_snapshots_department (department_id),
    CONSTRAINT fk_capacity_snapshots_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
    CONSTRAINT fk_capacity_snapshots_job_title FOREIGN KEY (job_title_id) REFERENCES job_titles (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE allocations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    project_id BIGINT NULL,
    opportunity_id BIGINT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    allocation_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
    PRIMARY KEY (id),
    KEY idx_allocations_employee (employee_id),
    KEY idx_allocations_project (project_id),
    KEY idx_allocations_opportunity (opportunity_id),
    KEY idx_allocations_dates (start_date, end_date),
    CONSTRAINT fk_allocations_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_allocations_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
    CONSTRAINT fk_allocations_opportunity FOREIGN KEY (opportunity_id) REFERENCES opportunities (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
