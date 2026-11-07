CREATE TABLE employee_skills (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    skill_level_id BIGINT NOT NULL,
    assessor_type VARCHAR(30) NOT NULL DEFAULT 'SELF',
    validation_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    validated_by BIGINT NULL,
    validated_at DATETIME(6) NULL,
    last_assessed_date DATE NULL,
    evidence_note VARCHAR(1000) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_employee_skills (employee_id, skill_id, assessor_type),
    KEY idx_employee_skills_skill (skill_id),
    KEY idx_employee_skills_level (skill_level_id),
    KEY idx_employee_skills_validation (validation_status),
    CONSTRAINT fk_employee_skills_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_skills_level FOREIGN KEY (skill_level_id) REFERENCES skill_levels (id) ON DELETE RESTRICT,
    CONSTRAINT fk_employee_skills_validator FOREIGN KEY (validated_by) REFERENCES employees (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE projects (
    id BIGINT NOT NULL AUTO_INCREMENT,
    department_id BIGINT NULL,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(2000) NULL,
    start_date DATE NULL,
    end_date DATE NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_projects_department (department_id),
    KEY idx_projects_status (status),
    CONSTRAINT fk_projects_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_skills (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    required_level_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_project_skills (project_id, skill_id),
    KEY idx_project_skills_skill (skill_id),
    CONSTRAINT fk_project_skills_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
    CONSTRAINT fk_project_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
    CONSTRAINT fk_project_skills_level FOREIGN KEY (required_level_id) REFERENCES skill_levels (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE employee_projects (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    project_id BIGINT NOT NULL,
    role_description VARCHAR(500) NULL,
    allocation_percent DECIMAL(5,2) NULL,
    start_date DATE NULL,
    end_date DATE NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_employee_projects (employee_id, project_id),
    KEY idx_employee_projects_project (project_id),
    CONSTRAINT fk_employee_projects_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_projects_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE opportunities (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(2000) NULL,
    type VARCHAR(30) NOT NULL DEFAULT 'PROJECT',
    department_id BIGINT NULL,
    job_title_id BIGINT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    open_date DATE NULL,
    close_date DATE NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_opportunities_status (status),
    KEY idx_opportunities_department (department_id),
    CONSTRAINT fk_opportunities_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
    CONSTRAINT fk_opportunities_job_title FOREIGN KEY (job_title_id) REFERENCES job_titles (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE opportunity_skill_requirements (
    id BIGINT NOT NULL AUTO_INCREMENT,
    opportunity_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    required_level_id BIGINT NOT NULL,
    weight DECIMAL(5,2) NOT NULL DEFAULT 1.00,
    PRIMARY KEY (id),
    UNIQUE KEY uk_opportunity_skill_requirements (opportunity_id, skill_id),
    KEY idx_opportunity_skill_requirements_skill (skill_id),
    CONSTRAINT fk_opportunity_requirements_opportunity FOREIGN KEY (opportunity_id) REFERENCES opportunities (id) ON DELETE CASCADE,
    CONSTRAINT fk_opportunity_requirements_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
    CONSTRAINT fk_opportunity_requirements_level FOREIGN KEY (required_level_id) REFERENCES skill_levels (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE opportunity_matches (
    id BIGINT NOT NULL AUTO_INCREMENT,
    opportunity_id BIGINT NOT NULL,
    employee_id BIGINT NOT NULL,
    match_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    gaps_count INT NOT NULL DEFAULT 0,
    match_status VARCHAR(30) NOT NULL DEFAULT 'SUGGESTED',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_opportunity_matches (opportunity_id, employee_id),
    KEY idx_opportunity_matches_employee (employee_id),
    KEY idx_opportunity_matches_score (match_score),
    CONSTRAINT fk_opportunity_matches_opportunity FOREIGN KEY (opportunity_id) REFERENCES opportunities (id) ON DELETE CASCADE,
    CONSTRAINT fk_opportunity_matches_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE skill_gap_analyses (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    target_job_title_id BIGINT NOT NULL,
    analysis_date DATE NOT NULL,
    gaps_count INT NOT NULL DEFAULT 0,
    summary VARCHAR(2000) NULL,
    PRIMARY KEY (id),
    KEY idx_skill_gap_analyses_employee (employee_id),
    KEY idx_skill_gap_analyses_job_title (target_job_title_id),
    CONSTRAINT fk_skill_gap_analyses_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_skill_gap_analyses_job_title FOREIGN KEY (target_job_title_id) REFERENCES job_titles (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
