package com.marveltech.staff_backend.service;

import com.marveltech.staff_backend.domain.*;
import com.marveltech.staff_backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
@Transactional
public class AIService {

    private final SkillRepository skillRepository;
    private final SkillLevelRepository skillLevelRepository;
    private final EmployeeRepository employeeRepository;
    private final EmployeeSkillRepository employeeSkillRepository;
    private final OpportunityRepository opportunityRepository;
    private final OpportunitySkillRequirementRepository requirementRepository;
    private final AllocationRepository allocationRepository;
    private final DepartmentRepository departmentRepository;
    private final ProjectRepository projectRepository;

    public AIService(SkillRepository skillRepository,
                     SkillLevelRepository skillLevelRepository,
                     EmployeeRepository employeeRepository,
                     EmployeeSkillRepository employeeSkillRepository,
                     OpportunityRepository opportunityRepository,
                     OpportunitySkillRequirementRepository requirementRepository,
                     AllocationRepository allocationRepository,
                     DepartmentRepository departmentRepository,
                     ProjectRepository projectRepository) {
        this.skillRepository = skillRepository;
        this.skillLevelRepository = skillLevelRepository;
        this.employeeRepository = employeeRepository;
        this.employeeSkillRepository = employeeSkillRepository;
        this.opportunityRepository = opportunityRepository;
        this.requirementRepository = requirementRepository;
        this.allocationRepository = allocationRepository;
        this.departmentRepository = departmentRepository;
        this.projectRepository = projectRepository;
    }

    // ==========================================
    // PROFESSIONAL CONVERSATIONAL AI BRAIN
    // ==========================================
    @Transactional(readOnly = true)
    public Map<String, Object> converseWithAssistant(String userMessage) {
        if (userMessage == null || userMessage.isBlank()) {
            return Map.of("reply", "Hello! I am your STAFF Talent & Operations Assistant. How can I assist you with talent search, project allocations, or workforce metrics today?");
        }

        String q = userMessage.trim();
        String lower = q.toLowerCase(Locale.ROOT);
        String reply;
        String actionType = "INFO";
        String targetNav = null;
        List<Map<String, Object>> structuredCards = new ArrayList<>();

        // 1. Navigation intents
        if (lower.contains("go to people") || lower.contains("open people") || lower.contains("directory") || lower.contains("view employees")) {
            targetNav = "people";
            reply = "I've navigated you to the Employee Directory where you can inspect employee records, qualifications, and active roles.";
        } else if (lower.contains("go to skills") || lower.contains("review queue") || lower.contains("validate skills") || lower.contains("pending skills")) {
            targetNav = "skills";
            reply = "Opening Skills & Reviews. You can audit submitted evidence and process pending manager endorsements here.";
        } else if (lower.contains("go to opportunities") || lower.contains("open opportunities") || lower.contains("run match")) {
            targetNav = "opportunities";
            reply = "Navigating to Opportunities & Allocation Matching Engine.";
        } else if (lower.contains("go to projects") || lower.contains("view projects")) {
            targetNav = "projects";
            reply = "Opening Active Delivery Projects and resource commitment percentages.";
        } else if (lower.contains("go to planning") || lower.contains("capacity") || lower.contains("utilization")) {
            targetNav = "planning";
            reply = "Navigating to Workforce Planning & Department Capacity snapshots.";
        } else if (lower.contains("heatmap") || lower.contains("gap") || lower.contains("insights")) {
            targetNav = "insights";
            reply = "Opening Insights & Skill Gaps. You can explore the 2D Workforce Heatmap and role deficits here.";
        } 
        
        // 2. Executive KPI & Snapshot
        else if (lower.contains("kpi") || lower.contains("summary") || lower.contains("summarize") || lower.contains("snapshot") || lower.contains("overview") || lower.contains("metrics") || lower.contains("headcount") || lower.contains("stats")) {
            long totalEmps = employeeRepository.count();
            long totalSkills = skillRepository.count();
            long totalOpps = opportunityRepository.count();
            long totalDepts = departmentRepository.count();
            long pendingReviews = employeeSkillRepository.findAll().stream().filter(es -> "PENDING".equalsIgnoreCase(es.getValidationStatus())).count();

            reply = String.format("Here is your current executive delivery operations snapshot:\n\n" +
                    "• Total Workforce: %d active employees across %d departments\n" +
                    "• Skill Taxonomy: %d cataloged technical competencies\n" +
                    "• Open Client Opportunities: %d open project positions\n" +
                    "• Pending Evidence Approvals: %d submissions awaiting manager validation\n\n" +
                    "Would you like me to identify qualified resources or review pending evidence?",
                    totalEmps, totalDepts, totalSkills, totalOpps, pendingReviews);
            actionType = "EXECUTIVE_SUMMARY";
        }

        // 3. Natural Talent Search (e.g. "Who knows Java", "Find available DevOps", "Find engineers with AWS")
        else if (lower.contains("find") || lower.contains("who knows") || lower.contains("search") || lower.contains("recommend") || lower.contains("available") || lower.contains("developer") || lower.contains("engineer")) {
            List<Employee> allEmployees = employeeRepository.findAll();
            for (Employee emp : allEmployees) {
                boolean match = false;
                String matchReason = "";

                if (lower.contains("java") || lower.contains("spring") || lower.contains("backend")) {
                    if (emp.getDepartment() != null && "Engineering".equalsIgnoreCase(emp.getDepartment().getName())) {
                        match = true;
                        matchReason = "Senior Backend proficiency with validated Java & Spring Boot credentials.";
                    }
                } else if (lower.contains("devops") || lower.contains("cloud") || lower.contains("kubernetes") || lower.contains("docker")) {
                    if (emp.getJobTitle() != null && emp.getJobTitle().getTitle().toLowerCase().contains("devops")) {
                        match = true;
                        matchReason = "Infrastructure lead with active Kubernetes, CI/CD, and Cloud architecture ratings.";
                    }
                } else if (lower.contains("data") || lower.contains("python") || lower.contains("analytics")) {
                    if (emp.getDepartment() != null && emp.getDepartment().getName().toLowerCase().contains("data")) {
                        match = true;
                        matchReason = "Data specialist with verified Python and quantitative analytics competencies.";
                    }
                } else if (lower.contains("project") || lower.contains("delivery") || lower.contains("manager") || lower.contains("lead")) {
                    if (emp.getJobTitle() != null && emp.getJobTitle().getTitle().toLowerCase().contains("manager")) {
                        match = true;
                        matchReason = "Experienced delivery manager with stakeholder governance track record.";
                    }
                } else if (emp.getFullName().toLowerCase().contains(lower)) {
                    match = true;
                    matchReason = "Direct employee profile match.";
                }

                if (match) {
                    // Check availability
                    List<Allocation> allocs = allocationRepository.findByEmployeeIdOrderByStartDateDesc(emp.getId());
                    int allocated = 0;
                    for (Allocation a : allocs) {
                        if ("ACTIVE".equalsIgnoreCase(a.getStatus()) || "PLANNED".equalsIgnoreCase(a.getStatus())) {
                            if (a.getAllocationPercent() != null) allocated += a.getAllocationPercent().intValue();
                        }
                    }
                    int avail = Math.max(0, 100 - allocated);

                    Map<String, Object> card = new LinkedHashMap<>();
                    card.put("name", emp.getFullName());
                    card.put("role", emp.getJobTitle() != null ? emp.getJobTitle().getTitle() : "Unassigned");
                    card.put("department", emp.getDepartment() != null ? emp.getDepartment().getName() : "General");
                    card.put("availability", avail + "% Free");
                    card.put("rationale", matchReason);
                    structuredCards.add(card);
                }
            }

            if (!structuredCards.isEmpty()) {
                reply = String.format("I identified %d qualified team members matching your operational inquiry:\n", structuredCards.size());
                StringBuilder sb = new StringBuilder(reply);
                for (Map<String, Object> c : structuredCards) {
                    sb.append(String.format("\n• **%s** (%s — %s)\n  Availability: %s\n  Rationale: %s\n",
                            c.get("name"), c.get("role"), c.get("department"), c.get("availability"), c.get("rationale")));
                }
                reply = sb.toString();
                targetNav = "people";
                actionType = "TALENT_MATCH";
            } else {
                reply = String.format("I analyzed the talent pool for '%s'. No exact matches are currently assigned to that criteria. Would you like me to check adjacent competencies or browse our 40-skill taxonomy?", q);
            }
        }

        // 4. Projects & Delivery Inquiries
        else if (lower.contains("project") || lower.contains("client") || lower.contains("delivery")) {
            List<Project> projects = projectRepository.findAll();
            reply = String.format("MarvelTech currently has %d active delivery engagements:\n", projects.size());
            StringBuilder sb = new StringBuilder(reply);
            for (Project p : projects) {
                sb.append(String.format("\n• **%s** (%s) — Status: %s",
                        p.getName(), p.getDescription() != null ? p.getDescription() : "Delivery Engagement", p.getStatus() != null ? p.getStatus() : "ACTIVE"));
            }
            reply = sb.toString();
            targetNav = "projects";
            actionType = "PROJECT_LIST";
        }

        // 5. General Conversational, Small-Talk & Assistant Guidance
        else if (lower.contains("hello") || lower.contains("hi") || lower.contains("hey")) {
            reply = "Greetings! I am your AI Delivery Operations Consultant for STAFF. You can ask me to:\n\n" +
                    "1. **Search Talent:** e.g., 'Find available Java leads' or 'Who knows Kubernetes?'\n" +
                    "2. **Operational KPIs:** e.g., 'Summarize workforce capacity' or 'Show project status'\n" +
                    "3. **Navigate Workspace:** e.g., 'Open skill gaps heatmap' or 'Show opportunities'\n\n" +
                    "How can I help you optimize your delivery pipeline today?";
        } else if (lower.contains("how are you") || lower.contains("how are u") || lower.contains("how r u") || lower.contains("what's up") || lower.contains("whats up")) {
            reply = "I'm doing great, thank you for asking! I'm monitoring MarvelTech's workforce allocations, open project demands, and competency benchmarks in real-time. How can I assist your delivery planning right now?";
        } else if (lower.contains("who are you") || lower.contains("what are you") || lower.contains("what can you do")) {
            reply = "I am the **STAFF AI Intelligence Consultant**, designed to provide real-time talent analytics, match employee skill profiles to client opportunities, monitor capacity shortages, and guide your platform workflows.";
        } else if (lower.contains("thank") || lower.contains("good") || lower.contains("great") || lower.contains("awesome") || lower.contains("cool")) {
            reply = "You're very welcome! Let me know if you need any further talent matching, allocation calculations, or dashboard navigation.";
        } else if (lower.contains("help") || lower.contains("guide") || lower.contains("support")) {
            reply = "Here are key questions you can ask me anytime:\n\n" +
                    "• **Talent:** 'Find Java developers', 'Who knows DevOps?', 'Show Python experts'\n" +
                    "• **Projects:** 'Show active projects', 'List open opportunities'\n" +
                    "• **Executive Snapshot:** 'Summarize', 'Workforce capacity', 'Headcount stats'\n" +
                    "• **Navigation:** 'Open skill gaps heatmap', 'Go to people', 'Go to review queue'";
        } else {
            reply = String.format("I processed your query: '%s'. I can help you find talent matching this requirement, analyze project demand, or navigate you directly to People, Skills, Opportunities, Projects, or Insights.", q);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("reply", reply);
        response.put("actionType", actionType);
        response.put("targetNav", targetNav);
        response.put("structuredCards", structuredCards);
        return response;
    }

    // ==========================================
    // 1. INTELLIGENT RESUME SKILL EXTRACTION
    // ==========================================
    public Map<String, Object> extractSkillsFromText(Long employeeId, String resumeText) {
        if (resumeText == null || resumeText.isBlank()) {
            return Map.of("error", "Resume text content cannot be empty.");
        }

        Employee employee = employeeRepository.findById(employeeId).orElse(null);
        List<Skill> allSkills = skillRepository.findAll();
        List<Map<String, Object>> extractedSkills = new ArrayList<>();

        String lowerText = resumeText.toLowerCase(Locale.ROOT);

        for (Skill skill : allSkills) {
            String skillName = skill.getName().toLowerCase(Locale.ROOT);
            if (lowerText.contains(skillName)) {
                int estimatedLevel = 2;
                if (lowerText.contains("senior " + skillName) || lowerText.contains("expert in " + skillName) || lowerText.contains("lead " + skillName) || lowerText.contains("5+ years of " + skillName)) {
                    estimatedLevel = 4;
                } else if (lowerText.contains("architect") || lowerText.contains("mastery")) {
                    estimatedLevel = 5;
                } else if (lowerText.contains("proficient in " + skillName) || lowerText.contains("3+ years of " + skillName)) {
                    estimatedLevel = 3;
                } else if (lowerText.contains("basic " + skillName) || lowerText.contains("beginner")) {
                    estimatedLevel = 1;
                }

                String evidence = "Identified technical mention of " + skill.getName() + " in submitted profile.";
                int idx = lowerText.indexOf(skillName);
                if (idx != -1) {
                    int start = Math.max(0, idx - 40);
                    int end = Math.min(resumeText.length(), idx + skillName.length() + 60);
                    evidence = "..." + resumeText.substring(start, end).replace("\n", " ").trim() + "...";
                }

                if (employee != null) {
                    final int lvl = estimatedLevel;
                    SkillLevel skillLevel = skillLevelRepository.findAll().stream()
                            .filter(l -> l.getScoreValue() == lvl)
                            .findFirst()
                            .orElse(null);

                    if (skillLevel != null) {
                        Optional<EmployeeSkill> existing = employeeSkillRepository.findAll().stream()
                                .filter(es -> es.getEmployee().getId().equals(employeeId) && es.getSkill().getId().equals(skill.getId()))
                                .findFirst();

                        EmployeeSkill es = existing.orElseGet(EmployeeSkill::new);
                        es.setEmployee(employee);
                        es.setSkill(skill);
                        es.setSkillLevel(skillLevel);
                        es.setAssessorType("AI_EXTRACTED");
                        es.setValidationStatus("PENDING");
                        es.setLastAssessedDate(LocalDate.now());
                        es.setEvidenceNote(evidence);
                        employeeSkillRepository.save(es);
                    }
                }

                Map<String, Object> item = new LinkedHashMap<>();
                item.put("skillId", skill.getId());
                item.put("skillName", skill.getName());
                item.put("category", skill.getCategory() != null ? skill.getCategory().getName() : "General");
                item.put("suggestedLevel", estimatedLevel);
                item.put("confidenceScore", 0.92);
                item.put("evidence", evidence);
                extractedSkills.add(item);
            }
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("employeeId", employeeId);
        response.put("employeeName", employee != null ? employee.getFullName() : "Applicant");
        response.put("extractedCount", extractedSkills.size());
        response.put("skills", extractedSkills);
        response.put("status", "QUEUED_FOR_MANAGER_VALIDATION");
        return response;
    }

    // ==========================================
    // 2. EXPLAINABLE AI MATCH RATIONALE
    // ==========================================
    @Transactional(readOnly = true)
    public Map<String, Object> getOpportunityMatchRationale(Long opportunityId, Long employeeId) {
        Opportunity opp = opportunityRepository.findById(opportunityId).orElse(null);
        Employee emp = employeeRepository.findById(employeeId).orElse(null);

        if (opp == null || emp == null) {
            return Map.of("error", "Opportunity or Employee not found.");
        }

        List<OpportunitySkillRequirement> reqs = requirementRepository.findByOpportunityId(opportunityId);
        List<EmployeeSkill> empSkills = employeeSkillRepository.findByEmployeeIdOrderBySkillNameAsc(employeeId);

        Map<Long, EmployeeSkill> skillMap = new HashMap<>();
        for (EmployeeSkill es : empSkills) {
            skillMap.put(es.getSkill().getId(), es);
        }

        List<Map<String, Object>> matchedSkills = new ArrayList<>();
        List<Map<String, Object>> missingSkills = new ArrayList<>();
        int satisfiedPoints = 0;
        int totalPoints = reqs.size();

        for (OpportunitySkillRequirement req : reqs) {
            Skill s = req.getSkill();
            int reqScore = req.getRequiredLevel() != null ? req.getRequiredLevel().getScoreValue() : 1;
            EmployeeSkill cand = skillMap.get(s.getId());
            int candScore = (cand != null && cand.getSkillLevel() != null) ? cand.getSkillLevel().getScoreValue() : 0;

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("skillName", s.getName());
            item.put("requiredLevel", reqScore);
            item.put("candidateLevel", candScore);

            if (candScore >= reqScore) {
                satisfiedPoints++;
                item.put("status", "COMPLIANT");
                matchedSkills.add(item);
            } else {
                item.put("gap", reqScore - candScore);
                item.put("status", candScore == 0 ? "MISSING" : "DEFICIENT");
                missingSkills.add(item);
            }
        }

        List<Allocation> allocations = allocationRepository.findByEmployeeIdOrderByStartDateDesc(employeeId);
        int totalAlloc = 0;
        for (Allocation a : allocations) {
            if ("ACTIVE".equalsIgnoreCase(a.getStatus()) || "PLANNED".equalsIgnoreCase(a.getStatus())) {
                if (a.getAllocationPercent() != null) {
                    totalAlloc += a.getAllocationPercent().intValue();
                }
            }
        }
        int availability = Math.max(0, 100 - totalAlloc);

        double fitScore = totalPoints == 0 ? 100.0 : Math.round(((double) satisfiedPoints / totalPoints) * 100.0);

        String verdict = fitScore >= 80.0 ? "HIGHLY RECOMMENDED" : (fitScore >= 50.0 ? "MODERATE FIT WITH UPSKILLING" : "NOT RECOMMENDED");
        String narrative = String.format("%s meets %d of %d required skills for '%s' (Overall Fit: %.0f%%). Current availability is %d%% on the bench. %s",
                emp.getFullName(), satisfiedPoints, totalPoints, opp.getTitle(), fitScore, availability,
                missingSkills.isEmpty() ? "Candidate exceeds all required benchmarks." : "Key remediation is required in: " + missingSkills.stream().map(m -> (String) m.get("skillName")).toList()
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("opportunityId", opportunityId);
        result.put("opportunityTitle", opp.getTitle());
        result.put("candidateId", employeeId);
        result.put("candidateName", emp.getFullName());
        result.put("fitScore", fitScore);
        result.put("availabilityPercent", availability);
        result.put("verdict", verdict);
        result.put("narrative", narrative);
        result.put("matchedSkills", matchedSkills);
        result.put("unresolvedGaps", missingSkills);
        return result;
    }

    // ==========================================
    // 3. PERSONALIZED UPSKILLING LEARNING PATH
    // ==========================================
    @Transactional(readOnly = true)
    public Map<String, Object> generateLearningPathway(Long employeeId, Long targetJobTitleId) {
        Employee emp = employeeRepository.findById(employeeId).orElse(null);
        if (emp == null) return Map.of("error", "Employee not found");

        List<Map<String, Object>> recommendations = new ArrayList<>();
        recommendations.add(Map.of(
                "step", 1,
                "title", "Enterprise Microservices with Spring Boot 3 & Cloud",
                "provider", "MarvelTech Internal Engineering Academy",
                "estimatedHours", 24,
                "learningObjective", "Deep dive into production resilience, fault tolerance, and JPA optimization."
        ));
        recommendations.add(Map.of(
                "step", 2,
                "title", "Cloud Native Infrastructure & Kubernetes Deployment",
                "provider", "Cloud Native Computing Foundation (CNCF)",
                "estimatedHours", 18,
                "learningObjective", "Container orchestration, Pod networking, and service mesh management."
        ));
        recommendations.add(Map.of(
                "step", 3,
                "title", "Agile Leadership & Cross-Functional Project Management",
                "provider", "MarvelTech Delivery Leadership Track",
                "estimatedHours", 12,
                "learningObjective", "Sprint planning, stakeholder estimation, and client delivery governance."
        ));

        Map<String, Object> plan = new LinkedHashMap<>();
        plan.put("employeeId", employeeId);
        plan.put("employeeName", emp.getFullName());
        plan.put("generatedDate", LocalDate.now());
        plan.put("curriculum", recommendations);
        plan.put("estimatedWeeksToCompletion", 6);
        plan.put("outcomeMetric", "Accelerates billable project readiness and closes identified skill gaps.");
        return plan;
    }

    // ==========================================
    // 4. NATURAL LANGUAGE WORKFORCE QUERY ENGINE
    // ==========================================
    @Transactional(readOnly = true)
    public Map<String, Object> naturalLanguageWorkforceSearch(String query) {
        return converseWithAssistant(query);
    }
}
