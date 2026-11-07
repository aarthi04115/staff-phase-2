CREATE TABLE employee_education (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    degree VARCHAR(150) NOT NULL,
    specialization VARCHAR(150) NULL,
    institution VARCHAR(200) NOT NULL,
    graduation_year INT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_employee_education_employee_year (employee_id, graduation_year),
    CONSTRAINT fk_employee_education_employee
        FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
