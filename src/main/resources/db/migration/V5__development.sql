CREATE TABLE certifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    issuing_organization VARCHAR(255) NULL,
    validity_months INT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_certifications_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE certification_skills (
    id BIGINT NOT NULL AUTO_INCREMENT,
    certification_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_certification_skills (certification_id, skill_id),
    KEY idx_certification_skills_skill (skill_id),
    CONSTRAINT fk_certification_skills_certification FOREIGN KEY (certification_id) REFERENCES certifications (id) ON DELETE CASCADE,
    CONSTRAINT fk_certification_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE employee_certifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    certification_id BIGINT NOT NULL,
    issue_date DATE NULL,
    expiry_date DATE NULL,
    credential_url VARCHAR(500) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_employee_certifications (employee_id, certification_id),
    KEY idx_employee_certifications_expiry (expiry_date),
    CONSTRAINT fk_employee_certifications_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_certifications_certification FOREIGN KEY (certification_id) REFERENCES certifications (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE training_courses (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(2000) NULL,
    provider VARCHAR(255) NULL,
    duration_hours INT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_training_courses_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE course_skills (
    id BIGINT NOT NULL AUTO_INCREMENT,
    course_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    target_level_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_course_skills (course_id, skill_id),
    KEY idx_course_skills_skill (skill_id),
    CONSTRAINT fk_course_skills_course FOREIGN KEY (course_id) REFERENCES training_courses (id) ON DELETE CASCADE,
    CONSTRAINT fk_course_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
    CONSTRAINT fk_course_skills_level FOREIGN KEY (target_level_id) REFERENCES skill_levels (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE employee_courses (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ASSIGNED',
    completion_date DATE NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_employee_courses (employee_id, course_id),
    KEY idx_employee_courses_course (course_id),
    CONSTRAINT fk_employee_courses_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_courses_course FOREIGN KEY (course_id) REFERENCES training_courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE development_plans (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    mentor_id BIGINT NULL,
    title VARCHAR(255) NOT NULL,
    start_date DATE NULL,
    target_date DATE NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    PRIMARY KEY (id),
    KEY idx_development_plans_employee (employee_id),
    CONSTRAINT fk_development_plans_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_development_plans_mentor FOREIGN KEY (mentor_id) REFERENCES employees (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE development_goals (
    id BIGINT NOT NULL AUTO_INCREMENT,
    development_plan_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    target_level_id BIGINT NOT NULL,
    description VARCHAR(2000) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    PRIMARY KEY (id),
    KEY idx_development_goals_plan (development_plan_id),
    KEY idx_development_goals_skill (skill_id),
    CONSTRAINT fk_development_goals_plan FOREIGN KEY (development_plan_id) REFERENCES development_plans (id) ON DELETE CASCADE,
    CONSTRAINT fk_development_goals_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
    CONSTRAINT fk_development_goals_level FOREIGN KEY (target_level_id) REFERENCES skill_levels (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE feedback_sessions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    manager_id BIGINT NOT NULL,
    session_date DATE NOT NULL,
    notes VARCHAR(4000) NULL,
    action_items VARCHAR(4000) NULL,
    PRIMARY KEY (id),
    KEY idx_feedback_sessions_employee (employee_id),
    CONSTRAINT fk_feedback_sessions_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_sessions_manager FOREIGN KEY (manager_id) REFERENCES employees (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE peer_reviews (
    id BIGINT NOT NULL AUTO_INCREMENT,
    reviewer_id BIGINT NOT NULL,
    reviewee_id BIGINT NOT NULL,
    review_date DATE NOT NULL,
    overall_feedback VARCHAR(4000) NULL,
    PRIMARY KEY (id),
    KEY idx_peer_reviews_reviewer (reviewer_id),
    KEY idx_peer_reviews_reviewee (reviewee_id),
    CONSTRAINT fk_peer_reviews_reviewer FOREIGN KEY (reviewer_id) REFERENCES employees (id) ON DELETE CASCADE,
    CONSTRAINT fk_peer_reviews_reviewee FOREIGN KEY (reviewee_id) REFERENCES employees (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE peer_review_skills (
    id BIGINT NOT NULL AUTO_INCREMENT,
    peer_review_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    assessed_level_id BIGINT NOT NULL,
    comments VARCHAR(2000) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_peer_review_skills (peer_review_id, skill_id),
    KEY idx_peer_review_skills_skill (skill_id),
    CONSTRAINT fk_peer_review_skills_review FOREIGN KEY (peer_review_id) REFERENCES peer_reviews (id) ON DELETE CASCADE,
    CONSTRAINT fk_peer_review_skills_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
    CONSTRAINT fk_peer_review_skills_level FOREIGN KEY (assessed_level_id) REFERENCES skill_levels (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
