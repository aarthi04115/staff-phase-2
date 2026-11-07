CREATE TABLE assessments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(2000) NULL,
    creator_id BIGINT NULL,
    duration_minutes INT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_assessments_status (status),
    CONSTRAINT fk_assessments_creator FOREIGN KEY (creator_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE assessment_questions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    assessment_id BIGINT NOT NULL,
    question_text VARCHAR(2000) NOT NULL,
    question_type VARCHAR(50) NOT NULL,
    points INT NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_assessment_questions_assessment (assessment_id),
    CONSTRAINT fk_assessment_questions_assessment FOREIGN KEY (assessment_id) REFERENCES assessments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE question_options (
    id BIGINT NOT NULL AUTO_INCREMENT,
    question_id BIGINT NOT NULL,
    option_text VARCHAR(1000) NOT NULL,
    is_correct BIT(1) NOT NULL DEFAULT b'0',
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_question_options_question (question_id),
    CONSTRAINT fk_question_options_question FOREIGN KEY (question_id) REFERENCES assessment_questions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE skill_assessments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    skill_id BIGINT NOT NULL,
    assessment_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_skill_assessments (skill_id, assessment_id),
    KEY idx_skill_assessments_assessment (assessment_id),
    CONSTRAINT fk_skill_assessments_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
    CONSTRAINT fk_skill_assessments_assessment FOREIGN KEY (assessment_id) REFERENCES assessments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE employee_assessments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    assessment_id BIGINT NOT NULL,
    assigned_date DATE NOT NULL,
    completed_date DATE NULL,
    score DECIMAL(5,2) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ASSIGNED',
    assessor_type VARCHAR(30) NOT NULL DEFAULT 'SELF',
    validation_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    validated_by BIGINT NULL,
    validated_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_employee_assessments (employee_id, assessment_id),
    KEY idx_employee_assessments_employee (employee_id),
    KEY idx_employee_assessments_status (status),
    CONSTRAINT fk_employee_assessments_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_assessments_assessment FOREIGN KEY (assessment_id) REFERENCES assessments (id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_assessments_validator FOREIGN KEY (validated_by) REFERENCES employees (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE assessment_responses (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_assessment_id BIGINT NOT NULL,
    question_id BIGINT NOT NULL,
    chosen_option_id BIGINT NULL,
    text_response VARCHAR(4000) NULL,
    score_earned INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_assessment_responses (employee_assessment_id, question_id),
    KEY idx_assessment_responses_question (question_id),
    KEY idx_assessment_responses_option (chosen_option_id),
    CONSTRAINT fk_assessment_responses_employee_assessment FOREIGN KEY (employee_assessment_id) REFERENCES employee_assessments (id) ON DELETE CASCADE,
    CONSTRAINT fk_assessment_responses_question FOREIGN KEY (question_id) REFERENCES assessment_questions (id) ON DELETE CASCADE,
    CONSTRAINT fk_assessment_responses_option FOREIGN KEY (chosen_option_id) REFERENCES question_options (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
