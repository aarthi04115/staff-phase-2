(() => {
    "use strict";

    const $ = (id) => document.getElementById(id);
    const node = (tag, className = "", text = null) => {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== null && text !== undefined) el.textContent = String(text);
        return el;
    };
    const numberFormat = new Intl.NumberFormat();
    const dateToday = () => {
        const date = new Date();
        return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    };
    const state = {
        view: "overview", departments: [], jobTitles: [], categories: [], levels: [], skills: [],
        employeeOptions: [], peoplePage: 0, peopleTotal: 0, selectedOpportunity: null, selectedProject: null,
        selectedAssessment: "", matrixPage: 0, matrixTotal: 0, gapsPage: 0, gapsTotal: 0,
        searchTimer: null, refreshBusy: false, catalogsLoaded: false, questionSequence: 0,
        currentUser: null, employeeDashboardId: null, employeeSkills: [], projectSelectionSequence: 0, chatBusy: false, chatContext: null
    };
    const viewTitles = {
        "employee-home": "My dashboard", overview: "Overview", people: "People", skills: "Skills & reviews", learning: "Learning",
        opportunities: "Opportunities", projects: "Projects", planning: "Planning & capacity",
        organization: "Organization & taxonomy", insights: "Insights & gaps"
    };

    async function api(path, options = {}) {
        const headers = { Accept: "application/json", ...(options.headers || {}) };
        const init = { method: options.method || "GET", credentials: "same-origin", headers };
        if (options.body !== undefined) {
            headers["Content-Type"] = "application/json";
            init.body = JSON.stringify(options.body);
        }
        let response;
        const attempts = init.method === "GET" ? 3 : 1;
        for (let attempt = 0; attempt < attempts; attempt += 1) {
            try {
                response = await fetch(path, init);
                break;
            } catch {
                if (attempt + 1 < attempts) {
                    await new Promise((resolve) => window.setTimeout(resolve, 300 * (attempt + 1)));
                    continue;
                }
                const error = new Error(`STAFF connection was interrupted at ${window.location.origin}. Check that the server is running, then refresh and retry.`);
                error.name = "StaffConnectionError";
                throw error;
            }
        }
        const raw = response.status === 204 ? "" : await response.text();
        let data = null;
        if (raw) {
            try { data = JSON.parse(raw); }
            catch { data = raw; }
        }
        if (!response.ok) {
            const message = data && typeof data === "object"
                ? (data.message || data.error || data.detail || `Request failed (${response.status})`)
                : (String(data || "").trim() || `Request failed (${response.status})`);
            throw new Error(response.status === 401 ? "Sign in to STAFF to continue." : response.status === 403 ? "Your current role does not have access to this action." : message);
        }
        return data;
    }

    function toast(message, kind = "success") {
        const item = node("div", "toast" + (kind === "error" ? " toast-error" : kind === "info" ? " toast-info" : ""), message);
        $("toastRoot").append(item);
        window.setTimeout(() => item.remove(), 4400);
    }

    function hasManagerAccess() {
        const roles = asList(state.currentUser?.roles);
        return roles.includes("ROLE_ADMIN") || roles.includes("ROLE_MANAGER");
    }

    function setChatOpen(open) {
        const panel = $("chatPanel");
        panel.hidden = !open;
        $("chatLauncher").setAttribute("aria-expanded", String(open));
        if (open) window.setTimeout(() => $("chatInput").focus(), 0);
    }

    function renderChatPrompts() {
        const prompts = hasManagerAccess()
            ? ["What does STAFF do?", "How do I add an employee?", "Summarize workforce", "How do I find an employee by name?", "List projects", "Show opportunity matches", "How do I analyze skill gaps?", "How do I review skills?", "List forecasts", "Download the report"]
            : ["What does STAFF do?", "My project commitments", "Show my skills", "My assessments", "How do I update my skills?", "How do I submit an assessment?", "Help"];
        const container = $("chatPrompts");
        container.replaceChildren();
        prompts.forEach((prompt) => {
            const chip = node("button", "chat-prompt", prompt);
            chip.type = "button";
            chip.dataset.chatPrompt = prompt;
            container.append(chip);
        });
    }

    function appendChatMessage(role, text, action = null) {
        const messages = $("chatMessages");
        const message = node("div", `chat-message chat-message-${role}`);
        const bubble = node("div", "chat-bubble", text);
        message.append(bubble);
        if (action) {
            const actionWrap = node("div", "chat-message-actions");
            const actionButton = node("button", "chat-action", action.label);
            actionButton.type = "button";
            actionButton.dataset.chatView = action.view;
            actionWrap.append(actionButton);
            message.append(actionWrap);
        }
        messages.append(message);
        while (messages.children.length > 61) messages.children[1]?.remove();
        messages.scrollTop = messages.scrollHeight;
        return { message, bubble };
    }

    function chatResponse(text, view = null, label = null) {
        return { text, action: view ? { view, label: label || `Open ${viewTitles[view] || view}` } : null };
    }

    function formatChatList(items, renderItem, emptyMessage, limit = 8) {
        if (!items.length) return emptyMessage;
        const lines = items.slice(0, limit).map((item) => `• ${renderItem(item)}`);
        if (items.length > limit) lines.push(`• And ${items.length - limit} more`);
        return lines.join("\n");
    }

    async function answerStaffAssistant(rawQuestion) {
        const question = rawQuestion.trim();
        let lower = question.toLocaleLowerCase().replace(/[’]/g, "'").replace(/\s+/g, " ").replace(/[?!.]+$/, "").trim();
        const managerAccess = hasManagerAccess();
        const employeeOnly = asList(state.currentUser?.roles).includes("ROLE_EMPLOYEE") && !managerAccess;
        const ownEmployeeId = Number(state.currentUser?.employee?.id || 0);
        const isFollowUp = /^(and\b|what about\b|who (?:else|is|are)\b|show (?:me )?(?:them|it|those|their|the team|the members|matches|candidates)|tell me more|what skills does it|how many members)/.test(lower)
            || /\b(it|that project|that role|their matches|their skills|their team|its team|its skills)\b/.test(lower);
        if (isFollowUp && state.chatContext?.name) lower += ` ${state.chatContext.name} ${state.chatContext.kind}`;

        if (/^(hi|hello|hey|good morning|good afternoon|good evening)( there)?[!. ]*$/.test(lower)) {
            return chatResponse(`Hello${state.currentUser?.username ? `, ${state.currentUser.username}` : ""}! Ask me about your skills, education, assessments, project commitments, or how to use STAFF.`);
        }
        if (/^(thanks|thank you|thx|bye|goodbye)$/.test(lower)) return chatResponse(/\b(bye|goodbye)\b/.test(lower) ? "Goodbye! Come back whenever you need help with STAFF." : "You're welcome. Let me know what else you'd like to find in STAFF.");
        if (/\b(who am i|my role|my department|my profile|where do i work)\b/.test(lower)) {
            const person = state.currentUser?.employee;
            if (person) return chatResponse(`${person.firstName || ""} ${person.lastName || ""} · ${person.jobTitle || "Role not set"} · ${person.departmentName || "No department"}.`, "employee-home", "Open my dashboard");
            return chatResponse(`You're signed in as ${state.currentUser?.username || "a STAFF user"}. Your login isn't linked to an employee profile. An administrator can link it to enable employee self-service.`);
        }
        if (/\b(what is staff|about staff|what does staff do|how does staff work|how staff works|what is this app|what does this app do|how does this app work|what is this project|what is this application|what is this system)\b/.test(lower)) {
            return chatResponse("STAFF is a workforce skills and project-allocation platform. It brings employee profiles, skill evidence and reviews, assessments, internal opportunities and matching, skill-gap analysis, project teams, forecasts, capacity and reports into one dashboard.", managerAccess ? "overview" : "employee-home", managerAccess ? "Open overview" : "Open my dashboard");
        }
        if (/\b(employee dashboard|employee self service|my dashboard|employee profile)\b/.test(lower)) {
            if (employeeOnly) return chatResponse("My dashboard brings together your profile, education, skill evidence, assigned assessments, project commitments, and current role skill focus. Use Add education or Add evidence to update your profile.", "employee-home", "Open my dashboard");
            return chatResponse("The employee dashboard shows an employee's profile, education, skills, assessments, project commitments, and role skill focus. Choose an employee in the dashboard preview to inspect it.", "employee-home", "Open employee dashboard");
        }
        if (/\b(add|record|update|edit).{0,30}\b(education|degree|qualification|graduation)\b|\b(education|degree|qualification).{0,30}\b(add|record|update|edit)\b/.test(lower)) {
            if (employeeOnly) return chatResponse("Open My dashboard and choose Add education in the My education card. Enter the degree or qualification and institution; specialization and graduation year are optional. You can edit or delete each record later.", "employee-home", "Open my dashboard");
            return chatResponse("Employees can manage multiple education records from the My education card on their dashboard. Managers can preview the records there; employees can add, edit, or delete their own qualifications.", "employee-home", "Open employee dashboard");
        }
        if (/^(help|what can you do|what can i ask|what questions can i ask|what can you help(?: me)?(?: with)?|how do you work|what do you know|how can you help(?: me)?|can you help(?: me)?|tell me what i can ask)$/.test(lower)) {
            const topics = managerAccess
                ? "Ask me to find an employee by ID or name; summarize workforce totals; list a project or opportunity; inspect a project team; show candidate matches; list forecasts or allocations; explain skill gaps; review skills; or guide you through adding employees, projects, assessments, forecasts, and taxonomy."
                : "Ask about your project commitments, education, current skills, assessments, how to update your profile, or where to find a STAFF feature. I only use information your account can access.";
            return chatResponse(`${topics}\nI can answer questions about STAFF. I don't make changes to records, and I don't have general internet or open-domain AI access.`);
        }
        if (/\b(refresh|reload|fetch error|failed to fetch|connection (?:error|issue)|not loading|isn't loading|is not loading|server (?:down|running))\b/.test(lower)) {
            return chatResponse("STAFF reads live data from the backend. First use Refresh in the top bar. If the page still says it cannot connect, check that the server window is running and reopen http://localhost:8082/api/dashboard/view.", managerAccess ? "overview" : "employee-home", managerAccess ? "Open overview" : "Open my dashboard");
        }
        if (/\b(permission|forbidden|no access|can't see|cannot see|not authorized|403|why can't i access)\b/.test(lower)) {
            return chatResponse(employeeOnly ? "Your account has employee access, so organization-wide people, skills reviews, projects, opportunities, planning, taxonomy, and reports are hidden. You can access your profile and education, your skills and assessments, and your own project commitments." : "STAFF controls the available pages and data by account role. Admins and managers can use organization-wide workforce tools; employees see self-service pages. If this access looks wrong, ask your STAFF administrator to check the account role.");
        }
        if (/\b(reports?|pdf|download|export)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Downloading organization reports requires manager or administrator access.");
            return chatResponse("Use Download report in the top-right of the dashboard to download the current workforce PDF report. It includes the dashboard's workforce, skills, mobility, and planning summary.", "overview", "Open overview");
        }
        if (/\b(what does (?:a )?skill gap mean|meaning of (?:a )?skill gap|what is (?:a )?skill gap|what does (?:the )?fit score mean|what is (?:the )?match score|how is (?:the )?match score calculated|what is opportunity matching)\b/.test(lower)) {
            if (/\b(gap)\b/.test(lower)) return chatResponse("A skill gap is the difference between an employee's current evidence score and the level required for a target role. STAFF shows the current score, required score, and difference for each skill. Use Individual skill-gap analysis to calculate it for a person and role.", managerAccess ? "opportunities" : "employee-home", managerAccess ? "Open skill-gap analysis" : "Open my dashboard");
            return chatResponse("Opportunity matching compares employee skill evidence with the role's required skills. STAFF shows a fit percentage, remaining skill gaps, and a suggested decision. Open an opportunity and choose Run match to refresh its candidates.", managerAccess ? "opportunities" : "employee-home", managerAccess ? "Open opportunities" : "Open my dashboard");
        }
        if (/\b(skill\s*gap|gaps analysis|analy[sz]e gaps|analy[sz]e skill|gap analysis)\b/.test(lower)) {
            if (employeeOnly) return chatResponse("Your personal dashboard shows your current skills and growth information. Open it to review your profile and learning.", "employee-home", "Open my dashboard");
            return chatResponse("To run an analysis, open Opportunities and use Individual skill-gap analysis: choose an employee, choose a target role, then select Analyze gaps. The comparison shows current score, required score, and the size of each gap.", "opportunities", "Open skill-gap analysis");
        }
        if (/\b(add|create|new)\b/.test(lower) && /\b(employee|person|staff member)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Adding employee records requires manager or administrator access.");
            return chatResponse("Open People and choose Add employee. Enter the employee's profile, department, job title, manager, and status, then save.", "people", "Open people");
        }
        if (employeeOnly && ownEmployeeId && /\b(show|list|what|view|my)\b/.test(lower) && /\b(my|your)\b/.test(lower) && /\b(skills?|skill evidence|evidence)\b/.test(lower)) {
            const skills = asList(await api(`/api/employees/${ownEmployeeId}/skills`));
            const answer = formatChatList(skills, (item) => `${item.skillName} · ${item.levelName || "level not set"} · ${item.validationStatus || "not reviewed"}`, "You don't have skill evidence recorded yet. Use Add evidence on My dashboard to add a skill.", 8);
            return chatResponse(answer, "employee-home", "Open my dashboard");
        }
        if (/\b(add evidence|submit skill evidence|update my skills|record (?:a )?skill|add (?:my |a )?skill|how (?:do i|can i) (?:add|record|update).*\bskills?\b|how (?:do i|can i) submit.*skill evidence)\b/.test(lower) && !/\b(review|validate|approve|reject|pending)\b/.test(lower)) {
            if (employeeOnly) return chatResponse("Open My dashboard and choose Add evidence in the My skills card. Select a skill and proficiency level, then include a short note showing your evidence. It will appear as pending until reviewed.", "employee-home", "Open my dashboard");
            return chatResponse("To add or update an employee's skill evidence, open their dashboard from People or the employee dashboard preview, then use Add evidence. New evidence can be reviewed from Skills & reviews.", "people", "Open people");
        }
        if (/\b(review|validate|approve|reject|pending)\b/.test(lower) && /\b(skill|evidence|skills)\b/.test(lower) && !/\b(matrix|coverage|top|common)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Skill evidence reviews require manager or administrator access.");
            if (/\b(how|where|process|review)\b/.test(lower) && !/\b(show|list|count|pending queue|how many)\b/.test(lower)) return chatResponse("Open Skills & reviews and find the evidence in Pending skill reviews. Check the employee, skill, level, and evidence note; then choose Validate or Reject. The current demo API asks for a reviewer employee ID.", "skills", "Open skills & reviews");
            const pending = asList(await api("/api/employee-skills/pending"));
            const answer = formatChatList(pending, (item) => `${item.employeeName} · ${item.skillName} at ${item.levelName || "level not set"}${item.evidenceNote ? ` · ${item.evidenceNote}` : ""}`, "There are no pending skill reviews.", 6);
            return chatResponse(answer, "skills", "Open skills & reviews");
        }
        if (/\b(skill matrix|top skills|most common skills|skill coverage|workforce skills|skills summary)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Organization-wide skill coverage is available to managers. Your own skill evidence is on My dashboard.", "employee-home", "Open my dashboard");
            const summary = asList(await api("/api/dashboard/skill-summary"));
            const answer = formatChatList(summary, (item) => `${item.skill_name || item.skillName} · ${item.employee_count ?? item.employeeCount} people · ${item.average_proficiency ?? item.averageProficiency ?? "—"}/5 average · ${item.coverage_percent ?? item.coveragePercent ?? "—"}% coverage`, "There is no skill coverage data yet.", 8);
            return chatResponse(answer, /\bmatrix\b/.test(lower) ? "insights" : "skills", /\bmatrix\b/.test(lower) ? "Open skill matrix" : "Open skills");
        }
        if (/\b(certification|certifications|training course|training courses|development plan|development plans|peer review|peer reviews|feedback session|company settings|user administration|role administration)\b/.test(lower)) {
            return chatResponse("Those features are not exposed as working STAFF workflows yet. The current dashboard/API covers employee records, skills and reviews, assessments, opportunities and matching, projects, forecasts, capacity, and reports. The Organization & taxonomy page lists other database models that do not have UI/API workflows.", "organization", "View platform feature coverage");
        }
        if (/\b(department|job title|job titles|taxonomy|skill catalog|proficiency level|job requirement|job requirements)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Organization and taxonomy settings require manager or administrator access.");
            return chatResponse("Open Organization & taxonomy to manage departments, job titles, skills, categories, proficiency levels, and role requirements. Use the relevant section's add button, and use Job requirements to set the minimum skill level for a role.", "organization", "Open organization settings");
        }
        if (managerAccess && /\b(assessment|assessments|quiz|test)\b/.test(lower) && /\b(pending|review|how many|count|completed)\b/.test(lower)) {
            const summary = await api("/api/dashboard/summary");
            return chatResponse(`There are ${numberFormat.format(Number(summary.pendingAssessmentValidations || 0))} completed assessment result(s) awaiting review. Open Learning & assessments to inspect and validate them.`, "learning", "Open learning");
        }
        if (/\b(assessment|assessments|quiz|quizzes|test|tests|exam|exams)\b/.test(lower) && /\b(create|make|build|write|author|assign|send|submit|take|complete|result|score|review|how|my)\b/.test(lower)) {
            if (employeeOnly && ownEmployeeId && /\b(my|assigned|take|submit|complete|result|score)\b/.test(lower)) {
                const assignments = asList(await api(`/api/employees/${ownEmployeeId}/assessments`));
                const answer = formatChatList(assignments, (item) => `${item.assessmentTitle} · ${item.status || "Assigned"}${item.score != null ? ` · score ${item.score}` : ""}${item.completedDate ? ` · completed ${formatDate(item.completedDate)}` : ""}`, "You don't have any assessments assigned right now.", 6);
                if (/\b(how|submit|take|complete)\b/.test(lower)) return chatResponse(`${answer}\nTo take one, open My dashboard, find My assessments, and choose Start or Continue. Submit your answers when finished.`, "employee-home", "Open my assessments");
                return chatResponse(answer, "employee-home", "Open my assessments");
            }
            if (!managerAccess) return chatResponse("Your assigned assessments are shown on My dashboard. Open an assessment there to continue and submit your answers.", "employee-home", "Open my dashboard");
            const instruction = /\b(assign|send)\b/.test(lower)
                ? "In Learning & assessments, choose Assign on an assessment and select the employee."
                : /\b(create|make|build|write|author|new)\b/.test(lower)
                    ? "In Learning & assessments, choose Create assessment, add the question set and choices, then save it to the library. You can assign it afterward."
                    : "Employees open My dashboard, find My assessments, choose Start or Continue, then submit their answers. Managers review completed results from Learning & assessments. The demo API uses a reviewer employee ID for validation.";
            return chatResponse(instruction, "learning", "Open learning");
        }
        if (/\b(find|search|lookup|look up|where is|open|go to|navigate to)\b/.test(lower) && /\b(people|employees|skills|reviews|learning|assessments|opportunit\w*|projects|planning|forecast\w*|capacity|organization|taxonomy|insights|gaps|dashboard|home)\b/.test(lower)) {
            const view = /\b(people|employees)\b/.test(lower) ? "people"
                : /\b(skills|reviews)\b/.test(lower) ? "skills"
                    : /\b(learning|assessments)\b/.test(lower) ? "learning"
                        : /\b(opportunit\w*|gaps)\b/.test(lower) ? "opportunities"
                            : /\bprojects\b/.test(lower) ? "projects"
                                : /\b(planning|forecast\w*|capacity)\b/.test(lower) ? "planning"
                                    : /\b(organization|taxonomy)\b/.test(lower) ? "organization"
                                        : /\binsights\b/.test(lower) ? "insights"
                                            : /\b(employee dashboard|employee profile)\b/.test(lower) ? "employee-home"
                                                : employeeOnly ? "employee-home" : "overview";
            return chatResponse(`You can open ${viewTitles[view]} from the left navigation.`, view, `Open ${viewTitles[view]}`);
        }
        if (/\b(create|add|new)\b/.test(lower) && /\b(project|opportunit|role)\w*\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Creating projects and internal opportunities requires manager access.");
            const isProject = /\b(project)\b/.test(lower);
            return chatResponse(isProject ? "Open Projects, then choose Create project. Add its department, dates, required skills, and team members." : "Open Opportunities, then choose Create opportunity. Add the role details and required skills; you can run matching after it is saved.", isProject ? "projects" : "opportunities", isProject ? "Open projects" : "Open opportunities");
        }
        if (/\b(create|add|new|how|where|generate)\b/.test(lower) && /\b(forecast|allocation|capacity)\w*\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Forecasts, capacity planning, and employee allocations require manager or administrator access.");
            const text = /\ballocation\w*\b/.test(lower)
                ? "Open Planning & capacity and choose Allocation. Select an employee, project or opportunity, dates, percentage, and status, then save."
                : /\bcapacity\b/.test(lower) && !/forecast/.test(lower)
                    ? "Open Planning & capacity, choose a date, then select Load to view a saved capacity snapshot or Generate to create one from current employee allocations."
                    : "Open Planning & capacity and choose Create forecast. Give the scenario a name and date horizon, then add demand lines with role or skill, dates, and headcount.";
            return chatResponse(text, "planning", "Open planning");
        }
        if (/\b(forecast|forecasts)\b/.test(lower) && /\b(list|show|current|all|how many|what|which)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Forecast data is available to managers and administrators.");
            const forecasts = asList(await api("/api/forecasts"));
            const answer = formatChatList(forecasts, (item) => `${item.name} · ${item.status || "Status unknown"} · ${formatDate(item.horizonStart)}–${formatDate(item.horizonEnd)} · ${asList(item.lines).length} demand line(s)`, "There are no forecasts in STAFF yet.", 8);
            return chatResponse(`${forecasts.length} forecast(s):\n${answer}`, "planning", "Open planning");
        }
        if (/\ballocations?\b/.test(lower) && /\b(list|show|current|all|who|which|how many)\b/.test(lower)) {
            if (employeeOnly && ownEmployeeId) {
                const assignments = asList(await api(`/api/employees/${ownEmployeeId}/projects`));
                return chatResponse(formatChatList(assignments, (item) => `${item.projectName} · ${item.allocationPercent ?? 0}% · ${formatDate(item.startDate)}–${formatDate(item.endDate)}`, "You have no project allocations.", 8), "employee-home", "Open my dashboard");
            }
            if (!managerAccess) return chatResponse("Allocation information requires manager or administrator access.");
            const allocations = asList(await api("/api/allocations"));
            const answer = formatChatList(allocations, (item) => `${item.employeeName} · ${item.projectName || item.opportunityTitle || "Unlinked assignment"} · ${item.allocationPercent ?? 0}% · ${item.status || "Status unknown"}`, "There are no employee allocations in STAFF yet.", 8);
            return chatResponse(`${allocations.length} allocation(s):\n${answer}`, "planning", "Open allocations");
        }

        const employeeNumber = lower.match(/\b(?:employee|staff member|person)\s*(?:(?:id|number)\s*)?#?\s*(\d+)\b/) || lower.match(/#\s*(\d+)\b/);
        if (employeeNumber) {
            if (!managerAccess) return chatResponse("Employee directory details are available to managers and administrators. You can view your own profile from your dashboard.", "employee-home", "Open my dashboard");
            const person = await api(`/api/employees/${encodeURIComponent(employeeNumber[1])}`);
            const name = `${person.firstName || ""} ${person.lastName || ""}`.trim() || `Employee #${employeeNumber[1]}`;
            if (/\b(assessment|assessments|skill|skills|quiz|test)\b/.test(lower)) {
                const [skills, assignments] = await Promise.all([
                    /\bskills?\b/.test(lower) ? api(`/api/employees/${person.id}/skills`) : Promise.resolve([]),
                    /\b(assessments?|quizzes?|tests?)\b/.test(lower) ? api(`/api/employees/${person.id}/assessments`) : Promise.resolve([])
                ]);
                const parts = [];
                if (/\bskills?\b/.test(lower)) parts.push(`Skills:\n${formatChatList(asList(skills), (item) => `${item.skillName} · ${item.levelName} · ${item.validationStatus || "not reviewed"}`, "No skill evidence recorded.", 6)}`);
                if (/\b(assessments?|quizzes?|tests?)\b/.test(lower)) parts.push(`Assessments:\n${formatChatList(asList(assignments), (item) => `${item.assessmentTitle} · ${item.status || "Assigned"}${item.score != null ? ` · score ${item.score}` : ""}`, "No assessments assigned.", 6)}`);
                return chatResponse(`${name}\n${parts.join("\n")}`, "people", "Open people");
            }
            return chatResponse(`${name} · ${person.jobTitle || "Role not set"} · ${person.departmentName || "No department"} · ${String(person.employmentStatus || "Status unknown").replace(/_/g, " ")}.` , "people", "Open people");
        }

        const namedEmployee = lower.match(/\b(?:employee|staff member|person)\s+(?:named|called)\s+(.+?)[?.!]*$/)
            || lower.match(/\b(?:find|search(?: for)?|look up|lookup)\s+(?:an?\s+)?(?:employee|staff member|person)\s+(.+?)[?.!]*$/);
        if (namedEmployee || /\b(employee|staff) (?:directory|list|search)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("The employee directory is available to managers and administrators. You can view your own profile on My dashboard.", "employee-home", "Open my dashboard");
            const searchTerm = (namedEmployee?.[1] || "").replace(/^(?:(?:by name)|named|called)\b\s*/i, "").trim();
            if (!searchTerm || /^(?:by name|name|employees|people)$/i.test(searchTerm)) return chatResponse("Open People and type a name or email in the Employee directory search box. Or ask me “find employee named Priya Nair”.", "people", "Open people");
            const page = await api(`/api/employees?search=${encodeURIComponent(searchTerm)}&page=0&size=6&sort=lastName,asc`);
            const matches = asList(page?.content);
            const answer = formatChatList(matches, (person) => `${person.firstName} ${person.lastName} · ${person.jobTitle || "Role not set"} · ${person.departmentName || "No department"} · #${person.id}`, `I couldn't find an employee matching “${searchTerm}”. Try a full or partial name or work email.`, 6);
            $("peopleSearch").value = searchTerm;
            state.peoplePage = 0;
            return chatResponse(answer, "people", "Open people");
        }

        if (/\b(list|show|find|search|who works|employees in|people in)\b/.test(lower) && /\b(employees|people|staff)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("The workforce directory is available to managers and administrators. You can see your own details on My dashboard.", "employee-home", "Open my dashboard");
            const parameters = new URLSearchParams({ page: "0", size: "8", sort: "lastName,asc" });
            if (/\bactive\b/.test(lower)) parameters.set("status", "ACTIVE");
            const department = state.departments.find((item) => lower.includes(String(item.name || "").toLocaleLowerCase()));
            if (department) parameters.set("departmentId", String(department.id));
            const page = await api(`/api/employees?${parameters.toString()}`);
            const people = asList(page?.content);
            const scope = department ? ` in ${department.name}` : /\bactive\b/.test(lower) ? " active" : "";
            const list = formatChatList(people, (person) => `${person.firstName} ${person.lastName} · ${person.jobTitle || "Role not set"} · ${person.departmentName || "No department"} · #${person.id}`, `There are no${scope} employees${department ? " in this department" : ""}.`, 8);
            return chatResponse(`${numberFormat.format(Number(page?.totalElements || 0))}${scope} employees${department ? ` in ${department.name}` : ""}:\n${list}`, "people", "Open people");
        }

        if (employeeOnly && ownEmployeeId && /\b(my skills|my current skills|what skills do i have|my skill profile)\b/.test(lower)) {
            const skills = asList(await api(`/api/employees/${ownEmployeeId}/skills`));
            const answer = formatChatList(skills, (item) => `${item.skillName} · ${item.levelName || "level not set"} · ${item.validationStatus || "not reviewed"}`, "You don't have skill evidence recorded yet. Use Add evidence on My dashboard to add a skill.", 8);
            return chatResponse(answer, "employee-home", "Open my dashboard");
        }

        if (employeeOnly && ownEmployeeId && /\b(my education|my degree|my degrees|my qualification|my qualifications|what did i study|where did i graduate)\b/.test(lower)) {
            const education = asList(await api(`/api/employees/${ownEmployeeId}/education`));
            const answer = formatChatList(education, (item) => `${item.degree}${item.specialization ? ` · ${item.specialization}` : ""} · ${item.institution}${item.graduationYear ? ` · graduated ${item.graduationYear}` : ""}`, "No education details have been added to your profile yet. Open My dashboard and choose Add education to record a degree or qualification.", 8);
            return chatResponse(answer, "employee-home", "Open my dashboard");
        }
        if (/\b(education|degrees?|qualifications?|graduation)\b/.test(lower)) {
            if (employeeOnly && ownEmployeeId) {
                const education = asList(await api(`/api/employees/${ownEmployeeId}/education`));
                const answer = formatChatList(education, (item) => `${item.degree}${item.specialization ? ` · ${item.specialization}` : ""} · ${item.institution}${item.graduationYear ? ` · graduated ${item.graduationYear}` : ""}`, "No education details have been added yet. Use Add education on My dashboard to create a record.", 8);
                return chatResponse(answer, "employee-home", "Open my dashboard");
            }
            return chatResponse("Education is stored as a separate profile section so one employee can record multiple degrees or qualifications. Each record includes a degree, optional specialization, institution, and optional graduation year. Open the employee dashboard to view education records.", "employee-home", "Open employee dashboard");
        }

        if (employeeOnly && ownEmployeeId && /\b(my assessments|my assessment results|assigned assessments|assessment assignments)\b/.test(lower)) {
            const assignments = asList(await api(`/api/employees/${ownEmployeeId}/assessments`));
            const answer = formatChatList(assignments, (item) => `${item.assessmentTitle} · ${item.status || "Assigned"}${item.score != null ? ` · score ${item.score}` : ""}${item.completedDate ? ` · completed ${formatDate(item.completedDate)}` : ""}`, "You don't have any assessments assigned right now.", 8);
            return chatResponse(answer, "employee-home", "Open my assessments");
        }

        if (/\b(project|projects|team|member|members)\b/.test(lower) && /\b(add|assign|remove|change|edit|allocate)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Project team assignments can only be changed by a manager or administrator.");
            const text = /\b(skill|skills|requirement)\b/.test(lower)
                ? "Open Projects and select the project. Use Add skill to attach a required capability and proficiency level; remove an existing skill with its × control."
                : "Open Projects, select the project, then use Add member. Choose the employee, role, allocation percentage, and assignment dates. Use Remove on a team row to unassign a member.";
            return chatResponse(text, "projects", "Open projects");
        }
        if (/\b(match|candidate|candidates|opportunit\w*)\b/.test(lower) && /\b(accept|reject|approve|decision|suggested)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Only a manager or administrator can accept or reject opportunity match suggestions.");
            return chatResponse("Open Opportunities and select the role. In Candidate matches, choose Accept or Reject on a suggested employee. Use Run match to recalculate fit and gaps from current skill evidence.", "opportunities", "Open opportunities");
        }

        if (/\b(my dashboard|home|my skills|update my skills|skill evidence|assessment|learning|course|education)\b/.test(lower)) {
            if (employeeOnly) return chatResponse("Open your dashboard to review skill evidence and assigned learning. Use Add skill evidence to record a new skill for review.", "employee-home", "Open my dashboard");
            const view = /\b(assessment|learning|course)\b/.test(lower) ? "learning" : "employee-home";
            return chatResponse(view === "learning" ? "The Learning area contains assessments and assignments. Open it to review the current learning queue." : "The employee dashboard shows profile, education, skills, assessments, projects, and role growth. Open it to view an employee profile.", view, view === "learning" ? "Open learning" : "Open employee dashboard");
        }

        if (/\b(project|projects|team|teams|commitment|commitments|allocation)\b/.test(lower)) {
            if (employeeOnly) {
                if (!ownEmployeeId) return chatResponse("Your sign-in isn't linked to an employee profile yet, so I can't load your project commitments. Please ask a STAFF administrator to link it.");
                const assignments = asList(await api(`/api/employees/${ownEmployeeId}/projects`));
                const answer = formatChatList(assignments, (item) => `${item.projectName} · ${item.projectStatus || "Status unknown"} · ${item.allocationPercent ?? 0}% allocation${item.startDate || item.endDate ? ` · ${formatDate(item.startDate)}–${formatDate(item.endDate)}` : ""}`, "There are no project commitments linked to your employee profile.");
                return chatResponse(answer, "employee-home", "Open my dashboard");
            }
            if (!managerAccess) return chatResponse("Project information is restricted to managers and administrators.");
            const projects = asList(await api("/api/projects"));
            const matched = projects.find((project) => lower.includes(String(project.name || "").toLowerCase()));
            if (matched) {
                state.chatContext = { kind: "project", name: matched.name };
                state.selectedProject = String(matched.id);
                const [project, members] = await Promise.all([
                    api(`/api/projects/${matched.id}`), api(`/api/projects/${matched.id}/members`)
                ]);
                const team = formatChatList(asList(members), (member) => `${member.employeeName} · ${member.roleDescription || "Team member"} · ${member.allocationPercent ?? 0}%`, "No team members are assigned yet.", 6);
                const skills = asList(project.skills).map((skill) => `${skill.skillName} (${skill.requiredLevel})`).join(", ") || "none listed";
                return chatResponse(`${project.name} · ${project.status || "Status unknown"} · ${project.departmentName || "No department"}\nDates: ${formatDate(project.startDate)}–${formatDate(project.endDate)}\nRequired skills: ${skills}\nTeam:\n${team}`, "projects", "Open projects");
            }
            const answer = formatChatList(projects, (project) => `${project.name} · ${project.status || "Status unknown"} · ${project.memberCount || 0} team member(s)`, "There are no projects in STAFF yet.");
            return chatResponse(`${projects.length} project(s):\n${answer}`, "projects", "Open projects");
        }

        if (/\b(opportunit|matching|matches|candidate|candidates|fit|internal role|open roles?)\w*\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Opportunity and candidate-match information is restricted to managers and administrators.");
            const opportunities = asList(await api("/api/opportunities"));
            const matched = opportunities.find((item) => lower.includes(String(item.title || "").toLowerCase()));
            const wantsMatches = /\b(match|matches|matching|candidate|candidates|fit|who|team)\b/.test(lower);
            if (matched && wantsMatches) {
                state.chatContext = { kind: "opportunity", name: matched.title };
                state.selectedOpportunity = String(matched.id);
                const matches = asList(await api(`/api/opportunities/${matched.id}/matches`));
                const summary = formatChatList(matches, (item) => `${item.employeeName} · ${Math.round(Number(item.matchScore || 0))}% fit · ${Number(item.gapsCount || 0)} gap(s) · ${String(item.matchStatus || "suggested").replace(/_/g, " ")}`, "No saved matches for this opportunity yet. Open it and run matching to calculate candidates.", 6);
                return chatResponse(`${matched.title} · ${matches.length} saved match(es):\n${summary}`, "opportunities", "Open opportunities");
            }
            if (!matched && wantsMatches) {
                const openOpportunities = opportunities.filter((item) => String(item.status || "").toUpperCase() === "OPEN").slice(0, 4);
                if (!openOpportunities.length) return chatResponse("There are no open opportunities to match right now.", "opportunities", "Open opportunities");
                const matchLists = await Promise.all(openOpportunities.map(async (item) => ({ item, matches: asList(await api(`/api/opportunities/${item.id}/matches`)) })));
                state.chatContext = { kind: "opportunity", name: openOpportunities[0].title };
                state.selectedOpportunity = String(openOpportunities[0].id);
                const sections = matchLists.map(({ item, matches }) => `${item.title} · ${matches.length} match(es):\n${formatChatList(matches, (match) => `${match.employeeName} · ${Math.round(Number(match.matchScore || 0))}% fit · ${Number(match.gapsCount || 0)} gap(s)`, "No saved matches; use Run match to calculate them.", 4)}`);
                return chatResponse(sections.join("\n\n"), "opportunities", "Open opportunities");
            }
            if (matched) {
                state.chatContext = { kind: "opportunity", name: matched.title };
                state.selectedOpportunity = String(matched.id);
                const requirements = asList(matched.requirements).map((requirement) => `${requirement.skillName} (${requirement.requiredLevel})`).join(", ") || "none listed";
                return chatResponse(`${matched.title} · ${matched.status || "Status unknown"}\nDepartment: ${matched.departmentName || "All departments"}\nRole: ${matched.jobTitle || "Not specified"}\nDates: ${formatDate(matched.openDate)}–${formatDate(matched.closeDate)}\nRequired skills: ${requirements}`, "opportunities", "Open opportunities");
            }
            const showAll = /\b(all|every|closed|filled)\b/.test(lower);
            const visible = showAll ? opportunities : opportunities.filter((item) => String(item.status || "").toUpperCase() === "OPEN");
            const answer = formatChatList(visible, (item) => `${item.title} · ${item.departmentName || "All departments"}${item.jobTitle ? ` · ${item.jobTitle}` : ""} · ${item.status || "Status unknown"} · ${asList(item.requirements).length} skill requirement(s)`, showAll ? "There are no opportunities in STAFF yet." : "There are no open opportunities right now.");
            const noun = showAll ? (visible.length === 1 ? "opportunity" : "opportunities") : (visible.length === 1 ? "open opportunity" : "open opportunities");
            return chatResponse(`${visible.length} ${noun}:\n${answer}`, "opportunities", "Open opportunities");
        }

        if (/\b(workforce|headcount|employee count|how many employees|number of employees|employees total|departments|department count|how many people|how many staff|number of staff|staff total|pending reviews|review queue|summary|overview)\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Organization-wide workforce figures are available to managers and administrators. Your personal dashboard shows your own information.", "employee-home", "Open my dashboard");
            const [summary, projects] = await Promise.all([api("/api/dashboard/summary"), api("/api/projects")]);
            return chatResponse(`STAFF workspace summary\nEmployees: ${numberFormat.format(Number(summary.employees || 0))}\nDepartments: ${numberFormat.format(Number(summary.departments || 0))}\nSkills: ${numberFormat.format(Number(summary.skills || 0))}\nProjects: ${numberFormat.format(asList(projects).length)}\nOpen opportunities: ${numberFormat.format(Number(summary.openOpportunities || 0))}\nPending skill reviews: ${numberFormat.format(Number(summary.pendingSkillValidations || 0))}\nAssessment reviews: ${numberFormat.format(Number(summary.pendingAssessmentValidations || 0))}\nForecasts: ${numberFormat.format(Number(summary.forecasts || 0))}`, "overview", "Open overview");
        }

        if (/\b(capacity)\b/.test(lower) && /\b(show|list|current|snapshot|utilization|today|how much|\d{4}-\d{2}-\d{2})\b/.test(lower)) {
            if (!managerAccess) return chatResponse("Department capacity snapshots are available to managers and administrators.", "employee-home", "Open my dashboard");
            const requestedDate = lower.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1] || dateToday();
            const rows = asList(await api(`/api/capacity-snapshots?date=${encodeURIComponent(requestedDate)}`));
            const answer = formatChatList(rows, (item) => `${item.departmentName || "Unassigned"} · ${item.headcount ?? 0} people · ${item.availableHours ?? 0} available hours · ${item.allocatedHours ?? 0} allocated · ${item.utilizationPercent ?? 0}% utilized`, `There isn't a saved capacity snapshot for ${formatDate(requestedDate)}. In Planning & capacity, choose a date and select Generate to create one.`, 8);
            return chatResponse(`${formatDate(requestedDate)} capacity:\n${answer}`, "planning", "Open planning");
        }
        if (/\b(capacity|forecast|planning|demand)\b/.test(lower)) {
            return chatResponse("Capacity planning and forecasts are in Planning & capacity. Open that view to inspect forecasts, allocations, and team availability.", managerAccess ? "planning" : "employee-home", managerAccess ? "Open planning" : "Open my dashboard");
        }

        if (/\b(error|issue|problem|not working|doesn't work|does not work|stuck|broken)\b/.test(lower)) {
            return chatResponse("I can help troubleshoot. Please include which page or button you were using and the exact message on screen. First try Refresh; if you see an access message, that action may require a manager/admin role. If data won't load at all, confirm the STAFF server is running.");
        }

        return chatResponse("I’m focused on helping with STAFF. Ask in your own words about a person, project, opportunity or candidate match; workforce totals; skills and reviews; assessments; forecasts, allocations or capacity; reports; or how to use any dashboard section. I don't have general internet access or an AI model for topics outside STAFF.");
    }

    async function sendChatMessage(rawMessage) {
        const question = String(rawMessage || "").trim();
        if (!question || state.chatBusy) return;
        state.chatBusy = true;
        $("chatInput").value = "";
        $("chatInput").disabled = true;
        $("chatSend").disabled = true;
        $("chatPrompts").querySelectorAll("button").forEach((chip) => { chip.disabled = true; });
        appendChatMessage("user", question);
        const pending = appendChatMessage("assistant chat-message-pending", "Checking your STAFF workspace…");
        try {
            const response = await answerStaffAssistant(question);
            pending.bubble.textContent = response.text;
            pending.message.classList.remove("chat-message-pending");
            if (response.action) {
                const actions = node("div", "chat-message-actions");
                const actionButton = node("button", "chat-action", response.action.label);
                actionButton.type = "button";
                actionButton.dataset.chatView = response.action.view;
                actions.append(actionButton);
                pending.message.append(actions);
            }
        } catch (error) {
            pending.bubble.textContent = `I couldn't load that from STAFF: ${error.message}`;
            pending.message.classList.remove("chat-message-pending");
        } finally {
            state.chatBusy = false;
            $("chatInput").disabled = false;
            $("chatSend").disabled = false;
            $("chatPrompts").querySelectorAll("button").forEach((chip) => { chip.disabled = false; });
            $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
            $("chatInput").focus();
        }
    }

    function onChatSubmit(event) {
        event.preventDefault();
        sendChatMessage($("chatInput").value);
    }

    function showProblem(container, message) {
        container.replaceChildren(node("div", "notice notice-error", message));
    }

    function emptyRow(tbody, colspan, message) {
        const row = node("tr");
        const cell = node("td", "empty-cell", message);
        cell.colSpan = colspan;
        row.append(cell);
        tbody.replaceChildren(row);
    }

    function cell(primary, secondary = null) {
        const el = node("td", "cell-wrap");
        el.append(node("span", "cell-primary", primary || "—"));
        if (secondary) el.append(node("span", "cell-secondary", secondary));
        return el;
    }

    function status(raw) {
        const value = String(raw || "Unknown").trim();
        const safe = value.toLowerCase().replace(/[^a-z0-9_-]/g, "");
        return node("span", "status status-" + safe, value.replace(/_/g, " "));
    }

    function button(label, action, attrs = {}, className = "btn btn-small") {
        const el = node("button", className, label);
        el.type = "button";
        el.dataset.action = action;
        Object.entries(attrs).forEach(([key, value]) => { if (value !== undefined && value !== null) el.dataset[key] = String(value); });
        return el;
    }

    function formatDate(value) {
        if (!value) return "—";
        const parts = String(value).slice(0, 10).split("-");
        if (parts.length !== 3) return String(value);
        return `${parts[1]}/${parts[2]}/${parts[0]}`;
    }

    function asList(value) { return Array.isArray(value) ? value : []; }
    async function safeList(path) {
        try { return asList(await api(path)); }
        catch { return []; }
    }
    function setOptions(id, items, emptyLabel, labelKey = "name", valueKey = "id") {
        const select = $(id);
        if (!select) return;
        const old = select.value;
        const fragment = document.createDocumentFragment();
        const placeholder = node("option", "", emptyLabel);
        placeholder.value = "";
        fragment.append(placeholder);
        items.forEach((item) => {
            const option = node("option", "", item[labelKey] ?? item.title ?? item.name ?? `#${item[valueKey]}`);
            option.value = item[valueKey] == null ? "" : String(item[valueKey]);
            fragment.append(option);
        });
        select.replaceChildren(fragment);
        if (old && items.some((item) => String(item[valueKey]) === old)) select.value = old;
    }

    async function loadCatalogs(force = false) {
        if (state.catalogsLoaded && !force) return;
        const [departments, jobTitles, categories, levels, skills, employees] = await Promise.all([
            safeList("/api/departments"), safeList("/api/job-titles"), safeList("/api/skill-categories"),
            safeList("/api/skill-levels"), safeList("/api/skills"),
            api("/api/employees?page=0&size=100&sort=lastName,asc").then((page) => asList(page.content)).catch(() => [])
        ]);
        state.departments = departments;
        state.jobTitles = jobTitles;
        state.categories = categories;
        state.levels = levels;
        state.skills = skills;
        state.employeeOptions = employees;
        state.catalogsLoaded = true;
        ["overviewDepartment", "skillsDepartment", "peopleDepartment", "matrixDepartment", "gapsDepartment"].forEach((id) => setOptions(id, departments, "All departments"));
        setOptions("matrixSkill", skills, "All skills");
        setOptions("requirementJobTitle", jobTitles, "All job titles", "title");
        setOptions("gapEmployee", employees, "Choose employee", "lastName", "id");
        // Render employee labels with both names in the selectors used for actions.
        ["gapEmployee"].forEach((id) => {
            const select = $(id);
            if (!select) return;
            Array.from(select.options).forEach((option, index) => {
                if (index === 0) return;
                const person = employees.find((item) => String(item.id) === option.value);
                if (person) option.textContent = `${person.firstName || ""} ${person.lastName || ""} · #${person.id}`.trim();
            });
        });
        fillEmployeeSelect("gapEmployee", "Choose employee");
        fillDepartmentAndPeopleFilters();
    }

    function fillEmployeeSelect(id, emptyLabel, excludeId = null) {
        const select = $(id);
        if (!select) return;
        const previous = select.value;
        const fragment = document.createDocumentFragment();
        const empty = node("option", "", emptyLabel);
        empty.value = "";
        fragment.append(empty);
        state.employeeOptions.filter((person) => String(person.id) !== String(excludeId)).forEach((person) => {
            const option = node("option", "", `${person.firstName || ""} ${person.lastName || ""} · #${person.id}`.trim());
            option.value = String(person.id);
            fragment.append(option);
        });
        select.replaceChildren(fragment);
        if (previous && Array.from(select.options).some((option) => option.value === previous)) select.value = previous;
    }

    function fillDepartmentAndPeopleFilters() {
        const peopleDepartment = $("peopleDepartment");
        if (peopleDepartment) setOptions("peopleDepartment", state.departments, "All departments");
        const jobTitleSelect = $("gapJobTitle");
        if (jobTitleSelect) setOptions("gapJobTitle", state.jobTitles, "Choose target job title", "title");
    }

    function setConnection(ok, text) {
        const dot = $("connectionDot");
        dot.classList.toggle("offline", !ok);
        dot.classList.toggle("partial", text.startsWith("Partially"));
        $("updatedAt").textContent = text;
    }

    function applyUserNavigation() {
        const roles = asList(state.currentUser?.roles);
        const managerAccess = roles.includes("ROLE_ADMIN") || roles.includes("ROLE_MANAGER");
        const employeeOnly = roles.includes("ROLE_EMPLOYEE") && !managerAccess;
        document.querySelectorAll("[data-view-link]").forEach((link) => {
            link.hidden = employeeOnly && link.dataset.viewLink !== "employee-home";
        });
        document.querySelectorAll(".nav-group").forEach((group) => {
            group.hidden = !Array.from(group.querySelectorAll("[data-view-link]")).some((link) => !link.hidden);
        });
        $("downloadReport").hidden = !managerAccess;
        $("primaryAction").hidden = false;
    }

    function navigate(view) {
        if (!viewTitles[view]) view = "overview";
        const roles = asList(state.currentUser?.roles);
        const employeeOnly = roles.includes("ROLE_EMPLOYEE") && !roles.includes("ROLE_ADMIN") && !roles.includes("ROLE_MANAGER");
        if (employeeOnly && view !== "employee-home") view = "employee-home";
        state.view = view;
        document.querySelectorAll(".page-view").forEach((section) => { section.hidden = section.dataset.view !== view; });
        document.querySelectorAll("[data-view-link]").forEach((link) => {
            if (link.dataset.viewLink === view) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });
        $("breadcrumbTitle").textContent = viewTitles[view];
        const labels = { "employee-home": "Add skill evidence", overview: "New employee", people: "Add employee", skills: "Review queue", learning: "Create assessment", opportunities: "Create opportunity", projects: "Create project", planning: "Create forecast", organization: "Add department", insights: "Refresh insights" };
        $("primaryAction").textContent = labels[view];
        const managerAccess = roles.includes("ROLE_ADMIN") || roles.includes("ROLE_MANAGER");
        $("primaryAction").hidden = view === "employee-home" && managerAccess;
        $("sidebar").classList.remove("open");
        $("mobileScrim").hidden = true;
        $("menuButton").setAttribute("aria-expanded", "false");
        if (location.hash.slice(1) !== view) history.pushState(null, "", `#${view}`);
        loadView(view).catch((error) => toast(error.message, "error"));
    }

    async function loadView(view) {
        if (view === "employee-home") return loadEmployeeDashboard();
        if (view === "overview") return loadOverview();
        if (view === "people") return loadPeople();
        if (view === "skills") return loadSkills();
        if (view === "learning") return loadLearning();
        if (view === "opportunities") return loadOpportunities();
        if (view === "projects") return loadProjects();
        if (view === "planning") return loadPlanning();
        if (view === "organization") return loadOrganization();
        if (view === "insights") return loadInsights();
    }

    function renderKpis(summary) {
        const definitions = [
            ["Employees", "employees", "People in the workforce", "PEOPLE", "blue", "◎"],
            ["Departments", "departments", "Teams across the organization", "TEAMS", "teal", "▦"],
            ["Skills", "skills", "In the capability taxonomy", "CAPABILITY", "violet", "✳"],
            ["Open opportunities", "openOpportunities", "Roles ready for matching", "MOBILITY", "amber", "↗"],
            ["Pending skill reviews", "pendingSkillValidations", "Evidence awaiting review", "REVIEW", "rose", "✓"],
            ["Assessment reviews", "pendingAssessmentValidations", "Completed results to validate", "LEARNING", "sky", "◷"],
            ["Forecasts", "forecasts", "Demand planning scenarios", "PLANNING", "green", "⌁"]
        ];
        const fragment = document.createDocumentFragment();
        definitions.forEach(([label, key, note, tag, tone, icon]) => {
            const card = node("article", `kpi tone-${tone}`);
            const head = node("div", "kpi-head");
            head.append(node("span", "kpi-icon", icon), node("span", "kpi-tag", tag));
            card.append(head, node("div", "kpi-label", label), node("div", "kpi-value", numberFormat.format(Number(summary[key] || 0))), node("div", "kpi-note", note));
            fragment.append(card);
        });
        $("kpis").replaceChildren(fragment);
        $("heroWorkforce").textContent = numberFormat.format(Number(summary.employees || 0));
    }

    function renderSkillChart(target, skills) {
        const rows = asList(skills);
        if (!rows.length) { target.replaceChildren(node("div", "empty", "No skill records are available for this selection.")); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((skill) => {
            const average = Math.max(0, Math.min(5, Number(skill.average_proficiency ?? skill.averageProficiency ?? 0)));
            const row = node("div", "chart-row");
            const labels = node("div", "chart-label-row");
            labels.append(node("span", "chart-label", skill.skill_name || skill.skillName || "Unnamed skill"), node("span", "chart-value", `${average.toFixed(1)} / 5`));
            const track = node("div", "bar-track");
            const fill = node("div", "bar-fill");
            fill.style.width = `${average / 5 * 100}%`;
            track.append(fill);
            row.append(labels, track);
            const meta = node("div", "chart-meta");
            meta.append(node("span", "", `${numberFormat.format(Number(skill.employee_count || skill.employeeCount || 0))} employees`), node("span", "", `${Math.round(Number(skill.coverage_percent || skill.coveragePercent || 0))}% coverage`));
            row.append(meta);
            fragment.append(row);
        });
        target.replaceChildren(fragment);
    }

    function renderCapacityChart(target, rows) {
        if (!rows.length) { target.replaceChildren(node("div", "empty", "No department capacity data is available yet.")); return; }
        const maximum = Math.max(1, ...rows.map((row) => Number(row.avg_utilization_percent ?? row.utilizationPercent ?? 0)));
        const fragment = document.createDocumentFragment();
        rows.slice(0, 7).forEach((row) => {
            const value = Number(row.avg_utilization_percent ?? row.utilizationPercent ?? 0);
            const line = node("div", "chart-row");
            const labels = node("div", "chart-label-row");
            labels.append(node("span", "chart-label", row.department_name || row.departmentName || "Department"), node("span", "chart-value", `${value.toFixed(1)}%`));
            const track = node("div", "bar-track");
            const fill = node("div", "bar-fill match");
            fill.style.width = `${Math.min(100, Math.max(2, value / maximum * 100))}%`;
            track.append(fill);
            line.append(labels, track);
            line.append(node("div", "chart-meta", `Headcount ${numberFormat.format(Number(row.headcount || 0))}`));
            fragment.append(line);
        });
        target.replaceChildren(fragment);
    }

    function renderOverviewMatches(rows) {
        const body = $("overviewMatches");
        if (!rows.length) { emptyRow(body, 4, "No saved matches yet. Open an opportunity and run matching."); return; }
        const fragment = document.createDocumentFragment();
        rows.slice(0, 5).forEach((match) => {
            const row = node("tr");
            row.append(cell(match.opportunity_title || match.opportunityTitle), cell(match.employee_name || match.employeeName, match.department_name || match.departmentName));
            row.append(node("td", "cell-primary", `${Math.round(Number(match.match_score ?? match.matchScore ?? 0))}%`));
            row.append(node("td", "", numberFormat.format(Number(match.gaps_count ?? match.gapsCount ?? 0))));
            fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    async function loadOverview() {
        const results = await Promise.allSettled([
            api("/api/dashboard/summary"),
            api("/api/dashboard/skill-summary" + ($("overviewDepartment").value ? `?departmentId=${encodeURIComponent($("overviewDepartment").value)}` : "")),
            api("/api/dashboard/capacity"),
            api("/api/dashboard/opportunity-matches")
        ]);
        let okay = 0;
        if (results[0].status === "fulfilled") { renderKpis(results[0].value); okay++; }
        else showProblem($("kpis"), results[0].reason.message);
        if (results[1].status === "fulfilled") { renderSkillChart($("overviewSkills"), results[1].value); okay++; }
        else showProblem($("overviewSkills"), results[1].reason.message);
        if (results[2].status === "fulfilled") { renderCapacityChart($("overviewCapacity"), results[2].value); okay++; }
        else showProblem($("overviewCapacity"), results[2].reason.message);
        if (results[3].status === "fulfilled") { renderOverviewMatches(results[3].value); okay++; }
        else showProblem($("overviewMatches"), results[3].reason.message);
        const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date());
        setConnection(okay > 0, okay === 4 ? `Updated ${time}` : okay ? `Partially updated · ${time}` : "Connection issue");
    }

    function employeeName(person) { return `${person.firstName || ""} ${person.lastName || ""}`.trim() || "Unnamed employee"; }
    function initials(person) { return `${String(person.firstName || "").trim()[0] || ""}${String(person.lastName || "").trim()[0] || ""}`.toUpperCase() || "?"; }

    async function loadPeople() {
        const query = new URLSearchParams({ page: String(state.peoplePage), size: "20", sort: "lastName,asc" });
        if ($("peopleSearch").value.trim()) query.set("search", $("peopleSearch").value.trim());
        if ($("peopleDepartment").value) query.set("departmentId", $("peopleDepartment").value);
        if ($("peopleStatus").value) query.set("status", $("peopleStatus").value);
        const body = $("peopleRows");
        try {
            const result = await api("/api/employees?" + query.toString());
            const rows = asList(result.content);
            state.peopleTotal = Number(result.totalElements || 0);
            state.employeeOptions = rows.length && state.peoplePage === 0 ? mergePeople(state.employeeOptions, rows) : state.employeeOptions;
            if (!rows.length) emptyRow(body, 6, "No people match the selected filters.");
            else {
                const fragment = document.createDocumentFragment();
                rows.forEach((person) => {
                    const row = node("tr");
                    const identity = node("td");
                    const wrap = node("div", "person-cell");
                    const avatar = node("span", "avatar", initials(person));
                    avatar.setAttribute("aria-hidden", "true");
                    const name = node("span");
                    name.append(node("span", "cell-primary", employeeName(person)), node("span", "secondary", person.email || "No email"));
                    wrap.append(avatar, name); identity.append(wrap);
                    row.append(identity, cell(person.jobTitle, person.sourceEmpNo ? `Source record ${person.sourceEmpNo}` : null), cell(person.departmentName), cell(person.managerName), node("td", "", ""));
                    row.lastChild.append(status(person.employmentStatus));
                    const actions = node("td", "table-actions");
                    actions.append(button("View", "employee-detail", { id: person.id }), button("Edit", "edit-employee", { id: person.id }), button(person.employmentStatus === "ACTIVE" ? "Set inactive" : "Set active", "employee-status", { id: person.id, status: person.employmentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE" }));
                    row.append(actions);
                    fragment.append(row);
                });
                body.replaceChildren(fragment);
            }
            const start = state.peopleTotal ? state.peoplePage * 20 + 1 : 0;
            const end = Math.min(state.peopleTotal, (state.peoplePage + 1) * 20);
            $("peoplePagerLabel").textContent = `${numberFormat.format(start)}–${numberFormat.format(end)} of ${numberFormat.format(state.peopleTotal)} people`;
            $("peopleSummary").textContent = `${numberFormat.format(state.peopleTotal)} employee records · page ${state.peoplePage + 1}`;
        } catch (error) {
            emptyRow(body, 6, error.message);
            $("peoplePagerLabel").textContent = "Directory unavailable";
        }
    }

    function mergePeople(current, incoming) {
        const map = new Map(current.map((person) => [String(person.id), person]));
        incoming.forEach((person) => map.set(String(person.id), person));
        return Array.from(map.values()).slice(0, 300);
    }

    function formField(container, field, value = undefined) {
        const wrap = node("label", "field" + (field.span ? " field-span" : ""));
        wrap.append(node("span", "field-label", field.label + (field.required ? " *" : "")));
        let control;
        if (field.type === "textarea") {
            control = node("textarea", "field-control");
            control.rows = field.rows || 3;
        } else if (field.type === "select") {
            control = node("select", "field-control");
            const placeholder = node("option", "", field.placeholder || "Select…");
            placeholder.value = "";
            control.append(placeholder);
            (field.options || []).forEach((optionData) => {
                const option = node("option", "", optionData.label);
                option.value = String(optionData.value ?? "");
                control.append(option);
            });
        } else {
            control = node("input", "field-control");
            control.type = field.type || "text";
        }
        control.name = field.name;
        control.id = `field-${field.name}`;
        if (field.required) control.required = true;
        if (field.min !== undefined) control.min = String(field.min);
        if (field.max !== undefined) control.max = String(field.max);
        if (field.step !== undefined) control.step = String(field.step);
        if (field.maxLength) control.maxLength = field.maxLength;
        const initial = value !== undefined ? value : field.value;
        if (initial !== undefined && initial !== null) control.value = String(initial);
        if (field.help) wrap.append(node("span", "field-help", field.help));
        wrap.append(control);
        container.append(wrap);
        return control;
    }

    function optionsFrom(items, labelKey = "name", valueKey = "id") {
        return items.map((item) => ({ label: item[labelKey] ?? item.title ?? item.name ?? `#${item[valueKey]}`, value: item[valueKey] }));
    }

    function openDialog({ title, subtitle = "", submitLabel = "Save changes", readOnly = false, scrollable = false, build, onSubmit }) {
        const dialog = $("appDialog");
        if (dialog.open) dialog.close();
        dialog.classList.toggle("dialog-scrollable", scrollable);
        $("dialogTitle").textContent = title;
        $("dialogSubtitle").textContent = subtitle;
        $("dialogBody").replaceChildren();
        $("dialogBody").scrollTop = 0;
        $("dialogError").textContent = "";
        $("dialogError").classList.remove("show");
        $("dialogSubmit").textContent = submitLabel;
        $("dialogSubmit").hidden = readOnly;
        $("dialogForm").dataset.readOnly = String(readOnly);
        const collect = build ? build($("dialogBody")) : () => Object.fromEntries(new FormData($("dialogForm")).entries());
        dialog.showModal();
        dialog._staffSubmit = onSubmit || null;
        dialog._staffCollect = collect;
    }

    function openFieldsDialog({ title, subtitle, fields, values = {}, submitLabel, onSubmit }) {
        openDialog({
            title, subtitle, submitLabel, onSubmit,
            build: (body) => {
                const grid = node("div", "form-grid");
                fields.forEach((field) => formField(grid, field, values[field.name]));
                body.append(grid);
                return () => {
                    const data = {};
                    fields.forEach((field) => {
                        const control = $("dialogForm").elements.namedItem(field.name);
                        if (!control) return;
                        let value = control.value;
                        if (field.type === "number") value = value === "" ? null : Number(value);
                        else if (field.nullable && value === "") value = null;
                        data[field.name] = value;
                    });
                    return data;
                };
            }
        });
    }

    function closeDialog() {
        if ($("appDialog").open) $("appDialog").close();
        $("appDialog").classList.remove("dialog-scrollable");
        $("dialogSubmit").hidden = false;
        $("dialogForm").dataset.readOnly = "false";
    }

    function optionsForPeople(includeEmpty = true, excludeId = null) {
        const options = state.employeeOptions.filter((person) => String(person.id) !== String(excludeId)).map((person) => ({
            value: person.id, label: `${person.firstName || ""} ${person.lastName || ""} · #${person.id}`.trim()
        }));
        return includeEmpty ? [{ value: "", label: "Not assigned" }, ...options] : options;
    }

    function nullableNumber(value) { return value === "" || value == null ? null : Number(value); }
    function nullableText(value) { return value === "" || value == null ? null : value; }

    function openEmployeeForm(person = null) {
        const fields = [
            { name: "firstName", label: "First name", required: true, maxLength: 100 },
            { name: "lastName", label: "Last name", required: true, maxLength: 100 },
            { name: "email", label: "Work email", type: "email", required: true, maxLength: 255 },
            { name: "phone", label: "Phone", maxLength: 50 },
            { name: "birthDate", label: "Birth date", type: "date" },
            { name: "gender", label: "Gender", placeholder: "Not specified", type: "select", options: ["FEMALE", "MALE", "NON_BINARY", "UNSPECIFIED"].map((value) => ({ value, label: value.replace(/_/g, " ") })) },
            { name: "hireDate", label: "Hire date", type: "date" },
            { name: "employmentStatus", label: "Employment status", type: "select", options: ["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"].map((value) => ({ value, label: value.replace(/_/g, " ") })) },
            { name: "departmentId", label: "Department", type: "select", options: [{ value: "", label: "No department" }, ...optionsFrom(state.departments)] },
            { name: "jobTitleId", label: "Job title", type: "select", options: [{ value: "", label: "No job title" }, ...optionsFrom(state.jobTitles, "title")] },
            { name: "managerId", label: "Manager", type: "select", options: optionsForPeople(true, person?.id), help: "The picker includes the first 100 employee records." }
        ];
        openFieldsDialog({
            title: person ? "Edit employee" : "Add employee",
            subtitle: "Maintain the employee's profile and organization assignment.",
            fields,
            values: person ? {
                firstName: person.firstName, lastName: person.lastName, email: person.email, phone: person.phone,
                birthDate: person.birthDate, gender: person.gender, hireDate: person.hireDate,
                employmentStatus: person.employmentStatus || "ACTIVE", departmentId: person.departmentId,
                jobTitleId: person.jobTitleId, managerId: person.managerId
            } : { employmentStatus: "ACTIVE" },
            onSubmit: async (data) => {
                const payload = {
                    ...data, phone: nullableText(data.phone), birthDate: nullableText(data.birthDate), gender: nullableText(data.gender),
                    hireDate: nullableText(data.hireDate), departmentId: nullableNumber(data.departmentId),
                    jobTitleId: nullableNumber(data.jobTitleId), managerId: nullableNumber(data.managerId)
                };
                await api(person ? `/api/employees/${person.id}` : "/api/employees", { method: person ? "PUT" : "POST", body: payload });
                toast(person ? "Employee updated." : "Employee added.");
                closeDialog();
                await loadPeople();
                await loadCatalogs(true);
            }
        });
    }

    async function showEmployeeDetail(id) {
        openDialog({ title: "Employee profile", subtitle: "Loading profile and linked records…", readOnly: true, build: (body) => { body.append(node("div", "empty-state", "Loading employee details…")); return () => ({}); } });
        try {
            const [person, skills, assignments, salaries] = await Promise.all([
                api(`/api/employees/${id}`), api(`/api/employees/${id}/skills`), api(`/api/employees/${id}/assessments`), api(`/api/employees/${id}/salaries`).catch(() => [])
            ]);
            $("dialogTitle").textContent = employeeName(person);
            $("dialogTitle").dataset.employeeId = String(person.id);
            $("dialogSubtitle").textContent = `Employee record #${person.id}${person.sourceEmpNo ? ` · source ${person.sourceEmpNo}` : ""}`;
            const body = $("dialogBody"); body.replaceChildren();
            const hero = node("div", "detail-header");
            hero.append(node("span", "avatar", initials(person)));
            const identity = node("div"); identity.append(node("h3", "", employeeName(person)), node("p", "", `${person.email || "No email"} · ${person.jobTitle || "No job title"}`));
            hero.append(identity, status(person.employmentStatus)); body.append(hero);
            const details = node("dl", "detail-list");
            [["Department", person.departmentName], ["Manager", person.managerName], ["Phone", person.phone], ["Hire date", formatDate(person.hireDate)], ["Status", person.employmentStatus], ["Created", formatDate(person.createdAt)]]
                .forEach(([label, value]) => { const item = node("div"); item.append(node("dt", "", label), node("dd", "", value || "—")); details.append(item); });
            body.append(details);
            const toolbar = node("div", "action-group"); toolbar.style.marginTop = "13px";
            toolbar.append(button("Edit profile", "edit-employee", { id }, "btn btn-small"), button("Add / update skill", "add-employee-skill", { id }, "btn btn-small"), button("Add salary", "add-salary", { id }, "btn btn-small"), button("Analyze job gap", "employee-gap", { id }, "btn btn-small"), button("Delete", "delete-employee", { id }, "btn btn-small btn-danger"));
            body.append(toolbar);
            appendDetailTable(body, "Skill evidence", ["Skill", "Level", "Source", "Review"], skills.map((skill) => [skill.skillName, skill.levelName, skill.assessorType, skill.validationStatus]));
            appendDetailTable(body, "Assessment assignments", ["Assessment", "Status", "Score", "Review"], assignments.map((item) => [item.assessmentTitle, item.status, item.score == null ? "—" : `${item.score}%`, item.validationStatus]));
            appendSalaryHistory(body, salaries, person.id);
        } catch (error) { showProblem($("dialogBody"), error.message); }
    }

    function appendDetailTable(body, title, headers, rows) {
        const section = node("section", "repeat-block"); section.append(node("div", "dialog-section-title", title));
        if (!rows.length) section.append(node("div", "muted", "No records yet."));
        else {
            const wrap = node("div", "data-table-wrap"); const table = node("table", "data-table");
            const thead = node("thead"); const header = node("tr"); headers.forEach((label) => header.append(node("th", "", label))); thead.append(header);
            const tbody = node("tbody"); rows.slice(0, 12).forEach((values) => { const row = node("tr"); values.forEach((value, index) => { const td = node("td"); if (index === 0) td.append(node("span", "cell-primary", value || "—")); else td.textContent = value || "—"; row.append(td); }); tbody.append(row); });
            table.append(thead, tbody); wrap.append(table); section.append(wrap);
        }
        body.append(section);
    }

    function appendSalaryHistory(body, salaries, employeeId) {
        const section = node("section", "repeat-block");
        const heading = node("div", "repeat-head"); heading.append(node("strong", "", "Salary history"), button("＋ Add record", "add-salary", { id: employeeId }, "btn btn-small"));
        section.append(heading);
        if (!salaries.length) section.append(node("div", "muted", "No salary history records."));
        else {
            const wrap = node("div", "data-table-wrap"); const table = node("table", "data-table"); const thead = node("thead"); const header = node("tr"); ["Amount", "Effective from", "Effective to", ""].forEach((label) => header.append(node("th", "", label))); thead.append(header);
            const tbody = node("tbody");
            salaries.forEach((item) => { const row = node("tr"); row.append(node("td", "", Number(item.amount).toLocaleString()), node("td", "", formatDate(item.fromDate)), node("td", "", formatDate(item.toDate))); const action = node("td", ""); action.append(button("Delete", "delete-salary", { id: item.id, employeeId }, "btn btn-small btn-danger")); row.append(action); tbody.append(row); });
            table.append(thead, tbody); wrap.append(table); section.append(wrap);
        }
        body.append(section);
    }

    function openEmployeeSkillForm(employeeId, existing = null) {
        openFieldsDialog({
            title: "Record skill evidence", subtitle: `Add or update the SELF-assessed evidence for employee #${employeeId}.`, submitLabel: "Save evidence",
            fields: [
                { name: "skillId", label: "Skill", type: "select", required: true, options: optionsFrom(state.skills.filter((skill) => skill.active !== false)) },
                { name: "levelId", label: "Proficiency level", type: "select", required: true, options: optionsFrom(state.levels) },
                { name: "evidenceNote", label: "Evidence note", type: "textarea", span: true, maxLength: 1000 }
            ],
            values: existing ? { skillId: existing.skillId, levelId: existing.levelId, evidenceNote: existing.evidenceNote } : {},
            onSubmit: async (data) => {
                await api(`/api/employees/${employeeId}/skills`, { method: "PUT", body: { skillId: Number(data.skillId), levelId: Number(data.levelId), evidenceNote: nullableText(data.evidenceNote) } });
                toast("Skill evidence saved for review."); closeDialog();
                if (state.view === "employee-home") await loadEmployeeDashboard();
                else showEmployeeDetail(employeeId);
            }
        });
    }

    function openEmployeeEducationForm(employeeId, existing = null) {
        openFieldsDialog({
            title: existing ? "Update education" : "Add education",
            subtitle: "Keep each degree or qualification as its own record on your employee profile.",
            submitLabel: existing ? "Save education" : "Add education",
            fields: [
                { name: "degree", label: "Degree or qualification", required: true, maxLength: 150 },
                { name: "specialization", label: "Specialization", maxLength: 150, nullable: true },
                { name: "institution", label: "Institution", required: true, maxLength: 200 },
                { name: "graduationYear", label: "Graduation year", type: "number", min: 1900, max: 2200, help: "Optional" }
            ],
            values: existing || {},
            onSubmit: async (data) => {
                const request = {
                    degree: data.degree.trim(),
                    specialization: nullableText(data.specialization?.trim()),
                    institution: data.institution.trim(),
                    graduationYear: data.graduationYear
                };
                const route = `/api/employees/${employeeId}/education`;
                await api(existing ? `${route}/${existing.id}` : route, { method: existing ? "PUT" : "POST", body: request });
                toast(existing ? "Education record updated." : "Education record added.");
                closeDialog();
                await loadEmployeeDashboard();
            }
        });
    }

    function openSalaryForm(employeeId) {
        openFieldsDialog({
            title: "Add salary record", subtitle: "Add a dated compensation record for this employee.",
            fields: [
                { name: "amount", label: "Amount", type: "number", required: true, min: 0.01, step: "0.01" },
                { name: "fromDate", label: "Effective from", type: "date", required: true },
                { name: "toDate", label: "Effective to", type: "date", required: true }
            ],
            onSubmit: async (data) => { await api(`/api/employees/${employeeId}/salaries`, { method: "POST", body: { amount: data.amount, fromDate: data.fromDate, toDate: data.toDate } }); toast("Salary history added."); closeDialog(); showEmployeeDetail(employeeId); }
        });
    }

    async function loadSkills() {
        const [summary, pending] = await Promise.allSettled([api("/api/dashboard/skill-summary" + ($("skillsDepartment").value ? `?departmentId=${encodeURIComponent($("skillsDepartment").value)}` : "")), api("/api/employee-skills/pending")]);
        if (summary.status === "fulfilled") renderSkillChart($("skillsSummary"), summary.value);
        else showProblem($("skillsSummary"), summary.reason.message);
        if (pending.status === "fulfilled") renderPendingSkills(pending.value);
        else emptyRow($("pendingSkillRows"), 5, pending.reason.message);
    }

    function renderPendingSkills(items) {
        const rows = asList(items); const body = $("pendingSkillRows");
        $("pendingSkillCount").textContent = `${numberFormat.format(rows.length)} PENDING`;
        if (!rows.length) { emptyRow(body, 5, "The skill review queue is clear."); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const row = node("tr");
            row.append(cell(item.employeeName, `Employee #${item.employeeId}`), cell(item.skillName, item.categoryName), cell(item.levelName, `Level score ${item.scoreValue ?? "—"}`), cell(item.evidenceNote || "No evidence note", item.lastAssessedDate ? `Assessed ${formatDate(item.lastAssessedDate)}` : null));
            const actions = node("td", "table-actions");
            actions.append(button("Validate", "review-skill", { id: item.id, decision: "validate" }, "btn btn-small btn-primary"), button("Reject", "review-skill", { id: item.id, decision: "reject" }, "btn btn-small btn-danger"));
            row.append(actions); fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    async function reviewSkill(id, decision) {
        const reviewerEmployeeId = getReviewerId();
        const word = decision === "validate" ? "validate" : "reject";
        if (!window.confirm(`Are you sure you want to ${word} this employee skill record?`)) return;
        await api(`/api/employee-skills/${id}/${decision}`, { method: "PATCH", body: { validatorEmployeeId: reviewerEmployeeId } });
        toast(`Skill evidence ${decision === "validate" ? "validated" : "rejected"}.`);
        await loadSkills();
        if (state.view === "overview") await loadOverview();
    }

    async function loadLearning() {
        try {
            state.assessments = await api("/api/assessments");
            renderAssessments(state.assessments);
        } catch (error) { emptyRow($("assessmentRows"), 4, error.message); }
        const select = $("assignmentAssessment");
        setOptions("assignmentAssessment", state.assessments || [], "Choose an assessment", "title");
        if (state.selectedAssessment && Array.from(select.options).some((option) => option.value === state.selectedAssessment)) select.value = state.selectedAssessment;
        else if (select.options.length > 1) { select.selectedIndex = 1; state.selectedAssessment = select.value; }
        if (state.selectedAssessment) await loadAssignments(state.selectedAssessment);
    }

    function renderAssessments(items) {
        const rows = asList(items); const body = $("assessmentRows");
        $("assessmentCount").textContent = `${numberFormat.format(rows.length)} ASSESSMENTS`;
        if (!rows.length) { emptyRow(body, 4, "No assessments yet. Create a question set to get started."); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const row = node("tr");
            row.append(cell(item.title, item.description), node("td", "", numberFormat.format(Number(item.questionCount || 0))), node("td", "", item.durationMinutes ? `${item.durationMinutes} min` : "—"), node("td", ""));
            const actions = node("div", "table-actions");
            actions.append(button("Assign", "assign-assessment", { id: item.id }, "btn btn-small btn-primary"), button("Assignments", "select-assessment", { id: item.id }));
            row.lastChild.append(actions); fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    async function loadAssignments(assessmentId) {
        if (!assessmentId) { emptyRow($("assignmentRows"), 4, "Select an assessment to review assignments."); return; }
        state.selectedAssessment = String(assessmentId);
        try {
            const items = await api(`/api/assessments/${assessmentId}/assignments`);
            const body = $("assignmentRows");
            if (!items.length) { emptyRow(body, 4, "No employees are assigned to this assessment yet."); return; }
            const fragment = document.createDocumentFragment();
            items.forEach((item) => {
                const row = node("tr");
                row.append(cell(item.employeeName, `Assigned ${formatDate(item.assignedDate)}`), node("td", "", "")); row.lastChild.append(status(item.status));
                row.append(node("td", "", item.score == null ? "—" : `${Number(item.score).toFixed(1)}%`), node("td", ""));
                const actions = node("div", "table-actions");
                if (item.status !== "COMPLETED") actions.append(button("Submit", "submit-assignment", { id: item.id }, "btn btn-small btn-primary"));
                else if (item.validationStatus !== "VALIDATED" && item.validationStatus !== "REJECTED") actions.append(button("Validate", "review-assessment", { id: item.id, decision: "validate" }, "btn btn-small btn-primary"), button("Reject", "review-assessment", { id: item.id, decision: "reject" }, "btn btn-small btn-danger"));
                else actions.append(status(item.validationStatus));
                row.lastChild.append(actions); fragment.append(row);
            });
            body.replaceChildren(fragment);
        } catch (error) { emptyRow($("assignmentRows"), 4, error.message); }
    }

    function addAssessmentQuestion(container) {
        const questionKey = ++state.questionSequence;
        const block = node("div", "repeat-block question-block");
        block.dataset.questionKey = String(questionKey);
        const head = node("div", "repeat-head");
        head.append(node("strong", "", `Question ${questionKey}`), button("Remove", "remove-question", {}, "btn btn-small btn-danger"));
        const grid = node("div", "form-grid");
        formField(grid, { name: "questionText", label: "Question", type: "textarea", required: true, span: true });
        formField(grid, { name: "points", label: "Points", type: "number", required: true, min: 1, max: 100, value: 1 });
        block.append(head, grid);
        const optionsWrap = node("div", "options-list");
        const optionHead = node("div", "repeat-head"); optionHead.style.marginTop = "12px";
        optionHead.append(node("strong", "", "Answer options"), button("＋ Option", "add-assessment-option", {}, "btn btn-small"));
        block.append(optionHead, optionsWrap);
        addAssessmentOption(optionsWrap, true);
        addAssessmentOption(optionsWrap, false);
        container.append(block);
    }

    function addAssessmentOption(container, correct = false) {
        const row = node("div", "option-row");
        const input = node("input", "field-control"); input.type = "text"; input.required = true; input.maxLength = 1000; input.placeholder = `Option ${container.children.length + 1}`; input.dataset.optionText = "true";
        const radioWrap = node("label", "field-help"); const radio = node("input"); radio.type = "radio"; radio.name = `correct-${container.closest(".question-block").dataset.questionKey}`; radio.checked = correct; radioWrap.append(radio, document.createTextNode(" Correct"));
        row.append(input, radioWrap, button("×", "remove-assessment-option", {}, "btn btn-icon btn-small btn-danger"));
        container.append(row);
    }

    function openAssessmentForm() {
        openDialog({
            title: "Create assessment", subtitle: "Build a multiple-choice question set and publish it for assignment.", submitLabel: "Publish assessment", scrollable: true,
            build: (body) => {
                const grid = node("div", "form-grid");
                formField(grid, { name: "title", label: "Assessment title", required: true, maxLength: 200 });
                formField(grid, { name: "durationMinutes", label: "Duration (minutes)", type: "number", min: 1, max: 600 });
                formField(grid, { name: "description", label: "Description", type: "textarea", span: true, maxLength: 2000 });
                body.append(grid);
                const heading = node("div", "repeat-head"); heading.style.marginTop = "15px";
                heading.append(node("strong", "", "Questions"), button("＋ Add question", "add-assessment-question", {}, "btn btn-small"));
                body.append(heading);
                const list = node("div", "question-list"); body.append(list); addAssessmentQuestion(list);
                return () => {
                    const questions = Array.from(list.querySelectorAll(".question-block")).map((block) => ({
                        questionText: block.querySelector('[name="questionText"]').value.trim(),
                        points: Number(block.querySelector('[name="points"]').value || 1),
                        options: Array.from(block.querySelectorAll(".option-row")).map((row) => ({ optionText: row.querySelector("[data-option-text]").value.trim(), correct: row.querySelector('input[type="radio"]').checked })).filter((option) => option.optionText)
                    })).filter((question) => question.questionText);
                    return { title: $("dialogForm").elements.namedItem("title").value.trim(), description: $("dialogForm").elements.namedItem("description").value.trim() || null, durationMinutes: nullableNumber($("dialogForm").elements.namedItem("durationMinutes").value), questions };
                };
            },
            onSubmit: async (data) => {
                if (!data.questions.length) throw new Error("Add at least one question.");
                for (const [index, question] of data.questions.entries()) {
                    if (question.options.length < 2) throw new Error(`Question ${index + 1} needs at least two answer options.`);
                    if (!question.options.some((option) => option.correct)) throw new Error(`Choose the correct option for question ${index + 1}.`);
                }
                const created = await api("/api/assessments", { method: "POST", body: data });
                toast("Assessment published."); closeDialog(); state.selectedAssessment = String(created.id); await loadLearning();
            }
        });
    }

    function openAssignAssessment(assessmentId) {
        openFieldsDialog({ title: "Assign assessment", subtitle: "Choose an employee to receive this question set.", submitLabel: "Create assignment", fields: [{ name: "employeeId", label: "Employee", type: "select", required: true, options: optionsForPeople(false) }], onSubmit: async (data) => {
            await api(`/api/assessments/${assessmentId}/assign?employeeId=${encodeURIComponent(data.employeeId)}`, { method: "POST" });
            toast("Assessment assigned."); closeDialog(); $("assignmentAssessment").value = String(assessmentId); await loadAssignments(assessmentId);
        } });
    }

    async function submitAssignment(id, employeeDashboard = false) {
        try {
            const assignment = await api(`/api/employee-assessments/${id}`);
            const assessment = await api(`/api/assessments/${assignment.assessmentId}`);
            openDialog({ title: "Submit assessment", subtitle: `${assignment.employeeName} · ${assessment.title}`, submitLabel: "Submit answers", scrollable: true, build: (body) => {
                if (!assessment.questions?.length) { body.append(node("div", "notice notice-warning", "This assessment has no questions and cannot be submitted.")); return () => ({ answers: [] }); }
                const answerControls = [];
                assessment.questions.forEach((question, index) => {
                    const block = node("section", "repeat-block"); block.append(node("div", "dialog-section-title", `${index + 1}. ${question.questionText} · ${question.points || 0} pt`));
                    const groupName = `answer-${question.id}`;
                    (question.options || []).forEach((option) => {
                        const label = node("label", "answer-option");
                        const radio = node("input"); radio.type = "radio"; radio.name = groupName; radio.value = String(option.id);
                        label.append(radio, node("span", "", option.optionText)); block.append(label);
                    });
                    answerControls.push({ questionId: question.id, groupName }); body.append(block);
                });
                return () => ({ answers: answerControls.map((item) => ({ questionId: item.questionId, optionId: nullableNumber($("dialogForm").elements.namedItem(item.groupName)?.value) })) });
            }, onSubmit: async (data) => {
                await api(`/api/employee-assessments/${id}/submit`, { method: "POST", body: data });
                toast("Assessment submitted."); closeDialog();
                if (employeeDashboard) await loadEmployeeDashboard();
                else await loadAssignments(state.selectedAssessment);
            } });
        } catch (error) { toast(error.message, "error"); }
    }

    async function reviewAssessment(id, decision) {
        const reviewerEmployeeId = getReviewerId();
        const word = decision === "validate" ? "validate" : "reject";
        if (!window.confirm(`Are you sure you want to ${word} this assessment result?`)) return;
        await api(`/api/employee-assessments/${id}/${decision}`, { method: "PATCH", body: { validatorEmployeeId: reviewerEmployeeId } });
        toast(`Assessment result ${decision === "validate" ? "validated" : "rejected"}.`);
        await loadAssignments(state.selectedAssessment);
    }

    async function loadOpportunities() {
        try {
            state.opportunities = await api("/api/opportunities");
            renderOpportunities(state.opportunities);
            if (state.selectedOpportunity && state.opportunities.some((item) => String(item.id) === String(state.selectedOpportunity))) await loadOpportunityMatches(state.selectedOpportunity);
            else if (state.opportunities.length) await selectOpportunity(state.opportunities[0].id);
            else {
                state.selectedOpportunity = null;
                $("matchPanelTitle").textContent = "Candidate matches";
                $("matchPanelHint").textContent = "Create an opportunity to inspect saved matches or recalculate fit.";
                $("runMatching").disabled = true; $("runMatching").dataset.id = "";
                emptyRow($("opportunityMatchRows"), 5, "Create an opportunity to start matching.");
            }
        } catch (error) { emptyRow($("opportunityRows"), 5, error.message); }
    }

    function renderOpportunities(items) {
        const rows = asList(items); $("opportunityCount").textContent = `${numberFormat.format(rows.filter((item) => item.status === "OPEN").length)} OPEN`;
        const body = $("opportunityRows");
        if (!rows.length) { emptyRow(body, 5, "No opportunities yet. Create an internal role and define its skill requirements."); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const row = node("tr"); row.dataset.selected = String(item.id) === String(state.selectedOpportunity);
            const requirementCell = node("td");
            if (item.requirements?.length) {
                const tags = node("div", "tag-list");
                item.requirements.slice(0, 4).forEach((requirement) => tags.append(node("span", "tag tag-blue", `${requirement.skillName} · ${requirement.requiredLevel}`)));
                if (item.requirements.length > 4) tags.append(node("span", "tag", `+${item.requirements.length - 4}`));
                requirementCell.append(tags);
            } else requirementCell.textContent = "No skill requirements";
            row.append(cell(item.title, item.type || "Internal opportunity"), cell(item.departmentName, item.jobTitle), requirementCell, node("td", "", "")); row.lastChild.append(status(item.status));
            const actions = node("td", "table-actions");
            actions.append(button("View matches", "view-opportunity", { id: item.id }, "btn btn-small btn-primary"), button("Run", "run-opportunity-match", { id: item.id }));
            row.append(actions); fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    async function selectOpportunity(id) {
        state.selectedOpportunity = String(id);
        renderOpportunities(state.opportunities || []);
        const item = (state.opportunities || []).find((opportunity) => String(opportunity.id) === String(id));
        $("matchPanelTitle").textContent = item ? item.title : "Candidate matches";
        const requirementSummary = (item?.requirements || []).map((requirement) => `${requirement.skillName} ${requirement.requiredLevel || ""}`.trim()).join(" · ");
        $("matchPanelHint").textContent = item ? `${item.departmentName || "All departments"} · ${requirementSummary || "No skill requirements"}` : "Choose an opportunity to inspect saved matches or recalculate fit.";
        $("runMatching").disabled = !item;
        $("runMatching").dataset.id = item ? String(item.id) : "";
        await loadOpportunityMatches(id);
    }

    async function loadOpportunityMatches(id) {
        try {
            const matches = await api(`/api/opportunities/${id}/matches`);
            const body = $("opportunityMatchRows");
            if (!matches.length) { emptyRow(body, 5, "No matches saved yet. Run matching for this opportunity."); return; }
            const fragment = document.createDocumentFragment();
            matches.forEach((match) => {
                const row = node("tr");
                row.append(cell(match.employeeName, `Employee #${match.employeeId}`), cell(match.departmentName), node("td", "", `${Math.round(Number(match.matchScore || 0))}%`), node("td", "", numberFormat.format(Number(match.gapsCount || 0))), node("td", "", ""));
                const decision = row.lastChild;
                decision.append(status(match.matchStatus));
                const actions = node("div", "table-actions");
                const matchStatus = String(match.matchStatus || "").trim().toUpperCase();
                if (matchStatus !== "ACCEPTED") actions.append(button("Accept", "match-status", { id: match.id, status: "ACCEPTED" }, "btn btn-small btn-primary"));
                if (matchStatus !== "REJECTED") actions.append(button("Reject", "match-status", { id: match.id, status: "REJECTED" }, "btn btn-small btn-danger"));
                decision.append(actions); fragment.append(row);
            });
            body.replaceChildren(fragment);
        } catch (error) { emptyRow($("opportunityMatchRows"), 5, error.message); }
    }

    function addOpportunityRequirement(container) {
        const row = node("div", "repeat-row requirement-row");
        const skill = formField(row, { name: "skillId", label: "Required skill", type: "select", options: optionsFrom(state.skills.filter((item) => item.active !== false)), placeholder: "Choose skill" });
        const level = formField(row, { name: "requiredLevelId", label: "Minimum level", type: "select", options: optionsFrom(state.levels), placeholder: "Choose level" });
        const weight = formField(row, { name: "weight", label: "Weight", type: "number", min: 0.01, max: 100, step: "0.01", value: 1 });
        skill.dataset.repeat = "skillId"; level.dataset.repeat = "requiredLevelId"; weight.dataset.repeat = "weight";
        row.append(button("×", "remove-opportunity-requirement", {}, "btn btn-icon btn-small btn-danger"));
        container.append(row);
    }

    function openOpportunityForm() {
        openDialog({ title: "Create opportunity", subtitle: "Define an internal role and the weighted skills required to match people.", submitLabel: "Create & publish", build: (body) => {
            const grid = node("div", "form-grid");
            formField(grid, { name: "title", label: "Opportunity title", required: true, maxLength: 200 });
            formField(grid, { name: "type", label: "Type", type: "select", options: ["INTERNAL", "PROJECT", "TEMPORARY", "OTHER"].map((value) => ({ value, label: value.replace(/_/g, " ") })) });
            formField(grid, { name: "departmentId", label: "Department", type: "select", options: [{ value: "", label: "Any department" }, ...optionsFrom(state.departments)] });
            formField(grid, { name: "jobTitleId", label: "Related job title", type: "select", options: [{ value: "", label: "No linked job title" }, ...optionsFrom(state.jobTitles, "title")] });
            formField(grid, { name: "openDate", label: "Open date", type: "date" });
            formField(grid, { name: "closeDate", label: "Close date", type: "date" });
            formField(grid, { name: "description", label: "Description", type: "textarea", span: true, maxLength: 2000 });
            body.append(grid);
            const head = node("div", "repeat-head"); head.style.marginTop = "15px"; head.append(node("strong", "", "Weighted skill requirements"), button("＋ Add skill", "add-opportunity-requirement", {}, "btn btn-small"));
            body.append(head); const list = node("div", "requirements-list"); body.append(list); addOpportunityRequirement(list);
            return () => ({
                title: $("dialogForm").elements.namedItem("title").value.trim(), type: nullableText($("dialogForm").elements.namedItem("type").value),
                departmentId: nullableNumber($("dialogForm").elements.namedItem("departmentId").value), jobTitleId: nullableNumber($("dialogForm").elements.namedItem("jobTitleId").value),
                openDate: nullableText($("dialogForm").elements.namedItem("openDate").value), closeDate: nullableText($("dialogForm").elements.namedItem("closeDate").value),
                description: nullableText($("dialogForm").elements.namedItem("description").value.trim()),
                requirements: Array.from(list.querySelectorAll(".requirement-row")).map((row) => ({ skillId: nullableNumber(row.querySelector('[data-repeat="skillId"]').value), requiredLevelId: nullableNumber(row.querySelector('[data-repeat="requiredLevelId"]').value), weight: Number(row.querySelector('[data-repeat="weight"]').value || 1) })).filter((item) => item.skillId && item.requiredLevelId)
            });
        }, onSubmit: async (data) => {
            if (!data.requirements.length) throw new Error("Add at least one complete skill requirement.");
            await api("/api/opportunities", { method: "POST", body: data });
            toast("Opportunity created."); closeDialog(); await loadOpportunities(); await loadOverview();
        } });
    }

    async function runOpportunityMatch(id) {
        const matches = await api(`/api/opportunities/${id}/match`, { method: "POST" });
        toast(`${numberFormat.format(matches.length)} candidate matches calculated.`);
        state.opportunities = await api("/api/opportunities"); renderOpportunities(state.opportunities); await selectOpportunity(id); await loadOverview();
    }

    async function changeMatchStatus(id, statusValue) {
        await api(`/api/opportunity-matches/${id}/status`, { method: "PATCH", body: { status: statusValue } });
        toast(`Candidate marked ${statusValue.toLowerCase()}.`);
        await loadOpportunityMatches(state.selectedOpportunity); await loadOverview();
    }

    async function analyzeGap(employeeId = null) {
        const personId = employeeId || Number($("gapEmployee").value);
        const jobTitleId = Number($("gapJobTitle").value);
        if (!personId || !jobTitleId) throw new Error("Choose both an employee and a target job title.");
        const historyPath = `/api/employees/${personId}/skill-gap`;
        const historyBefore = await api(historyPath);
        const previousIds = new Set(historyBefore.map((item) => String(item.id)));
        let result;
        let restoredFromHistory = false;
        try {
            result = await api(`${historyPath}?targetJobTitleId=${jobTitleId}`, { method: "POST" });
        } catch (error) {
            if (error.name !== "StaffConnectionError") throw error;
            const latestHistory = await api(historyPath);
            result = latestHistory.find((item) => !previousIds.has(String(item.id)) && Number(item.targetJobTitleId) === jobTitleId);
            if (!result) throw new Error(`${error.message} No new analysis was saved, so you can safely try again.`);
            restoredFromHistory = true;
            toast("The analysis completed; its saved result was restored after a connection interruption.", "info");
        }
        renderIndividualGap(result);
        if (!restoredFromHistory) toast("Skill-gap analysis completed.");
        if (employeeId) { closeDialog(); openEmployeeGapHistory(employeeId, result); }
    }

    function renderIndividualGap(result) {
        const target = $("gapResult"); target.replaceChildren();
        const summary = node("div", "metric-strip");
        [["Employee", result.employeeName], ["Target role", result.targetJobTitle], ["Skill gaps", result.gapsCount]].forEach(([label, value]) => {
            const tile = node("div", "mini-stat"); tile.append(node("div", "mini-stat-label", label), node("div", "mini-stat-value", value ?? "—")); summary.append(tile);
        });
        target.append(summary, node("p", "muted", result.summary || "Skill-gap analysis saved."));
        const table = node("table", "data-table"); const head = node("thead"); const header = node("tr"); ["Skill", "Current score", "Required score", "Gap"].forEach((label) => header.append(node("th", "", label))); head.append(header);
        const body = node("tbody");
        if (!result.gaps?.length) emptyRow(body, 4, "No skill gaps for this target role.");
        else result.gaps.forEach((gap) => { const row = node("tr"); row.append(cell(gap.skillName), node("td", "", gap.currentScore ?? 0), node("td", "", gap.requiredScore ?? "—"), node("td", "", gap.gap ?? "—")); body.append(row); });
        table.append(head, body); const wrap = node("div", "data-table-wrap"); wrap.style.marginTop = "12px"; wrap.append(table); target.append(wrap);
    }

    async function openEmployeeGapHistory(employeeId, justCreated = null) {
        const histories = justCreated ? [justCreated] : await api(`/api/employees/${employeeId}/skill-gap`);
        openDialog({ title: "Employee skill-gap history", subtitle: `Saved role comparisons for employee #${employeeId}.`, readOnly: true, build: (body) => {
            if (!histories.length) body.append(node("div", "empty-state", "No skill-gap analyses saved."));
            histories.forEach((item) => {
                const card = node("section", "repeat-block"); card.append(node("div", "dialog-section-title", `${item.targetJobTitle} · ${item.gapsCount} gaps · ${formatDate(item.analysisDate)}`), node("p", "muted", item.summary || ""));
                (item.gaps || []).forEach((gap) => card.append(node("div", "tag-list", `${gap.skillName}: ${gap.currentScore} / ${gap.requiredScore}`)));
                body.append(card);
            }); return () => ({});
        } });
    }

    function openEmployeeGapForm(employeeId) {
        openFieldsDialog({ title: "Analyze employee skill gaps", subtitle: `Compare employee #${employeeId} with a target job title.`, submitLabel: "Run analysis", fields: [
            { name: "targetJobTitleId", label: "Target job title", type: "select", required: true, options: optionsFrom(state.jobTitles, "title") }
        ], onSubmit: async (data) => {
            const result = await api(`/api/employees/${employeeId}/skill-gap?targetJobTitleId=${encodeURIComponent(data.targetJobTitleId)}`, { method: "POST" });
            toast("Skill-gap analysis completed."); closeDialog(); await openEmployeeGapHistory(employeeId, result);
        } });
    }

    async function loadProjects() {
        try {
            state.projects = await api("/api/projects");
            renderProjects(state.projects);
            if (state.selectedProject && state.projects.some((item) => String(item.id) === String(state.selectedProject))) await selectProject(state.selectedProject);
            else if (state.projects.length) await selectProject(state.projects[0].id);
            else {
                state.selectedProject = null;
                $("addProjectMember").disabled = true; $("addProjectMember").removeAttribute("data-id");
                $("projectDetailTitle").textContent = "Project details";
                $("projectDetailHint").textContent = "Select a project to manage its skills and team.";
                $("projectDetailBody").replaceChildren(node("div", "empty-state", "Create a project to track its required skills and team."));
            }
        } catch (error) { emptyRow($("projectRows"), 6, error.message); }
    }

    function renderProjects(items) {
        const rows = asList(items); $("projectCount").textContent = `${numberFormat.format(rows.length)} PROJECTS`;
        if (!rows.length) { emptyRow($("projectRows"), 6, "No projects have been created yet."); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const row = node("tr"); row.dataset.selected = String(item.id) === String(state.selectedProject);
            row.append(cell(item.name, item.description), cell(item.departmentName), cell(`${formatDate(item.startDate)} – ${formatDate(item.endDate)}`), node("td", "", numberFormat.format(item.memberCount || 0)), node("td", "", "")); row.lastChild.append(status(item.status));
            const actions = node("td", "table-actions"); actions.append(button("Open", "view-project", { id: item.id }, "btn btn-small btn-primary"), button("Edit", "edit-project", { id: item.id }), button("Delete", "delete-project", { id: item.id }, "btn btn-small btn-danger")); row.append(actions); fragment.append(row);
        });
        $("projectRows").replaceChildren(fragment);
    }

    async function selectProject(id, revealDetails = false) {
        const requestId = ++state.projectSelectionSequence;
        const previousSelection = state.selectedProject;
        state.selectedProject = String(id);
        updateSelectedProjectRow(id);
        let project;
        let members;
        try {
            [project, members] = await Promise.all([
                api(`/api/projects/${id}`),
                api(`/api/projects/${id}/members`)
            ]);
        } catch (error) {
            if (requestId !== state.projectSelectionSequence) return;
            state.selectedProject = previousSelection;
            updateSelectedProjectRow(previousSelection);
            throw error;
        }
        if (requestId !== state.projectSelectionSequence) return;
        $("projectDetailTitle").textContent = project.name;
        $("projectDetailHint").textContent = `${project.departmentName || "Unassigned department"} · ${members.length} team members`;
        $("addProjectMember").disabled = false; $("addProjectMember").dataset.id = String(id);
        const body = $("projectDetailBody"); body.replaceChildren();
        const actions = node("div", "action-group"); actions.append(button("＋ Add skill", "add-project-skill", { id }, "btn btn-small btn-primary")); body.append(actions);
        const skillHeading = node("div", "dialog-section-title", "Required skills"); skillHeading.style.marginTop = "14px"; body.append(skillHeading);
        const skillList = node("div", "tag-list");
        (project.skills || []).forEach((skill) => { const item = node("div", "tag tag-blue", `${skill.skillName} · ${skill.requiredLevel}`); item.append(button("×", "remove-project-skill", { id: skill.id }, "btn btn-icon btn-small btn-subtle")); skillList.append(item); });
        if (!project.skills?.length) skillList.append(node("span", "muted", "No skill requirements added.")); body.append(skillList);
        const memberTitle = node("div", "dialog-section-title", "Project team"); memberTitle.style.marginTop = "17px"; body.append(memberTitle);
        const table = node("table", "data-table"); const thead = node("thead"); const tr = node("tr"); ["Employee", "Role", "Allocation", "Dates", ""].forEach((label) => tr.append(node("th", "", label))); thead.append(tr);
        const tbody = node("tbody");
        if (!members.length) emptyRow(tbody, 5, "No project members assigned yet.");
        else members.forEach((member) => { const row = node("tr"); row.append(cell(member.employeeName), cell(member.roleDescription), node("td", "", `${Number(member.allocationPercent || 0)}%`), node("td", "", `${formatDate(member.startDate)} – ${formatDate(member.endDate)}`)); const action = node("td", ""); action.append(button("Remove", "remove-project-member", { id: member.id }, "btn btn-small btn-danger")); row.append(action); tbody.append(row); });
        table.append(thead, tbody); const wrap = node("div", "data-table-wrap"); wrap.style.marginTop = "4px"; wrap.append(table); body.append(wrap);
        if (revealDetails) openProjectDetailsDialog(project, members);
    }

    function updateSelectedProjectRow(id) {
        $("projectRows").querySelectorAll("tr").forEach((row) => {
            const openButton = row.querySelector('[data-action="view-project"]');
            row.dataset.selected = Boolean(openButton) && String(openButton.dataset.id) === String(id);
        });
    }

    function openProjectDetailsDialog(project, members) {
        openDialog({
            title: project.name,
            subtitle: `Project #${project.id} · ${project.departmentName || "Unassigned department"}`,
            readOnly: true,
            scrollable: true,
            build: (body) => {
                const summary = node("div", "metric-strip");
                [["Status", project.status], ["Team members", members.length], ["Department", project.departmentName || "Unassigned"]]
                    .forEach(([label, value]) => {
                        const stat = node("div", "mini-stat");
                        stat.append(node("div", "mini-stat-label", label), node("div", "mini-stat-value", value));
                        summary.append(stat);
                    });
                body.append(summary, node("p", "muted", project.description || "No project description provided."));

                const overview = node("dl", "detail-list");
                [["Start date", formatDate(project.startDate)], ["End date", formatDate(project.endDate)], ["Project ID", project.id], ["Status", project.status]]
                    .forEach(([label, value]) => {
                        const item = node("div");
                        item.append(node("dt", "", label), node("dd", "", value || "—"));
                        overview.append(item);
                    });
                body.append(overview);

                const skillsSection = node("section", "repeat-block");
                skillsSection.append(node("div", "dialog-section-title", "Required skills"));
                const skills = node("div", "tag-list");
                (project.skills || []).forEach((skill) => skills.append(node("span", "tag tag-blue", `${skill.skillName} · ${skill.requiredLevel}`)));
                if (!project.skills?.length) skills.append(node("span", "muted", "No required skills have been added."));
                skillsSection.append(skills);
                body.append(skillsSection);

                const teamSection = node("section", "repeat-block");
                const teamHeading = node("div", "repeat-head");
                teamHeading.append(node("strong", "", "Project team"), button("＋ Add member", "add-project-member", { id: project.id }, "btn btn-small"));
                teamSection.append(teamHeading);
                if (!members.length) {
                    teamSection.append(node("div", "muted", "No team members are assigned yet."));
                } else {
                    const wrap = node("div", "data-table-wrap");
                    const table = node("table", "data-table");
                    const thead = node("thead");
                    const header = node("tr");
                    ["Employee", "Role", "Allocation", "Dates"].forEach((label) => header.append(node("th", "", label)));
                    thead.append(header);
                    const tbody = node("tbody");
                    members.forEach((member) => {
                        const row = node("tr");
                        row.append(
                            cell(member.employeeName),
                            cell(member.roleDescription),
                            node("td", "", `${Number(member.allocationPercent || 0)}%`),
                            node("td", "", `${formatDate(member.startDate)} – ${formatDate(member.endDate)}`)
                        );
                        tbody.append(row);
                    });
                    table.append(thead, tbody);
                    wrap.append(table);
                    teamSection.append(wrap);
                }
                body.append(teamSection);

                const actions = node("div", "action-group");
                actions.style.marginTop = "13px";
                actions.append(button("＋ Add required skill", "add-project-skill", { id: project.id }, "btn btn-small btn-primary"));
                body.append(actions);
                return () => ({});
            }
        });
    }

    function openProjectForm(project = null) {
        const fields = [
            { name: "name", label: "Project name", required: true, maxLength: 200 },
            { name: "status", label: "Status", type: "select", options: ["PLANNED", "ACTIVE", "COMPLETED", "CANCELLED"].map((value) => ({ value, label: value })) },
            { name: "departmentId", label: "Department", type: "select", options: [{ value: "", label: "No department" }, ...optionsFrom(state.departments)] },
            { name: "startDate", label: "Start date", type: "date" },
            { name: "endDate", label: "End date", type: "date" },
            { name: "description", label: "Description", type: "textarea", span: true, maxLength: 2000 }
        ];
        openFieldsDialog({ title: project ? "Edit project" : "Create project", subtitle: "Maintain the project record. Skills and team members can be managed from its details panel.", fields, values: project ? { name: project.name, status: project.status, departmentId: project.departmentId, startDate: project.startDate, endDate: project.endDate, description: project.description } : { status: "PLANNED" }, onSubmit: async (data) => {
            const payload = { ...data, departmentId: nullableNumber(data.departmentId), startDate: nullableText(data.startDate), endDate: nullableText(data.endDate), description: nullableText(data.description), skills: project?.skills?.map((item) => ({ skillId: item.skillId, requiredLevelId: item.requiredLevelId })) || [] };
            const saved = await api(project ? `/api/projects/${project.id}` : "/api/projects", { method: project ? "PUT" : "POST", body: payload });
            toast(project ? "Project updated." : "Project created."); closeDialog(); state.selectedProject = String(saved.id); await loadProjects(); await loadCatalogs(true);
        } });
    }

    function openProjectMemberForm(projectId) {
        openFieldsDialog({ title: "Assign project member", subtitle: "Add a person to the project with an allocation and date range.", submitLabel: "Assign to project", fields: [
            { name: "employeeId", label: "Employee", type: "select", required: true, options: optionsForPeople(false) },
            { name: "allocationPercent", label: "Allocation (%)", type: "number", min: 0, max: 100, step: "0.01", value: 100, required: true },
            { name: "roleDescription", label: "Project role", maxLength: 500 },
            { name: "startDate", label: "Start date", type: "date" },
            { name: "endDate", label: "End date", type: "date" }
        ], onSubmit: async (data) => {
            await api(`/api/projects/${projectId}/members`, { method: "POST", body: { employeeId: Number(data.employeeId), allocationPercent: data.allocationPercent, roleDescription: nullableText(data.roleDescription), startDate: nullableText(data.startDate), endDate: nullableText(data.endDate) } });
            toast("Project member assigned."); closeDialog(); await loadProjects();
        } });
    }

    function openProjectSkillForm(projectId) {
        openFieldsDialog({ title: "Add project skill", subtitle: "Define a capability and minimum proficiency for this project.", fields: [
            { name: "skillId", label: "Skill", type: "select", required: true, options: optionsFrom(state.skills.filter((item) => item.active !== false)) },
            { name: "requiredLevelId", label: "Required level", type: "select", required: true, options: optionsFrom(state.levels) }
        ], onSubmit: async (data) => { await api(`/api/projects/${projectId}/skills`, { method: "POST", body: { skillId: Number(data.skillId), requiredLevelId: Number(data.requiredLevelId) } }); toast("Project skill added."); closeDialog(); await selectProject(projectId); } });
    }

    async function loadPlanning() {
        if (!$("capacityDate").value) $("capacityDate").value = dateToday();
        const results = await Promise.allSettled([api("/api/forecasts"), api("/api/allocations"), loadCapacity(false), api("/api/projects"), api("/api/opportunities")]);
        if (results[0].status === "fulfilled") renderForecasts(results[0].value); else emptyRow($("forecastRows"), 6, results[0].reason.message);
        if (results[1].status === "fulfilled") renderAllocations(results[1].value); else emptyRow($("allocationRows"), 5, results[1].reason.message);
        if (results[2].status === "rejected") emptyRow($("capacityRows"), 5, results[2].reason.message);
        if (results[3].status === "fulfilled") state.projects = results[3].value;
        if (results[4].status === "fulfilled") state.opportunities = results[4].value;
    }

    function renderForecasts(items) {
        const rows = asList(items); $("forecastCount").textContent = `${numberFormat.format(rows.length)} FORECASTS`;
        const body = $("forecastRows");
        if (!rows.length) { emptyRow(body, 6, "No forecast scenarios yet. Create one with a horizon and at least one demand line."); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const row = node("tr");
            row.append(cell(item.name, `Scenario #${item.id}`), cell(`${formatDate(item.horizonStart)} – ${formatDate(item.horizonEnd)}`), cell(item.departmentName), node("td", "", numberFormat.format((item.lines || []).length)), node("td", "", "")); row.lastChild.append(status(item.status));
            const actions = node("td", "table-actions");
            if (item.status !== "ACTIVE") actions.append(button("Activate", "forecast-status", { id: item.id, status: "ACTIVE" }));
            if (item.status !== "COMPLETED") actions.append(button("Complete", "forecast-status", { id: item.id, status: "COMPLETED" }));
            row.append(actions); fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    async function loadCapacity(generate) {
        const date = $("capacityDate").value || dateToday();
        const rows = generate
            ? await api(`/api/capacity-snapshots/generate?date=${encodeURIComponent(date)}`, { method: "POST" })
            : await api(`/api/capacity-snapshots?date=${encodeURIComponent(date)}`);
        renderCapacityRows(rows);
        return rows;
    }

    function renderCapacityRows(items) {
        const rows = asList(items); const body = $("capacityRows");
        if (!rows.length) { emptyRow(body, 5, "No capacity snapshot exists for this date. Generate one to calculate team capacity."); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const utilization = Number(item.utilizationPercent || 0);
            const row = node("tr");
            row.append(cell(item.departmentName, item.jobTitle || "All roles"), node("td", "", numberFormat.format(Number(item.headcount || 0))), node("td", "", Number(item.availableHours || 0).toLocaleString()), node("td", "", Number(item.allocatedHours || 0).toLocaleString()), node("td", "", ""));
            row.lastChild.append(node("span", "", `${utilization.toFixed(1)}%`));
            if (utilization > 100) row.lastChild.append(node("span", "cell-secondary", "Above 100% · review allocation calculation"));
            fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    function renderAllocations(items) {
        const rows = asList(items); const body = $("allocationRows");
        if (!rows.length) { emptyRow(body, 5, "No employee allocations have been recorded."); return; }
        const fragment = document.createDocumentFragment();
        rows.slice(0, 250).forEach((item) => {
            const assignment = item.projectName || item.opportunityTitle || "Unlinked allocation";
            const row = node("tr");
            row.append(cell(item.employeeName, `Employee #${item.employeeId}`), cell(assignment), cell(`${formatDate(item.startDate)} – ${formatDate(item.endDate)}`), node("td", "", `${Number(item.allocationPercent || 0)}%`), node("td", "", "")); row.lastChild.append(status(item.status));
            fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    function addForecastLine(container) {
        const row = node("div", "repeat-row forecast-line-row");
        const job = formField(row, { name: "jobTitleId", label: "Job title", type: "select", options: [{ value: "", label: "Any role" }, ...optionsFrom(state.jobTitles, "title")] });
        const skill = formField(row, { name: "skillId", label: "Skill", type: "select", options: [{ value: "", label: "Any skill" }, ...optionsFrom(state.skills.filter((item) => item.active !== false))] });
        const level = formField(row, { name: "requiredLevelId", label: "Level", type: "select", options: [{ value: "", label: "Any level" }, ...optionsFrom(state.levels)] });
        const start = formField(row, { name: "periodStart", label: "Demand starts", type: "date", value: dateToday(), required: true });
        const end = formField(row, { name: "periodEnd", label: "Demand ends", type: "date", value: dateToday(), required: true });
        const count = formField(row, { name: "requiredHeadcount", label: "People needed", type: "number", min: 1, max: 10000, value: 1, required: true });
        const notes = formField(row, { name: "notes", label: "Notes", maxLength: 1000 });
        [job, skill, level, start, end, count, notes].forEach((control) => control.dataset.repeat = control.name);
        row.append(button("×", "remove-forecast-line", {}, "btn btn-icon btn-small btn-danger")); container.append(row);
    }

    function openForecastForm() {
        openDialog({ title: "Create demand forecast", subtitle: "Create a planning horizon and at least one dated demand line.", submitLabel: "Save forecast", build: (body) => {
            const grid = node("div", "form-grid");
            formField(grid, { name: "name", label: "Scenario name", required: true, maxLength: 200 });
            formField(grid, { name: "departmentId", label: "Department", type: "select", options: [{ value: "", label: "All departments" }, ...optionsFrom(state.departments)] });
            formField(grid, { name: "horizonStart", label: "Horizon start", type: "date", required: true, value: dateToday() });
            formField(grid, { name: "horizonEnd", label: "Horizon end", type: "date", required: true });
            body.append(grid);
            const head = node("div", "repeat-head"); head.style.marginTop = "14px"; head.append(node("strong", "", "Demand lines"), button("＋ Add line", "add-forecast-line", {}, "btn btn-small")); body.append(head);
            const list = node("div", "forecast-lines"); body.append(list); addForecastLine(list);
            return () => ({
                name: $("dialogForm").elements.namedItem("name").value.trim(), departmentId: nullableNumber($("dialogForm").elements.namedItem("departmentId").value),
                horizonStart: $("dialogForm").elements.namedItem("horizonStart").value, horizonEnd: $("dialogForm").elements.namedItem("horizonEnd").value,
                lines: Array.from(list.querySelectorAll(".forecast-line-row")).map((row) => ({
                    jobTitleId: nullableNumber(row.querySelector('[data-repeat="jobTitleId"]').value), skillId: nullableNumber(row.querySelector('[data-repeat="skillId"]').value),
                    requiredLevelId: nullableNumber(row.querySelector('[data-repeat="requiredLevelId"]').value), periodStart: row.querySelector('[data-repeat="periodStart"]').value,
                    periodEnd: row.querySelector('[data-repeat="periodEnd"]').value, requiredHeadcount: Number(row.querySelector('[data-repeat="requiredHeadcount"]').value || 0), notes: nullableText(row.querySelector('[data-repeat="notes"]').value)
                }))
            });
        }, onSubmit: async (data) => {
            if (data.horizonEnd < data.horizonStart) throw new Error("The horizon end must be on or after the horizon start.");
            if (!data.lines.length || data.lines.some((line) => !line.periodStart || !line.periodEnd || line.requiredHeadcount < 1)) throw new Error("Each demand line needs dates and a headcount of at least one.");
            if (data.lines.some((line) => line.periodEnd < line.periodStart)) throw new Error("A demand line ends before it starts.");
            await api("/api/forecasts", { method: "POST", body: data }); toast("Demand forecast created."); closeDialog(); await loadPlanning();
        } });
    }

    function openAllocationForm() {
        openFieldsDialog({ title: "Create allocation", subtitle: "Commit part of an employee's capacity to a project or opportunity.", submitLabel: "Create allocation", fields: [
            { name: "employeeId", label: "Employee", type: "select", required: true, options: optionsForPeople(false) },
            { name: "allocationPercent", label: "Allocation (%)", type: "number", min: 0, max: 100, step: "0.01", required: true, value: 100 },
            { name: "projectId", label: "Project", type: "select", options: [{ value: "", label: "No project" }, ...optionsFrom(state.projects || [], "name")] },
            { name: "opportunityId", label: "Opportunity", type: "select", options: [{ value: "", label: "No opportunity" }, ...optionsFrom(state.opportunities || [], "title")] },
            { name: "startDate", label: "Start date", type: "date", required: true, value: dateToday() },
            { name: "endDate", label: "End date", type: "date" },
            { name: "status", label: "Status", type: "select", options: ["PLANNED", "ACTIVE", "COMPLETED", "CANCELLED"].map((value) => ({ value, label: value })) }
        ], values: { status: "PLANNED" }, onSubmit: async (data) => {
            if (!data.projectId && !data.opportunityId) throw new Error("Link the allocation to a project or an opportunity.");
            if (data.endDate && data.endDate < data.startDate) throw new Error("The end date must be on or after the start date.");
            await api("/api/allocations", { method: "POST", body: { employeeId: Number(data.employeeId), projectId: nullableNumber(data.projectId), opportunityId: nullableNumber(data.opportunityId), startDate: data.startDate, endDate: nullableText(data.endDate), allocationPercent: data.allocationPercent, status: data.status || "PLANNED" } });
            toast("Employee allocation created."); closeDialog(); await loadPlanning();
        } });
    }

    async function loadOrganization() {
        const results = await Promise.allSettled([
            api("/api/departments"), api("/api/job-titles"), api("/api/skills"), api("/api/skill-categories"), api("/api/skill-levels"), api("/api/job-requirements" + ($("requirementJobTitle").value ? `?jobTitleId=${encodeURIComponent($("requirementJobTitle").value)}` : ""))
        ]);
        const [departments, titles, skills, categories, levels, requirements] = results.map((result) => result.status === "fulfilled" ? result.value : []);
        state.departments = departments; state.jobTitles = titles; state.skills = skills; state.categories = categories; state.levels = levels;
        renderDepartments(departments); renderJobTitles(titles); renderTaxonomy(skills, categories, levels); renderRequirements(requirements);
        const errors = results.filter((result) => result.status === "rejected").map((result) => result.reason.message);
        if (errors.length && results.every((result) => result.status === "rejected")) toast(errors[0], "error");
    }

    function renderDepartments(items) {
        const body = $("departmentRows"); if (!items.length) { emptyRow(body, 3, "No departments found or this role cannot access organization records."); return; }
        const fragment = document.createDocumentFragment();
        items.forEach((item) => { const row = node("tr"); row.append(cell(item.name, item.description), node("td", "", numberFormat.format(item.employeeCount || 0))); const actions = node("td", "table-actions"); actions.append(button("Edit", "edit-department", { id: item.id }), button("Delete", "delete-resource", { kind: "department", id: item.id }, "btn btn-small btn-danger")); row.append(actions); fragment.append(row); }); body.replaceChildren(fragment);
    }

    function renderJobTitles(items) {
        const body = $("jobTitleRows"); if (!items.length) { emptyRow(body, 3, "No job titles found or this role cannot access organization records."); return; }
        const fragment = document.createDocumentFragment();
        items.forEach((item) => { const row = node("tr"); row.append(cell(item.title), cell(item.description || "—")); const actions = node("td", "table-actions"); actions.append(button("Edit", "edit-job-title", { id: item.id }), button("Delete", "delete-resource", { kind: "job-title", id: item.id }, "btn btn-small btn-danger")); row.append(actions); fragment.append(row); }); body.replaceChildren(fragment);
    }

    function renderTaxonomy(skills, categories, levels) {
        const body = $("skillRows");
        if (!skills.length) emptyRow(body, 4, "No skills found or this role cannot access the taxonomy.");
        else {
            const fragment = document.createDocumentFragment();
            skills.forEach((item) => {
                const row = node("tr"); row.append(cell(item.name, item.description), cell(item.categoryName), node("td", "", "")); row.lastChild.append(status(item.active === false ? "INACTIVE" : "ACTIVE"));
                const actions = node("td", "table-actions"); actions.append(button("Edit", "edit-skill", { id: item.id }), button("Delete", "delete-resource", { kind: "skill", id: item.id }, "btn btn-small btn-danger")); row.append(actions); fragment.append(row);
            }); body.replaceChildren(fragment);
        }
        const categoryList = $("categoryList"); categoryList.replaceChildren();
        if (!categories.length) categoryList.append(node("span", "muted", "No categories"));
        categories.forEach((item) => {
            const tag = node("div", "tag", item.name); tag.append(button("Edit", "edit-category", { id: item.id }, "btn btn-small btn-subtle"), button("×", "delete-resource", { kind: "category", id: item.id }, "btn btn-icon btn-small btn-subtle")); categoryList.append(tag);
        });
        const levelList = $("levelList"); levelList.replaceChildren();
        if (!levels.length) levelList.append(node("span", "muted", "No proficiency levels"));
        levels.forEach((item) => {
            const tag = node("div", "tag tag-blue", `${item.name} · ${item.scoreValue}`); tag.append(button("Edit", "edit-level", { id: item.id }, "btn btn-small btn-subtle"), button("×", "delete-resource", { kind: "level", id: item.id }, "btn btn-icon btn-small btn-subtle")); levelList.append(tag);
        });
    }

    async function loadRequirements() {
        try {
            const query = $("requirementJobTitle").value ? `?jobTitleId=${encodeURIComponent($("requirementJobTitle").value)}` : "";
            renderRequirements(await api("/api/job-requirements" + query));
        } catch (error) { emptyRow($("requirementRows"), 4, error.message); }
    }

    function renderRequirements(items) {
        const body = $("requirementRows"); if (!items.length) { emptyRow(body, 4, "No job skill requirements configured for this selection."); return; }
        const fragment = document.createDocumentFragment();
        items.forEach((item) => { const row = node("tr"); row.append(cell(item.jobTitle), cell(item.skillName), cell(item.requiredLevel, `Score ${item.scoreValue ?? "—"}`)); const action = node("td", ""); action.append(button("Remove", "delete-resource", { kind: "requirement", id: item.id }, "btn btn-small btn-danger")); row.append(action); fragment.append(row); }); body.replaceChildren(fragment);
    }

    const resourceConfig = {
        department: { base: "/api/departments", title: "department", fields: [{ name: "name", label: "Department name", required: true, maxLength: 100 }, { name: "description", label: "Description", type: "textarea", span: true, maxLength: 1000 }] },
        "job-title": { base: "/api/job-titles", title: "job title", fields: [{ name: "title", label: "Job title", required: true, maxLength: 100 }, { name: "description", label: "Description", type: "textarea", span: true, maxLength: 1000 }] },
        category: { base: "/api/skill-categories", title: "skill category", fields: [{ name: "name", label: "Category name", required: true, maxLength: 100 }, { name: "description", label: "Description", type: "textarea", span: true, maxLength: 1000 }] },
        level: { base: "/api/skill-levels", title: "proficiency level", fields: [{ name: "name", label: "Level name", required: true, maxLength: 50 }, { name: "scoreValue", label: "Score value", type: "number", min: 0, max: 100, required: true }, { name: "description", label: "Description", type: "textarea", span: true, maxLength: 1000 }] },
        skill: { base: "/api/skills", title: "skill", fields: [{ name: "name", label: "Skill name", required: true, maxLength: 150 }, { name: "categoryId", label: "Category", type: "select", required: true, options: optionsFrom(state.categories) }, { name: "active", label: "Active", type: "select", options: [{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }] }, { name: "description", label: "Description", type: "textarea", span: true, maxLength: 1000 }] }
    };

    function openResourceForm(kind, item = null) {
        const config = resourceConfig[kind];
        const fields = config.fields;
        openFieldsDialog({ title: `${item ? "Edit" : "Add"} ${config.title}`, subtitle: `Maintain the ${config.title} record used by STAFF workflows.`, fields, values: item ? { ...item, title: item.title } : kind === "skill" ? { active: "true" } : {}, onSubmit: async (data) => {
            if (kind === "skill") data.active = data.active !== "false";
            if (kind === "level") data.scoreValue = Number(data.scoreValue);
            await api(item ? `${config.base}/${item.id}` : config.base, { method: item ? "PUT" : "POST", body: data });
            toast(`${config.title.charAt(0).toUpperCase() + config.title.slice(1)} ${item ? "updated" : "created"}.`); closeDialog(); await loadCatalogs(true); await loadOrganization();
        } });
    }

    function openRequirementForm() {
        openFieldsDialog({ title: "Add job requirement", subtitle: "Set the proficiency level required for a skill in a job title.", fields: [
            { name: "jobTitleId", label: "Job title", type: "select", required: true, options: optionsFrom(state.jobTitles, "title") },
            { name: "skillId", label: "Skill", type: "select", required: true, options: optionsFrom(state.skills.filter((item) => item.active !== false)) },
            { name: "requiredLevelId", label: "Required level", type: "select", required: true, options: optionsFrom(state.levels) }
        ], onSubmit: async (data) => { await api("/api/job-requirements", { method: "POST", body: { jobTitleId: Number(data.jobTitleId), skillId: Number(data.skillId), requiredLevelId: Number(data.requiredLevelId) } }); toast("Job requirement added."); closeDialog(); await loadOrganization(); } });
    }

    async function deleteResource(kind, id) {
        const paths = { department: "/api/departments", "job-title": "/api/job-titles", skill: "/api/skills", category: "/api/skill-categories", level: "/api/skill-levels", requirement: "/api/job-requirements" };
        const label = resourceConfig[kind]?.title || "requirement";
        if (!window.confirm(`Delete this ${label}? This action cannot be undone.`)) return;
        await api(`${paths[kind]}/${id}`, { method: "DELETE" }); toast(`${label.charAt(0).toUpperCase() + label.slice(1)} deleted.`); await loadCatalogs(true); await loadOrganization();
    }

    async function loadInsights() {
        await Promise.allSettled([loadMatrix(), loadGaps()]);
    }

    async function loadMatrix() {
        const params = new URLSearchParams({ page: String(state.matrixPage), size: "25" });
        if ($("matrixDepartment").value) params.set("departmentId", $("matrixDepartment").value);
        if ($("matrixSkill").value) params.set("skillId", $("matrixSkill").value);
        if ($("matrixStatus").value) params.set("status", $("matrixStatus").value);
        try {
            const page = await api("/api/dashboard/skill-matrix?" + params.toString());
            state.matrixTotal = Number(page.totalElements || 0); renderMatrix(asList(page.content));
            updatePager("matrixPagerLabel", state.matrixPage, state.matrixTotal, 25);
        } catch (error) { emptyRow($("matrixRows"), 7, error.message); $("matrixPagerLabel").textContent = "Skill matrix unavailable"; }
    }

    function renderMatrix(items) {
        const body = $("matrixRows"); if (!items.length) { emptyRow(body, 7, "No skill evidence matches these filters."); return; }
        const fragment = document.createDocumentFragment();
        items.forEach((item) => { const row = node("tr"); row.append(cell(item.employee_name, `Employee #${item.employee_id}`), cell(item.department_name), cell(item.category_name), cell(item.skill_name), cell(item.proficiency_level, `Score ${item.proficiency_score ?? "—"}`), cell(item.assessor_type), node("td", "", "")); row.lastChild.append(status(item.validation_status)); fragment.append(row); }); body.replaceChildren(fragment);
    }

    async function loadGaps() {
        const params = new URLSearchParams({ page: String(state.gapsPage), size: "25" });
        if ($("gapsDepartment").value) params.set("departmentId", $("gapsDepartment").value);
        try {
            const page = await api("/api/dashboard/skill-gaps?" + params.toString());
            state.gapsTotal = Number(page.totalElements || 0); renderGaps(asList(page.content));
            updatePager("gapsPagerLabel", state.gapsPage, state.gapsTotal, 25);
        } catch (error) { emptyRow($("gapsRows"), 7, error.message); $("gapsPagerLabel").textContent = "Skill-gap data unavailable"; }
    }

    function renderGaps(items) {
        const body = $("gapsRows"); if (!items.length) { emptyRow(body, 7, "No role skill gaps were found for this selection."); return; }
        const fragment = document.createDocumentFragment();
        items.forEach((item) => { const row = node("tr"); row.append(cell(item.employee_name, `Employee #${item.employee_id}`), cell(item.department_name), cell(item.target_job_title), cell(item.skill_name), node("td", "", item.current_score ?? 0), node("td", "", item.required_score ?? "—"), node("td", "", numberFormat.format(Number(item.gap || 0)))); fragment.append(row); }); body.replaceChildren(fragment);
    }

    function renderEmployeeMetrics(skills, assessments, projects, gaps) {
        const metrics = [
            ["My skills", numberFormat.format(skills)],
            ["Assessments to complete", numberFormat.format(assessments)],
            ["Project commitments", numberFormat.format(projects)],
            ["Role skill focus", numberFormat.format(gaps)]
        ];
        const fragment = document.createDocumentFragment();
        metrics.forEach(([label, value]) => {
            const card = node("article", "mini-stat");
            card.append(node("div", "mini-stat-label", label), node("div", "mini-stat-value", value));
            fragment.append(card);
        });
        $("employeeMetrics").replaceChildren(fragment);
    }

    function renderEmployeeSkills(items, employeeId, canReport = false) {
        const body = $("employeeSkillRows");
        const records = asList(items);
        state.employeeSkills = records;
        if (!records.length) { emptyRow(body, 4, "No skill evidence yet. Add a skill to start building your profile."); return; }

        const grouped = new Map();
        records.forEach((item) => {
            const key = String(item.skillId);
            const existing = grouped.get(key) || { ...item, records: [] };
            existing.records.push(item);
            if (Number(item.scoreValue || 0) > Number(existing.scoreValue || 0)) {
                existing.scoreValue = item.scoreValue;
                existing.levelName = item.levelName;
            }
            if (item.validationStatus === "VALIDATED") existing.validationStatus = "VALIDATED";
            else if (!existing.validationStatus || existing.validationStatus === "REJECTED") existing.validationStatus = item.validationStatus;
            grouped.set(key, existing);
        });
        const rows = Array.from(grouped.values()).sort((a, b) => String(a.skillName).localeCompare(String(b.skillName)));
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const row = node("tr");
            const score = Number(item.scoreValue || 0);
            const skillCell = cell(item.skillName, item.categoryName);
            const levelCell = node("td", "employee-skill-level");
            levelCell.append(node("strong", "", item.levelName || "Not rated"), node("span", "secondary", `${score}/5`));
            const reviewCell = node("td", ""); reviewCell.append(status(item.validationStatus || "PENDING"));
            const actions = node("td", "table-actions");
            if (canReport) actions.append(button("Update", "employee-edit-skill", { id: item.skillId, employeeId }, "btn btn-small"));
            row.append(skillCell, levelCell, reviewCell, actions);
            fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    function renderEmployeeAssessments(items) {
        const body = $("employeeAssessmentRows");
        const rows = asList(items);
        $("employeeAssessmentCount").textContent = `${numberFormat.format(rows.length)} ASSIGNED`;
        if (!rows.length) { emptyRow(body, 4, "No assessments have been assigned to you."); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const row = node("tr");
            row.append(cell(item.assessmentTitle, item.assignedDate ? `Assigned ${formatDate(item.assignedDate)}` : null));
            const stateCell = node("td", ""); stateCell.append(status(item.status)); row.append(stateCell);
            row.append(node("td", "", item.score == null ? "—" : `${Number(item.score).toFixed(1)}%`));
            const actions = node("td", "table-actions");
            if (item.status !== "COMPLETED") actions.append(button("Start", "employee-submit-assignment", { id: item.id }, "btn btn-small btn-primary"));
            else if (item.validationStatus) actions.append(status(item.validationStatus));
            else actions.append(node("span", "muted", "Submitted"));
            row.append(actions);
            fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    function renderEmployeeProjects(items) {
        const body = $("employeeProjectRows");
        const rows = asList(items);
        $("employeeProjectCount").textContent = `${numberFormat.format(rows.length)} PROJECTS`;
        if (!rows.length) { emptyRow(body, 4, "You are not assigned to a project yet."); return; }
        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const row = node("tr");
            row.append(cell(item.projectName, item.departmentName || item.projectStatus));
            row.append(cell(item.roleDescription || "Project contributor", item.projectStatus?.replace(/_/g, " ")));
            row.append(node("td", "", item.allocationPercent == null ? "—" : `${Number(item.allocationPercent)}%`));
            row.append(cell(formatDate(item.startDate), item.endDate ? `Through ${formatDate(item.endDate)}` : "No end date"));
            fragment.append(row);
        });
        body.replaceChildren(fragment);
    }

    function renderEmployeeEducation(items, employeeId, canManage = false) {
        const target = $("employeeEducationRows");
        const rows = asList(items);
        if (!rows.length) {
            target.replaceChildren(node("div", "empty-state", canManage
                ? "No qualifications added yet. Add each degree or qualification to your profile."
                : "No education details are on file."));
            return;
        }

        const fragment = document.createDocumentFragment();
        rows.forEach((item) => {
            const card = node("div", "employee-education-item");
            const copy = node("div", "employee-education-copy");
            copy.append(node("strong", "", item.degree || "Qualification"));
            copy.append(node("span", "", [item.institution, item.specialization].filter(Boolean).join(" · ")));
            const meta = node("div", "employee-education-meta");
            if (item.graduationYear) meta.append(node("span", "employee-education-year", `GRAD ${item.graduationYear}`));
            if (canManage) {
                const actions = node("div", "employee-education-actions");
                actions.append(button("Edit", "employee-edit-education", { id: item.id, employeeId }, "btn btn-small"));
                actions.append(button("Delete", "employee-delete-education", { id: item.id, employeeId }, "btn btn-small btn-danger"));
                meta.append(actions);
            }
            card.append(copy, meta);
            fragment.append(card);
        });
        target.replaceChildren(fragment);
    }

    function renderEmployeeRoleFocus(requirements, skills) {
        const target = $("employeeRoleFocus");
        const validated = new Map();
        asList(skills).filter((item) => item.validationStatus === "VALIDATED").forEach((item) => {
            const current = validated.get(String(item.skillId)) || 0;
            validated.set(String(item.skillId), Math.max(current, Number(item.scoreValue || 0)));
        });
        const gaps = asList(requirements).map((item) => ({
            ...item,
            currentScore: validated.get(String(item.skillId)) || 0,
            gap: Math.max(0, Number(item.scoreValue || 0) - (validated.get(String(item.skillId)) || 0))
        })).filter((item) => item.gap > 0).sort((a, b) => b.gap - a.gap || String(a.skillName).localeCompare(String(b.skillName)));

        $("employeeRoleFocusCount").textContent = gaps.length ? `${gaps.length} TO GROW` : "ROLE FIT";
        if (!requirements.length) {
            target.replaceChildren(node("div", "empty-state", "No skill requirements have been set for your current role yet."));
            return gaps.length;
        }
        if (!gaps.length) {
            target.replaceChildren(node("div", "notice", "Your validated skills currently meet the requirements listed for this role."));
            return 0;
        }
        const list = node("div", "employee-focus-list");
        gaps.slice(0, 6).forEach((item) => {
            const row = node("div", "employee-focus-item");
            const copy = node("div", "employee-focus-copy");
            copy.append(node("strong", "", item.skillName), node("span", "", `Current ${item.currentScore}/5 · Target ${item.scoreValue}/5`));
            row.append(copy, node("span", "employee-gap-pill", `+${item.gap}`));
            list.append(row);
        });
        target.replaceChildren(list);
        return gaps.length;
    }

    async function loadEmployeeDashboard() {
        if (!state.currentUser) state.currentUser = await api("/api/me");
        const roles = asList(state.currentUser.roles);
        const isEmployee = roles.includes("ROLE_EMPLOYEE") && !roles.includes("ROLE_ADMIN") && !roles.includes("ROLE_MANAGER");
        let employeeId;
        let person;
        if (isEmployee) {
            person = state.currentUser.employee;
            if (!person?.id) {
                $("employeeGreeting").textContent = "Welcome to your dashboard";
                $("employeeName").textContent = "Profile not linked";
                $("primaryAction").hidden = true;
                $("employeeRoleFocus").replaceChildren(node("div", "notice notice-warning", "Your sign-in is not linked to an employee profile yet. Ask an administrator to set the STAFF_DEMO_EMPLOYEE_ID value or link your account by work email."));
                emptyRow($("employeeSkillRows"), 4, "Employee profile unavailable.");
                emptyRow($("employeeAssessmentRows"), 4, "Employee profile unavailable.");
                emptyRow($("employeeProjectRows"), 4, "Employee profile unavailable.");
                $("employeeEducationRows").replaceChildren(node("div", "empty-state", "Employee profile unavailable."));
                renderEmployeeMetrics(0, 0, 0, 0);
                return;
            }
            employeeId = Number(person.id);
            $("employeePreviewWrap").hidden = true;
            $("employeeAddSkill").hidden = false;
            $("employeeAddEducation").hidden = false;
            state.employeeDashboardId = employeeId;
        } else {
            $("employeePreviewWrap").hidden = false;
            $("employeeAddSkill").hidden = true;
            $("employeeAddEducation").hidden = true;
            fillEmployeeSelect("employeePreview", "Choose an employee");
            const select = $("employeePreview");
            if (state.employeeDashboardId && Array.from(select.options).some((option) => option.value === String(state.employeeDashboardId))) select.value = String(state.employeeDashboardId);
            if (!select.value && select.options.length > 1) select.selectedIndex = 1;
            employeeId = Number(select.value || 0);
            state.employeeDashboardId = employeeId || null;
            if (!employeeId) {
                $("employeeGreeting").textContent = "Employee dashboard";
                $("employeeName").textContent = "Choose an employee";
                emptyRow($("employeeSkillRows"), 4, "Choose an employee to preview their dashboard.");
                emptyRow($("employeeAssessmentRows"), 4, "Choose an employee to preview their dashboard.");
                emptyRow($("employeeProjectRows"), 4, "Choose an employee to preview their dashboard.");
                $("employeeEducationRows").replaceChildren(node("div", "empty-state", "Choose an employee to preview their education."));
                $("employeeRoleFocus").replaceChildren(node("div", "empty-state", "Choose an employee to preview role expectations."));
                renderEmployeeMetrics(0, 0, 0, 0);
                return;
            }
            person = await api(`/api/employees/${employeeId}`);
        }

        const fullName = `${person.firstName || ""} ${person.lastName || ""}`.trim();
        $("employeeGreeting").textContent = isEmployee ? `Welcome back, ${person.firstName || "there"}` : "Employee dashboard preview";
        $("employeeName").textContent = fullName || "Employee";
        $("employeeJobTitle").textContent = person.jobTitle || "Role not set";
        $("employeeDepartment").textContent = person.departmentName || "Department not set";
        $("employeeManager").textContent = person.managerName || "Not assigned";
        $("employeeHireDate").textContent = formatDate(person.hireDate);
        $("employeeEmail").textContent = person.email || "—";
        $("employeeAvatar").textContent = `${person.firstName?.[0] || ""}${person.lastName?.[0] || ""}`.toUpperCase() || "•";
        $("employeeStatus").textContent = String(person.employmentStatus || "Unknown").replace(/_/g, " ");
        $("employeeStatus").className = `employee-status status-${String(person.employmentStatus || "unknown").toLowerCase().replace(/[^a-z0-9_-]/g, "")}`;

        const [skills, assessments, projects, education, requirements] = await Promise.allSettled([
            api(`/api/employees/${employeeId}/skills`),
            api(`/api/employees/${employeeId}/assessments`),
            api(`/api/employees/${employeeId}/projects`),
            api(`/api/employees/${employeeId}/education`),
            person.jobTitleId ? api(`/api/job-requirements?jobTitleId=${encodeURIComponent(person.jobTitleId)}`) : Promise.resolve([])
        ]);
        const skillItems = skills.status === "fulfilled" ? asList(skills.value) : [];
        const assessmentItems = assessments.status === "fulfilled" ? asList(assessments.value) : [];
        const projectItems = projects.status === "fulfilled" ? asList(projects.value) : [];
        const educationItems = education.status === "fulfilled" ? asList(education.value) : [];
        const requirementItems = requirements.status === "fulfilled" ? asList(requirements.value) : [];

        if (skills.status === "fulfilled") renderEmployeeSkills(skillItems, employeeId, isEmployee);
        else emptyRow($("employeeSkillRows"), 4, skills.reason.message);
        if (assessments.status === "fulfilled") renderEmployeeAssessments(assessmentItems);
        else emptyRow($("employeeAssessmentRows"), 4, assessments.reason.message);
        if (projects.status === "fulfilled") renderEmployeeProjects(projectItems);
        else emptyRow($("employeeProjectRows"), 4, projects.reason.message);
        if (education.status === "fulfilled") renderEmployeeEducation(educationItems, employeeId, isEmployee);
        else $("employeeEducationRows").replaceChildren(node("div", "notice notice-warning", education.reason.message));
        if (requirements.status === "fulfilled") {
            const gapCount = renderEmployeeRoleFocus(requirementItems, skillItems);
            const skillCount = new Set(skillItems.map((item) => String(item.skillId))).size;
            renderEmployeeMetrics(skillCount, assessmentItems.filter((item) => item.status !== "COMPLETED").length, projectItems.length, gapCount);
        } else {
            $("employeeRoleFocus").replaceChildren(node("div", "notice notice-warning", requirements.reason.message));
            const skillCount = new Set(skillItems.map((item) => String(item.skillId))).size;
            renderEmployeeMetrics(skillCount, assessmentItems.filter((item) => item.status !== "COMPLETED").length, projectItems.length, 0);
        }
    }

    function updatePager(id, page, total, size) {
        const start = total ? page * size + 1 : 0; const end = Math.min(total, (page + 1) * size);
        $(id).textContent = `${numberFormat.format(start)}–${numberFormat.format(end)} of ${numberFormat.format(total)} records`;
    }

    async function refreshCurrentView() {
        if (state.view === "organization") await loadCatalogs(true);
        await loadView(state.view);
    }

    function resourceById(collection, id) {
        return (collection || []).find((item) => String(item.id) === String(id));
    }

    async function handleAction(action, data, target) {
        const id = data.id;
        switch (action) {
            case "add-employee": openEmployeeForm(); break;
            case "edit-employee": {
                const person = await api(`/api/employees/${id}`); openEmployeeForm(person); break;
            }
            case "employee-detail": await showEmployeeDetail(id); break;
            case "employee-add-skill":
                if (!state.employeeDashboardId) throw new Error("Choose an employee profile first.");
                openEmployeeSkillForm(state.employeeDashboardId); break;
            case "employee-edit-skill": {
                const existing = state.employeeSkills.find((item) => String(item.skillId) === String(id) && item.assessorType === "SELF");
                openEmployeeSkillForm(Number(data.employeeId), existing || null); break;
            }
            case "employee-add-education":
                if (!state.employeeDashboardId) throw new Error("Choose an employee profile first.");
                openEmployeeEducationForm(state.employeeDashboardId); break;
            case "employee-edit-education": {
                const employeeId = Number(data.employeeId);
                const education = await api(`/api/employees/${employeeId}/education`);
                const existing = asList(education).find((item) => String(item.id) === String(id));
                if (!existing) throw new Error("That education record is no longer available. Refresh the profile and try again.");
                openEmployeeEducationForm(employeeId, existing); break;
            }
            case "employee-delete-education": {
                if (!window.confirm("Delete this education record from your profile?")) break;
                const employeeId = Number(data.employeeId);
                await api(`/api/employees/${employeeId}/education/${id}`, { method: "DELETE" });
                toast("Education record deleted."); await loadEmployeeDashboard(); break;
            }
            case "employee-status": {
                await api(`/api/employees/${id}/status`, { method: "PATCH", body: { status: data.status } });
                toast(`Employee status changed to ${data.status.replace(/_/g, " ").toLowerCase()}.`); await loadPeople(); break;
            }
            case "delete-employee": {
                if (!window.confirm("Delete this employee record? Related data may prevent deletion.")) break;
                await api(`/api/employees/${id}`, { method: "DELETE" }); toast("Employee record deleted."); closeDialog(); await loadPeople(); await loadCatalogs(true); break;
            }
            case "add-employee-skill": openEmployeeSkillForm(id); break;
            case "add-salary": openSalaryForm(id); break;
            case "delete-salary": {
                if (!window.confirm("Delete this salary history record?")) break;
                await api(`/api/salaries/${id}`, { method: "DELETE" }); toast("Salary history record deleted."); closeDialog(); await showEmployeeDetail(data.employeeId); break;
            }
            case "employee-gap": openEmployeeGapForm(id); break;
            case "review-skill": await reviewSkill(id, data.decision); break;
            case "add-assessment": openAssessmentForm(); break;
            case "assign-assessment": openAssignAssessment(id); break;
            case "select-assessment": {
                $("assignmentAssessment").value = String(id); await loadAssignments(id); break;
            }
            case "employee-submit-assignment": await submitAssignment(id, true); break;
            case "submit-assignment": await submitAssignment(id); break;
            case "review-assessment": await reviewAssessment(id, data.decision); break;
            case "add-assessment-question": {
                const list = $("dialogBody").querySelector(".question-list"); addAssessmentQuestion(list); break;
            }
            case "remove-question": target.closest(".question-block")?.remove(); break;
            case "add-assessment-option": addAssessmentOption(target.closest(".question-block").querySelector(".options-list"), false); break;
            case "remove-assessment-option": target.closest(".option-row")?.remove(); break;
            case "add-opportunity": openOpportunityForm(); break;
            case "view-opportunity": await selectOpportunity(id); break;
            case "run-opportunity-match": await runOpportunityMatch(id); break;
            case "match-status": await changeMatchStatus(id, data.status); break;
            case "add-opportunity-requirement": addOpportunityRequirement($("dialogBody").querySelector(".requirements-list")); break;
            case "remove-opportunity-requirement": target.closest(".requirement-row")?.remove(); break;
            case "run-gap": await analyzeGap(); break;
            case "add-project": openProjectForm(); break;
            case "view-project": await selectProject(id, true); break;
            case "edit-project": {
                const project = await api(`/api/projects/${id}`); openProjectForm(project); break;
            }
            case "delete-project": {
                if (!window.confirm("Delete this project? Projects with dependent assignments may be protected.")) break;
                await api(`/api/projects/${id}`, { method: "DELETE" }); toast("Project deleted."); state.selectedProject = null; await loadProjects(); await loadCatalogs(true); break;
            }
            case "add-project-member": openProjectMemberForm(id); break;
            case "add-project-skill": openProjectSkillForm(id); break;
            case "remove-project-skill": {
                if (!window.confirm("Remove this required skill from the project?")) break;
                await api(`/api/projects/skills/${id}`, { method: "DELETE" }); toast("Project skill removed."); await selectProject(state.selectedProject); break;
            }
            case "remove-project-member": {
                if (!window.confirm("Remove this person from the project?")) break;
                await api(`/api/projects/members/${id}`, { method: "DELETE" }); toast("Project member removed."); await loadProjects(); break;
            }
            case "add-forecast": openForecastForm(); break;
            case "add-allocation": openAllocationForm(); break;
            case "load-capacity": await loadCapacity(false); break;
            case "generate-capacity": await loadCapacity(true); toast("Capacity snapshot generated."); break;
            case "forecast-status": {
                await api(`/api/forecasts/${id}/status?status=${encodeURIComponent(data.status)}`, { method: "PATCH" });
                toast(`Forecast marked ${data.status.toLowerCase()}.`); await loadPlanning(); break;
            }
            case "add-forecast-line": addForecastLine($("dialogBody").querySelector(".forecast-lines")); break;
            case "remove-forecast-line": target.closest(".forecast-line-row")?.remove(); break;
            case "add-department": openResourceForm("department"); break;
            case "add-job-title": openResourceForm("job-title"); break;
            case "add-category": openResourceForm("category"); break;
            case "add-level": openResourceForm("level"); break;
            case "add-skill": openResourceForm("skill"); break;
            case "add-requirement": await loadCatalogs(true); openRequirementForm(); break;
            case "edit-department": openResourceForm("department", resourceById(state.departments, id)); break;
            case "edit-job-title": openResourceForm("job-title", resourceById(state.jobTitles, id)); break;
            case "edit-skill": openResourceForm("skill", resourceById(state.skills, id)); break;
            case "edit-category": openResourceForm("category", resourceById(state.categories, id)); break;
            case "edit-level": openResourceForm("level", resourceById(state.levels, id)); break;
            case "delete-resource": await deleteResource(data.kind, id); break;
            case "load-matrix": state.matrixPage = 0; await loadMatrix(); break;
            case "people-prev": state.peoplePage = Math.max(0, state.peoplePage - 1); await loadPeople(); break;
            case "people-next": if ((state.peoplePage + 1) * 20 < state.peopleTotal) { state.peoplePage += 1; await loadPeople(); } break;
            case "matrix-prev": state.matrixPage = Math.max(0, state.matrixPage - 1); await loadMatrix(); break;
            case "matrix-next": if ((state.matrixPage + 1) * 25 < state.matrixTotal) { state.matrixPage += 1; await loadMatrix(); } break;
            case "load-gaps": state.gapsPage = 0; await loadGaps(); break;
            case "gaps-prev": state.gapsPage = Math.max(0, state.gapsPage - 1); await loadGaps(); break;
            case "gaps-next": if ((state.gapsPage + 1) * 25 < state.gapsTotal) { state.gapsPage += 1; await loadGaps(); } break;
            case "close-dialog": closeDialog(); break;
            default: break;
        }
    }

    async function onActionClick(event) {
        const clickedElement = event.target instanceof Element ? event.target : event.target?.parentElement;
        const target = clickedElement?.closest("[data-action]");
        if (!target || target.disabled || target.dataset.pending === "true") return;
        const action = target.dataset.action;
        const originalLabel = target.textContent;
        const pendingLabels = {
            "view-opportunity": "Loading…",
            "run-opportunity-match": "Matching…",
            "match-status": target.dataset.status === "ACCEPTED" ? "Accepting…" : "Rejecting…",
            "view-project": "Loading project…",
            "edit-project": "Loading…",
            "run-gap": "Analyzing…"
        };
        if (pendingLabels[action]) {
            target.disabled = true;
            target.dataset.pending = "true";
            target.setAttribute("aria-busy", "true");
            target.textContent = pendingLabels[action];
        }
        try { await handleAction(action, target.dataset, target); }
        catch (error) {
            if ($("appDialog").open && !$("dialogSubmit").hidden) {
                $("dialogError").textContent = error.message;
                $("dialogError").classList.add("show");
            } else toast(error.message, "error");
        } finally {
            if (pendingLabels[action]) {
                target.disabled = false;
                delete target.dataset.pending;
                target.removeAttribute("aria-busy");
                target.textContent = originalLabel;
            }
        }
    }

    async function onDialogSubmit(event) {
        if (event.target !== $("dialogForm")) return;
        event.preventDefault();
        const dialog = $("appDialog");
        if (dialog.dataset.readOnly === "true" || typeof dialog._staffSubmit !== "function") return;
        const submit = $("dialogSubmit"); const error = $("dialogError");
        error.textContent = ""; error.classList.remove("show"); submit.disabled = true;
        try { await dialog._staffSubmit(dialog._staffCollect()); }
        catch (problem) { error.textContent = problem.message; error.classList.add("show"); }
        finally { submit.disabled = false; }
    }

    async function onPrimaryAction() {
        try {
            switch (state.view) {
                case "employee-home":
                    if (!state.employeeDashboardId) throw new Error("Choose an employee profile first.");
                    openEmployeeSkillForm(state.employeeDashboardId); break;
                case "overview": case "people": openEmployeeForm(); break;
                case "skills": $("pendingSkillRows").scrollIntoView({ behavior: "smooth", block: "center" }); break;
                case "learning": openAssessmentForm(); break;
                case "opportunities": openOpportunityForm(); break;
                case "projects": openProjectForm(); break;
                case "planning": openForecastForm(); break;
                case "organization": openResourceForm("department"); break;
                case "insights": await loadInsights(); toast("Insights refreshed."); break;
                default: break;
            }
        } catch (error) { toast(error.message, "error"); }
    }

    function setReviewerValues(value) {
        ["reviewerId", "reviewerIdLearning"].forEach((id) => { if ($(id)) $(id).value = value; });
    }

    function getReviewerId() {
        const fieldId = state.view === "learning" ? "reviewerIdLearning" : "reviewerId";
        const id = Number($(fieldId)?.value || 0);
        if (!Number.isInteger(id) || id < 1) throw new Error("Enter a valid reviewer employee ID first.");
        return id;
    }

    async function start() {
        await loadCatalogs();
        state.currentUser = await api("/api/me");
        applyUserNavigation();
        renderChatPrompts();
        $("chatLauncher").disabled = false;
        $("capacityDate").value = dateToday();
        const roles = asList(state.currentUser.roles);
        const employeeOnly = roles.includes("ROLE_EMPLOYEE") && !roles.includes("ROLE_ADMIN") && !roles.includes("ROLE_MANAGER");
        const initial = employeeOnly ? "employee-home" : location.hash.slice(1) || "overview";
        navigate(initial);
    }

    document.addEventListener("click", (event) => { onActionClick(event); });
    $("chatLauncher").addEventListener("click", () => setChatOpen($("chatPanel").hidden));
    $("chatClose").addEventListener("click", () => setChatOpen(false));
    $("chatForm").addEventListener("submit", onChatSubmit);
    $("chatPrompts").addEventListener("click", (event) => {
        const prompt = event.target.closest("[data-chat-prompt]");
        if (prompt) sendChatMessage(prompt.dataset.chatPrompt);
    });
    $("chatMessages").addEventListener("click", (event) => {
        const action = event.target.closest("[data-chat-view]");
        if (!action) return;
        navigate(action.dataset.chatView);
        setChatOpen(false);
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !$('chatPanel').hidden) {
            event.stopPropagation();
            setChatOpen(false);
        }
    });
    $("dialogForm").addEventListener("submit", onDialogSubmit);
    document.querySelectorAll("[data-view-link]").forEach((link) => link.addEventListener("click", (event) => { event.preventDefault(); navigate(link.dataset.viewLink); }));
    window.addEventListener("hashchange", () => { const view = location.hash.slice(1); if (viewTitles[view] && view !== state.view) navigate(view); });
    $("refreshButton").addEventListener("click", async () => {
        if (state.refreshBusy) return;
        state.refreshBusy = true; $("refreshButton").disabled = true;
        try { await loadCatalogs(state.view === "organization"); await refreshCurrentView(); }
        catch (error) { toast(error.message, "error"); }
        finally { $("refreshButton").disabled = false; state.refreshBusy = false; }
    });
    $("primaryAction").addEventListener("click", onPrimaryAction);
    $("overviewDepartment").addEventListener("change", () => { if (state.view === "overview") loadOverview(); });
    $("skillsDepartment").addEventListener("change", () => loadSkills());
    $("peopleSearch").addEventListener("input", () => { clearTimeout(state.searchTimer); state.peoplePage = 0; state.searchTimer = setTimeout(loadPeople, 260); });
    ["peopleDepartment", "peopleStatus"].forEach((id) => $(id).addEventListener("change", () => { state.peoplePage = 0; loadPeople(); }));
    $("assignmentAssessment").addEventListener("change", () => loadAssignments($("assignmentAssessment").value));
    $("employeePreview").addEventListener("change", () => { state.employeeDashboardId = Number($("employeePreview").value || 0) || null; loadEmployeeDashboard().catch((error) => toast(error.message, "error")); });
    $("requirementJobTitle").addEventListener("change", loadRequirements);
    $("addProjectMember").addEventListener("click", () => { if (state.selectedProject) openProjectMemberForm(state.selectedProject); });
    $("menuButton").addEventListener("click", () => { const open = !$("sidebar").classList.contains("open"); $("sidebar").classList.toggle("open", open); $("mobileScrim").hidden = !open; $("menuButton").setAttribute("aria-expanded", String(open)); });
    $("mobileScrim").addEventListener("click", () => { $("sidebar").classList.remove("open"); $("mobileScrim").hidden = true; $("menuButton").setAttribute("aria-expanded", "false"); });
    ["reviewerId", "reviewerIdLearning"].forEach((id) => $(id).addEventListener("input", (event) => setReviewerValues(event.target.value)));
    window.setInterval(() => { if (document.visibilityState === "visible" && state.view === "overview" && !state.refreshBusy) loadOverview(); }, 30000);
    start().catch((error) => { setConnection(false, "Connection issue"); toast(error.message, "error"); });
})();

