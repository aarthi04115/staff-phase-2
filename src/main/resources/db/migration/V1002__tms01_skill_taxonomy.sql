-- TMS-01 Complete Skill Taxonomy: Hierarchy, Employee Skill Metadata, and Certifications

ALTER TABLE skill_categories
    ADD COLUMN category_level VARCHAR(20) NOT NULL DEFAULT 'DOMAIN',
    ADD COLUMN parent_category_id BIGINT NULL,
    ADD KEY idx_skill_categories_parent (parent_category_id),
    ADD CONSTRAINT fk_skill_categories_parent FOREIGN KEY (parent_category_id) REFERENCES skill_categories (id) ON DELETE RESTRICT;

ALTER TABLE employee_skills
    ADD COLUMN skill_classification VARCHAR(20) NOT NULL DEFAULT 'UNCLASSIFIED',
    ADD COLUMN years_of_experience DECIMAL(4,1) NULL,
    ADD COLUMN last_used_date DATE NULL;

CREATE TABLE IF NOT EXISTS tms_employee_certifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    certification_name VARCHAR(200) NOT NULL,
    issuing_organization VARCHAR(200) NOT NULL,
    issued_date DATE NOT NULL,
    expiry_date DATE NULL,
    credential_reference VARCHAR(120) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_tms_emp_certs_employee_expiry (employee_id, expiry_date),
    CONSTRAINT fk_tms_emp_certs_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
