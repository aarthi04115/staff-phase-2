INSERT INTO companies (id, name, industry, website) VALUES
    (1, 'MarvelTech', 'Information Technology', 'https://marveltechus.com');

INSERT INTO departments (id, company_id, name, description) VALUES
    (1, 1, 'Engineering', 'Product and platform engineering'),
    (2, 1, 'Data & Analytics', 'Data engineering, analytics and reporting'),
    (3, 1, 'Cloud Operations', 'Cloud infrastructure and reliability'),
    (4, 1, 'Delivery', 'Program and project delivery'),
    (5, 1, 'People', 'Human resources and talent');

INSERT INTO job_titles (id, title, description) VALUES
    (1, 'Software Engineer', 'Builds and maintains application features'),
    (2, 'Senior Software Engineer', 'Owns complex features and mentors engineers'),
    (3, 'Tech Lead', 'Leads a technical team and architecture'),
    (4, 'QA Engineer', 'Owns quality engineering and test strategy'),
    (5, 'Data Analyst', 'Turns data into business insight'),
    (6, 'DevOps Engineer', 'Builds and operates delivery infrastructure'),
    (7, 'Project Manager', 'Plans and delivers projects'),
    (8, 'HR Specialist', 'Supports people operations'),
    (9, 'Solutions Architect', 'Designs end-to-end technical solutions'),
    (10, 'Engineering Director', 'Leads engineering strategy and managers');

INSERT INTO skill_levels (id, name, score_value, description) VALUES
    (1, 'Beginner', 1, 'Aware of the skill; needs guidance'),
    (2, 'Intermediate', 2, 'Can apply the skill with some support'),
    (3, 'Advanced', 3, 'Applies the skill independently'),
    (4, 'Expert', 4, 'Deep expertise; handles complex problems'),
    (5, 'Strategic', 5, 'Shapes practice and strategy across teams');

INSERT INTO skill_categories (id, name, description) VALUES
    (1, 'Engineering', 'Software design, development and testing'),
    (2, 'Data & Analytics', 'Data engineering, analysis and reporting'),
    (3, 'Cloud & DevOps', 'Infrastructure, delivery and operations'),
    (4, 'Delivery & Project Management', 'Planning, execution and stakeholder management'),
    (5, 'Human Skills', 'Communication, collaboration and leadership');

INSERT INTO skills (id, category_id, name, description, active) VALUES
    (1, 1, 'Java', 'Core Java language and JVM', b'1'),
    (2, 1, 'Spring Boot', 'Spring Boot application development', b'1'),
    (3, 1, 'Hibernate / JPA', 'Object-relational mapping with JPA', b'1'),
    (4, 1, 'REST APIs', 'Designing and building REST services', b'1'),
    (5, 1, 'JavaScript', 'Modern JavaScript', b'1'),
    (6, 1, 'React', 'React front-end development', b'1'),
    (7, 1, 'TypeScript', 'Typed JavaScript development', b'1'),
    (8, 1, 'HTML / CSS', 'Accessible web layout and styling', b'1'),
    (9, 1, 'SQL', 'Querying and shaping relational data', b'1'),
    (10, 1, 'Git', 'Version control and collaboration', b'1'),
    (11, 1, 'Unit Testing', 'Automated testing and test design', b'1'),
    (12, 1, 'Software Architecture', 'System structure and design decisions', b'1'),
    (13, 2, 'Python', 'Python programming for data work', b'1'),
    (14, 2, 'Pandas', 'Data manipulation with Pandas', b'1'),
    (15, 2, 'Data Modeling', 'Dimensional and relational data models', b'1'),
    (16, 2, 'Statistics', 'Statistical analysis and inference', b'1'),
    (17, 2, 'Power BI', 'Power BI dashboards and models', b'1'),
    (18, 2, 'Tableau', 'Tableau visual analytics', b'1'),
    (19, 2, 'Machine Learning', 'Applied machine learning', b'1'),
    (20, 3, 'Docker', 'Container packaging and runtime', b'1'),
    (21, 3, 'Kubernetes', 'Container orchestration', b'1'),
    (22, 3, 'AWS', 'Amazon Web Services', b'1'),
    (23, 3, 'Azure', 'Microsoft Azure', b'1'),
    (24, 3, 'CI/CD', 'Continuous integration and delivery', b'1'),
    (25, 3, 'Terraform', 'Infrastructure as code', b'1'),
    (26, 3, 'Linux', 'Linux administration and scripting', b'1'),
    (27, 3, 'Monitoring', 'Observability and alerting', b'1'),
    (28, 4, 'Agile', 'Agile delivery principles', b'1'),
    (29, 4, 'Scrum', 'Scrum ceremonies and roles', b'1'),
    (30, 4, 'Jira', 'Work tracking with Jira', b'1'),
    (31, 4, 'Risk Management', 'Identifying and mitigating delivery risk', b'1'),
    (32, 4, 'Stakeholder Management', 'Aligning stakeholders and expectations', b'1'),
    (33, 4, 'Requirements Analysis', 'Turning needs into requirements', b'1'),
    (34, 4, 'Project Planning', 'Scheduling, scope and resourcing', b'1'),
    (35, 5, 'Communication', 'Clear written and verbal communication', b'1'),
    (36, 5, 'Teamwork', 'Collaborating effectively', b'1'),
    (37, 5, 'Leadership', 'Leading people and decisions', b'1'),
    (38, 5, 'Problem Solving', 'Structured diagnosis and resolution', b'1'),
    (39, 5, 'Mentoring', 'Growing the capability of others', b'1'),
    (40, 5, 'Time Management', 'Prioritising and managing time', b'1');

INSERT INTO job_requirements (job_title_id, skill_id, required_level_id) VALUES
    (1, 1, 2), (1, 2, 2), (1, 9, 2), (1, 10, 2), (1, 4, 2), (1, 35, 2),
    (2, 1, 3), (2, 2, 3), (2, 9, 3), (2, 12, 2), (2, 11, 3), (2, 39, 2),
    (3, 1, 4), (3, 12, 4), (3, 37, 3), (3, 35, 4), (3, 39, 3),
    (4, 11, 3), (4, 9, 2), (4, 38, 3), (4, 35, 2),
    (5, 9, 3), (5, 13, 3), (5, 14, 2), (5, 16, 3), (5, 17, 2),
    (6, 20, 3), (6, 21, 2), (6, 22, 3), (6, 24, 3), (6, 26, 3), (6, 27, 2),
    (7, 28, 3), (7, 29, 3), (7, 30, 2), (7, 31, 3), (7, 32, 3), (7, 34, 3),
    (8, 35, 3), (8, 36, 3), (8, 40, 2),
    (9, 12, 4), (9, 22, 3), (9, 1, 3), (9, 35, 4), (9, 33, 3),
    (10, 37, 4), (10, 35, 4), (10, 32, 4), (10, 34, 4), (10, 39, 4);

INSERT INTO roles (id, name, description) VALUES
    (1, 'ADMIN', 'Full administrative access'),
    (2, 'MANAGER', 'Team and validation access'),
    (3, 'EMPLOYEE', 'Employee self-service access');

INSERT INTO employees (id, source_emp_no, user_id, department_id, job_title_id, manager_id, first_name, last_name, email, phone, birth_date, gender, hire_date, employment_status) VALUES
    (1, NULL, NULL, 1, 1, NULL, 'Aarav', 'Sharma', 'aarav.sharma@marveltech.example', '+91-9000000001', '1996-04-12', 'M', '2021-06-01', 'ACTIVE'),
    (2, NULL, NULL, 1, 2, 1, 'Priya', 'Nair', 'priya.nair@marveltech.example', '+91-9000000002', '1993-11-23', 'F', '2019-02-18', 'ACTIVE'),
    (3, NULL, NULL, 3, 6, 1, 'Rohan', 'Mehta', 'rohan.mehta@marveltech.example', '+91-9000000003', '1994-07-05', 'M', '2020-09-14', 'ACTIVE'),
    (4, NULL, NULL, 2, 5, 2, 'Ananya', 'Iyer', 'ananya.iyer@marveltech.example', '+91-9000000004', '1997-01-30', 'F', '2022-03-07', 'ACTIVE'),
    (5, NULL, NULL, 4, 7, 1, 'Vikram', 'Rao', 'vikram.rao@marveltech.example', '+91-9000000005', '1990-08-19', 'M', '2018-05-21', 'ACTIVE');

INSERT INTO employee_skills (employee_id, skill_id, skill_level_id, assessor_type, validation_status, validated_by, validated_at, last_assessed_date, evidence_note) VALUES
    (1, 1, 3, 'SELF', 'PENDING', NULL, NULL, '2026-09-15', 'Completed STAFF backend module'),
    (1, 1, 2, 'MANAGER', 'VALIDATED', 2, '2026-09-20 10:00:00', '2026-09-20', 'Manager confirmed working level'),
    (1, 2, 2, 'SELF', 'PENDING', NULL, NULL, '2026-09-15', NULL),
    (1, 9, 2, 'SELF', 'PENDING', NULL, NULL, '2026-09-15', NULL),
    (1, 10, 3, 'SELF', 'VALIDATED', 2, '2026-09-20 10:05:00', '2026-09-20', NULL),
    (1, 35, 3, 'MANAGER', 'VALIDATED', 2, '2026-09-20 10:10:00', '2026-09-20', 'Consistent in reviews'),
    (2, 1, 4, 'SELF', 'PENDING', NULL, NULL, '2026-08-10', NULL),
    (2, 1, 4, 'MANAGER', 'VALIDATED', 1, '2026-08-15 09:30:00', '2026-08-15', 'Technical authority in team'),
    (2, 2, 3, 'SELF', 'PENDING', NULL, NULL, '2026-08-10', NULL),
    (2, 2, 3, 'MANAGER', 'VALIDATED', 1, '2026-08-15 09:35:00', '2026-08-15', NULL),
    (2, 9, 3, 'MANAGER', 'VALIDATED', 1, '2026-08-15 09:40:00', '2026-08-15', NULL),
    (2, 12, 3, 'SELF', 'PENDING', NULL, NULL, '2026-08-10', NULL),
    (2, 11, 3, 'SELF', 'PENDING', NULL, NULL, '2026-08-10', NULL),
    (2, 39, 2, 'MANAGER', 'VALIDATED', 1, '2026-08-15 09:45:00', '2026-08-15', NULL),
    (3, 20, 3, 'SELF', 'VALIDATED', 1, '2026-07-05 14:00:00', '2026-07-05', NULL),
    (3, 21, 3, 'SELF', 'PENDING', NULL, NULL, '2026-07-05', NULL),
    (3, 22, 4, 'SELF', 'VALIDATED', 1, '2026-07-05 14:05:00', '2026-07-05', 'AWS certification holder'),
    (3, 24, 3, 'SELF', 'PENDING', NULL, NULL, '2026-07-05', NULL),
    (3, 26, 4, 'SELF', 'VALIDATED', 1, '2026-07-05 14:10:00', '2026-07-05', NULL),
    (3, 27, 3, 'SELF', 'PENDING', NULL, NULL, '2026-07-05', NULL),
    (4, 9, 4, 'SELF', 'VALIDATED', 2, '2026-06-18 11:00:00', '2026-06-18', NULL),
    (4, 13, 3, 'SELF', 'PENDING', NULL, NULL, '2026-06-18', NULL),
    (4, 14, 3, 'SELF', 'PENDING', NULL, NULL, '2026-06-18', NULL),
    (4, 16, 3, 'SELF', 'VALIDATED', 2, '2026-06-18 11:05:00', '2026-06-18', NULL),
    (4, 17, 2, 'SELF', 'PENDING', NULL, NULL, '2026-06-18', NULL),
    (5, 28, 4, 'SELF', 'VALIDATED', 1, '2026-05-22 16:00:00', '2026-05-22', NULL),
    (5, 29, 4, 'SELF', 'VALIDATED', 1, '2026-05-22 16:05:00', '2026-05-22', NULL),
    (5, 30, 3, 'SELF', 'PENDING', NULL, NULL, '2026-05-22', NULL),
    (5, 31, 3, 'SELF', 'PENDING', NULL, NULL, '2026-05-22', NULL),
    (5, 32, 4, 'SELF', 'VALIDATED', 1, '2026-05-22 16:10:00', '2026-05-22', NULL);

INSERT INTO assessments (id, title, description, creator_id, duration_minutes, status) VALUES
    (1, 'Java & Spring Boot Fundamentals', 'Core Java, Spring Boot and JPA knowledge check', NULL, 30, 'ACTIVE');

INSERT INTO assessment_questions (id, assessment_id, question_text, question_type, points, sort_order) VALUES
    (1, 1, 'Which annotation marks a Spring Boot application entry point?', 'SINGLE_CHOICE', 10, 1),
    (2, 1, 'Which HTTP method is normally used to replace an existing resource?', 'SINGLE_CHOICE', 10, 2),
    (3, 1, 'What does JPA stand for?', 'SINGLE_CHOICE', 10, 3),
    (4, 1, 'Which annotation marks the primary key of an entity?', 'SINGLE_CHOICE', 10, 4),
    (5, 1, 'Which annotation triggers validation on a request body?', 'SINGLE_CHOICE', 10, 5);

INSERT INTO question_options (id, question_id, option_text, is_correct, sort_order) VALUES
    (1, 1, '@SpringBootApplication', b'1', 1),
    (2, 1, '@Entity', b'0', 2),
    (3, 1, '@RestController', b'0', 3),
    (4, 1, '@Service', b'0', 4),
    (5, 2, 'PUT', b'1', 1),
    (6, 2, 'GET', b'0', 2),
    (7, 2, 'DELETE', b'0', 3),
    (8, 2, 'PATCH', b'0', 4),
    (9, 3, 'Java Persistence API', b'1', 1),
    (10, 3, 'Java Programming API', b'0', 2),
    (11, 3, 'Java Platform Architecture', b'0', 3),
    (12, 3, 'Java Process API', b'0', 4),
    (13, 4, '@Id', b'1', 1),
    (14, 4, '@Column', b'0', 2),
    (15, 4, '@Table', b'0', 3),
    (16, 4, '@GeneratedValue', b'0', 4),
    (17, 5, '@Valid', b'1', 1),
    (18, 5, '@NotNull', b'0', 2),
    (19, 5, '@Email', b'0', 3),
    (20, 5, '@Size', b'0', 4);

INSERT INTO skill_assessments (skill_id, assessment_id) VALUES
    (1, 1),
    (2, 1);

INSERT INTO employee_assessments (id, employee_id, assessment_id, assigned_date, completed_date, score, status, assessor_type, validation_status, validated_by, validated_at) VALUES
    (1, 1, 1, '2026-09-01', '2026-09-02', 80.00, 'COMPLETED', 'SELF', 'PENDING', NULL, NULL),
    (2, 2, 1, '2026-09-01', '2026-09-02', 100.00, 'COMPLETED', 'SELF', 'VALIDATED', 1, '2026-09-05 12:00:00');

INSERT INTO assessment_responses (employee_assessment_id, question_id, chosen_option_id, text_response, score_earned) VALUES
    (1, 1, 1, NULL, 10),
    (1, 2, 5, NULL, 10),
    (1, 3, 9, NULL, 10),
    (1, 4, 13, NULL, 10),
    (1, 5, 18, NULL, 0),
    (2, 1, 1, NULL, 10),
    (2, 2, 5, NULL, 10),
    (2, 3, 9, NULL, 10),
    (2, 4, 13, NULL, 10),
    (2, 5, 17, NULL, 10);

INSERT INTO projects (id, department_id, name, description, start_date, end_date, status) VALUES
    (1, 1, 'STAFF Platform Backend', 'Employee management and skills intelligence platform', '2026-10-01', '2027-03-31', 'ACTIVE'),
    (2, 2, 'Data Warehouse Modernization', 'Move reporting to a governed warehouse', '2026-09-01', '2027-01-31', 'ACTIVE'),
    (3, 3, 'Cloud Migration', 'Migrate core workloads to AWS', '2026-10-01', '2027-06-30', 'PLANNED');

INSERT INTO project_skills (project_id, skill_id, required_level_id) VALUES
    (1, 1, 3), (1, 2, 3), (1, 9, 3),
    (2, 13, 3), (2, 15, 3),
    (3, 22, 3), (3, 21, 2);

INSERT INTO employee_projects (employee_id, project_id, role_description, allocation_percent, start_date, end_date) VALUES
    (2, 1, 'Senior backend engineer', 100.00, '2026-10-01', '2027-03-31'),
    (4, 2, 'Data analyst', 50.00, '2026-10-01', '2026-12-31'),
    (3, 3, 'DevOps engineer', 100.00, '2026-10-01', '2027-06-30'),
    (5, 1, 'Delivery manager', 50.00, '2026-10-01', '2027-03-31');

INSERT INTO opportunities (id, title, description, type, department_id, job_title_id, status, open_date, close_date) VALUES
    (1, 'Senior Backend Engineer - STAFF', 'Internal mobility role for the STAFF platform', 'ROLE', 1, 2, 'OPEN', '2026-10-01', '2026-12-31'),
    (2, 'Data Analyst - Insights Squad', 'Analytics role supporting delivery insights', 'ROLE', 2, 5, 'OPEN', '2026-10-01', '2026-11-30'),
    (3, 'Cloud Migration Tech Lead', 'Technical lead for the AWS migration programme', 'ROLE', 3, 3, 'OPEN', '2026-10-15', '2027-01-15');

INSERT INTO opportunity_skill_requirements (opportunity_id, skill_id, required_level_id, weight) VALUES
    (1, 1, 3, 1.00), (1, 2, 3, 1.00), (1, 9, 3, 1.00), (1, 12, 2, 0.50),
    (2, 9, 3, 1.00), (2, 13, 3, 1.00), (2, 16, 3, 1.00), (2, 17, 2, 0.50),
    (3, 22, 3, 1.00), (3, 21, 3, 1.00), (3, 37, 2, 0.50), (3, 20, 3, 1.00);

INSERT INTO opportunity_matches (opportunity_id, employee_id, match_score, gaps_count, match_status) VALUES
    (1, 2, 100.00, 0, 'SUGGESTED'),
    (1, 1, 60.00, 1, 'SUGGESTED'),
    (2, 4, 80.00, 1, 'SUGGESTED'),
    (3, 3, 75.00, 1, 'SUGGESTED');

INSERT INTO skill_gap_analyses (employee_id, target_job_title_id, analysis_date, gaps_count, summary) VALUES
    (1, 2, '2026-10-31', 2, 'Needs Spring Boot and SQL at Advanced level for Senior Software Engineer.');

INSERT INTO demand_forecasts (id, name, department_id, horizon_start, horizon_end, status, created_by) VALUES
    (1, 'FY27 Engineering Demand', 1, '2026-10-01', '2027-03-31', 'ACTIVE', NULL);

INSERT INTO forecast_lines (forecast_id, job_title_id, skill_id, period_start, period_end, required_headcount, required_level_id, notes) VALUES
    (1, 1, 1, '2026-10-01', '2026-12-31', 5, 3, 'Backend hiring wave for STAFF'),
    (1, 2, 2, '2027-01-01', '2027-03-31', 3, 3, 'Senior engineers for platform scale'),
    (1, 3, 12, '2027-01-01', '2027-03-31', 1, 4, 'Technical lead for architecture');

INSERT INTO capacity_snapshots (snapshot_date, department_id, job_title_id, headcount, available_hours, allocated_hours, utilization_percent) VALUES
    ('2026-10-31', 1, 1, 3, 480.00, 380.00, 79.17),
    ('2026-10-31', 1, 2, 1, 160.00, 160.00, 100.00),
    ('2026-10-31', 3, 6, 1, 160.00, 160.00, 100.00);

INSERT INTO allocations (employee_id, project_id, opportunity_id, start_date, end_date, allocation_percent, status) VALUES
    (2, 1, NULL, '2026-10-01', '2027-03-31', 100.00, 'ACTIVE'),
    (4, 2, NULL, '2026-10-01', '2026-12-31', 50.00, 'ACTIVE'),
    (3, 3, NULL, '2026-10-01', '2027-06-30', 100.00, 'ACTIVE'),
    (5, 1, NULL, '2026-10-01', '2027-03-31', 50.00, 'PLANNED');

INSERT INTO certifications (id, name, issuing_organization, validity_months) VALUES
    (1, 'AWS Certified Solutions Architect', 'Amazon Web Services', 36),
    (2, 'Spring Professional', 'VMware', 24);

INSERT INTO certification_skills (certification_id, skill_id) VALUES
    (1, 22),
    (2, 2);

INSERT INTO employee_certifications (employee_id, certification_id, issue_date, expiry_date, credential_url) VALUES
    (3, 1, '2025-03-15', '2028-03-15', 'https://example.com/certs/aws-123'),
    (2, 2, '2025-11-01', '2027-11-01', 'https://example.com/certs/spring-456');

INSERT INTO training_courses (id, title, description, provider, duration_hours) VALUES
    (1, 'Spring Boot Advanced', 'Advanced Spring Boot patterns and testing', 'Internal Academy', 24),
    (2, 'AWS Fundamentals', 'Core AWS services and architecture', 'Internal Academy', 16);

INSERT INTO course_skills (course_id, skill_id, target_level_id) VALUES
    (1, 2, 3),
    (2, 22, 2);

INSERT INTO employee_courses (employee_id, course_id, status, completion_date) VALUES
    (1, 1, 'ASSIGNED', NULL),
    (3, 2, 'COMPLETED', '2026-08-20');

INSERT INTO development_plans (id, employee_id, mentor_id, title, start_date, target_date, status) VALUES
    (1, 1, 2, 'Path to Senior Engineer', '2026-10-01', '2027-03-31', 'ACTIVE');

INSERT INTO development_goals (development_plan_id, skill_id, target_level_id, description, status) VALUES
    (1, 2, 3, 'Reach Advanced Spring Boot proficiency', 'OPEN'),
    (1, 12, 2, 'Build architecture fundamentals', 'OPEN');

INSERT INTO feedback_sessions (employee_id, manager_id, session_date, notes, action_items) VALUES
    (1, 2, '2026-09-30', 'Strong delivery on the employee module.', 'Lead the next API design review.');

INSERT INTO peer_reviews (id, reviewer_id, reviewee_id, review_date, overall_feedback) VALUES
    (1, 2, 1, '2026-09-29', 'Reliable engineer with good ownership.');

INSERT INTO peer_review_skills (peer_review_id, skill_id, assessed_level_id, comments) VALUES
    (1, 1, 3, 'Solid Java fundamentals');
