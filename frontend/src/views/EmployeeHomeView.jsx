import React, { useState, useEffect } from "react";
import { api, asList, formatDate } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function EmployeeHomeView({ currentUser }) {
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [education, setEducation] = useState([]);
  const [roleRequirements, setRoleRequirements] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [isEduModalOpen, setIsEduModalOpen] = useState(false);
  const [editingEdu, setEditingEdu] = useState(null);
  const [catalogSkills, setCatalogSkills] = useState([]);
  const [catalogLevels, setCatalogLevels] = useState([]);

  // Form states
  const [skillForm, setSkillForm] = useState({ skillId: "", levelId: "", evidenceNote: "" });
  const [eduForm, setEduForm] = useState({
    degree: "",
    specialization: "",
    institution: "",
    graduationYear: "",
  });

  const roles = asList(currentUser?.roles);
  const isEmployeeOnly = roles.includes("ROLE_EMPLOYEE") && !roles.includes("ROLE_ADMIN") && !roles.includes("ROLE_MANAGER");

  useEffect(() => {
    initView();
  }, [currentUser]);

  useEffect(() => {
    if (selectedEmpId) {
      loadEmployeeDashboard(selectedEmpId);
    }
  }, [selectedEmpId]);

  const initView = async () => {
    try {
      const [empRes, sRes, lRes] = await Promise.all([
        api("/api/employees?page=0&size=100&sort=lastName,asc"),
        api("/api/skills"),
        api("/api/skill-levels"),
      ]);
      const list = empRes?.content ? empRes.content : asList(empRes);
      setAllEmployees(list);
      setCatalogSkills(asList(sRes));
      setCatalogLevels(asList(lRes));

      if (isEmployeeOnly && currentUser?.employee?.id) {
        setSelectedEmpId(currentUser.employee.id);
      } else if (list.length > 0) {
        // Default to first employee in directory
        setSelectedEmpId(list[0].id);
      } else {
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const loadEmployeeDashboard = async (id) => {
    setLoading(true);
    try {
      const person = await api(`/api/employees/${id}`);
      setProfile(person);

      const [sRes, aRes, pRes, eRes, rRes] = await Promise.allSettled([
        api(`/api/employees/${id}/skills`),
        api(`/api/employees/${id}/assessments`),
        api(`/api/employees/${id}/projects`),
        api(`/api/employees/${id}/education`),
        person.jobTitleId ? api(`/api/job-requirements?jobTitleId=${encodeURIComponent(person.jobTitleId)}`) : Promise.resolve([]),
      ]);

      if (sRes.status === "fulfilled") setSkills(asList(sRes.value));
      if (aRes.status === "fulfilled") setAssessments(asList(aRes.value));
      if (pRes.status === "fulfilled") setProjects(asList(pRes.value));
      if (eRes.status === "fulfilled") setEducation(asList(eRes.value));
      if (rRes.status === "fulfilled") setRoleRequirements(asList(rRes.value));
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Skill evidence grouped by skillId with highest score
  const groupedSkills = React.useMemo(() => {
    const map = new Map();
    skills.forEach((item) => {
      const key = String(item.skillId);
      const existing = map.get(key) || { ...item, records: [] };
      existing.records.push(item);
      if (Number(item.scoreValue || 0) > Number(existing.scoreValue || 0)) {
        existing.scoreValue = item.scoreValue;
        existing.levelName = item.levelName;
      }
      if (item.validationStatus === "VALIDATED") existing.validationStatus = "VALIDATED";
      else if (!existing.validationStatus || existing.validationStatus === "REJECTED") {
        existing.validationStatus = item.validationStatus;
      }
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => String(a.skillName).localeCompare(String(b.skillName)));
  }, [skills]);

  // Role gap calculations
  const { gapCount, focusList } = React.useMemo(() => {
    const validated = new Map();
    skills.filter((s) => s.validationStatus === "VALIDATED").forEach((s) => {
      const current = validated.get(String(s.skillId)) || 0;
      validated.set(String(s.skillId), Math.max(current, Number(s.scoreValue || 0)));
    });

    let gaps = 0;
    const list = roleRequirements.map((req) => {
      const current = validated.get(String(req.skillId)) || 0;
      const target = Number(req.requiredLevelScore || req.requiredLevel || 1);
      const gap = Math.max(0, target - current);
      if (gap > 0) gaps += 1;
      return { ...req, current, target, gap };
    });
    return { gapCount: gaps, focusList: list };
  }, [skills, roleRequirements]);

  const uniqueSkillCount = new Set(skills.map((s) => String(s.skillId))).size;
  const pendingAssessmentsCount = assessments.filter((a) => a.status !== "COMPLETED").length;

  const handleOpenSkillModal = (existing = null) => {
    setEditingSkill(existing);
    if (existing) {
      setSkillForm({
        skillId: String(existing.skillId),
        levelId: String(existing.levelId || ""),
        evidenceNote: existing.evidenceNote || "",
      });
    } else {
      setSkillForm({ skillId: "", levelId: "", evidenceNote: "" });
    }
    setIsSkillModalOpen(true);
  };

  const handleSaveSkillEvidence = async () => {
    if (!selectedEmpId || !skillForm.skillId || !skillForm.levelId) return;
    try {
      await api(`/api/employees/${selectedEmpId}/skills`, {
        method: "PUT",
        body: {
          skillId: Number(skillForm.skillId),
          levelId: Number(skillForm.levelId),
          evidenceNote: skillForm.evidenceNote.trim() || null,
        },
      });
      showToast("Skill evidence saved for review.");
      setIsSkillModalOpen(false);
      loadEmployeeDashboard(selectedEmpId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenEduModal = (existing = null) => {
    setEditingEdu(existing);
    if (existing) {
      setEduForm({
        degree: existing.degree || "",
        specialization: existing.specialization || "",
        institution: existing.institution || "",
        graduationYear: existing.graduationYear != null ? String(existing.graduationYear) : "",
      });
    } else {
      setEduForm({ degree: "", specialization: "", institution: "", graduationYear: "" });
    }
    setIsEduModalOpen(true);
  };

  const handleSaveEducation = async () => {
    if (!selectedEmpId || !eduForm.degree || !eduForm.institution) return;
    try {
      const payload = {
        degree: eduForm.degree.trim(),
        specialization: eduForm.specialization.trim() || null,
        institution: eduForm.institution.trim(),
        graduationYear: eduForm.graduationYear ? Number(eduForm.graduationYear) : null,
      };
      const url = `/api/employees/${selectedEmpId}/education`;
      if (editingEdu) {
        await api(`${url}/${editingEdu.id}`, { method: "PUT", body: payload });
        showToast("Education record updated.");
      } else {
        await api(url, { method: "POST", body: payload });
        showToast("Education record added.");
      }
      setIsEduModalOpen(false);
      loadEmployeeDashboard(selectedEmpId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDeleteEducation = async (eduId) => {
    if (!window.confirm("Delete this education record from your profile?")) return;
    try {
      await api(`/api/employees/${selectedEmpId}/education/${eduId}`, { method: "DELETE" });
      showToast("Education record deleted.");
      loadEmployeeDashboard(selectedEmpId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const numberFormat = new Intl.NumberFormat();

  return (
    <div className="page-view" id="view-employee-home">
      <div className="view-heading employee-heading">
        <div>
          <div className="eyebrow employee-eyebrow">
            <span className="eyebrow-mark" />
            EMPLOYEE SELF SERVICE
          </div>
          <h1 id="employeeGreeting">
            {isEmployeeOnly
              ? `Welcome back, ${profile?.firstName || "there"}`
              : "Employee dashboard preview"}
          </h1>
          <p>Keep your profile, skills, assessments and project commitments in view.</p>
        </div>

        {!isEmployeeOnly && (
          <div className="reviewer-box employee-preview" id="employeePreviewWrap">
            <label htmlFor="employeePreview">Preview employee</label>
            <select
              className="control"
              id="employeePreview"
              aria-label="Preview employee dashboard"
              value={selectedEmpId || ""}
              onChange={(e) => setSelectedEmpId(Number(e.target.value))}
            >
              <option value="">Choose an employee</option>
              {allEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} · #{emp.id}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <section className="employee-hero" aria-label="Employee profile">
        <div className="employee-identity">
          <div className="employee-avatar" id="employeeAvatar">
            {profile ? `${profile.firstName?.[0] || ""}${profile.lastName?.[0] || ""}`.toUpperCase() : "—"}
          </div>
          <div className="employee-identity-copy">
            <span
              className={`employee-status status-${String(profile?.employmentStatus || "unknown").toLowerCase()}`}
              id="employeeStatus"
            >
              {profile ? String(profile.employmentStatus || "ACTIVE").replace(/_/g, " ") : "Loading profile"}
            </span>
            <h2 id="employeeName">
              {profile ? `${profile.firstName} ${profile.lastName}` : "Choose an employee"}
            </h2>
            <p>
              <span id="employeeJobTitle">{profile?.jobTitle || "Role not set"}</span>
              <span className="employee-divider">·</span>
              <span id="employeeDepartment">{profile?.departmentName || "No department"}</span>
            </p>
          </div>
        </div>
        <div className="employee-profile-meta">
          <div>
            <span>REPORTS TO</span>
            <strong id="employeeManager">{profile?.managerName || "Not assigned"}</strong>
          </div>
          <div>
            <span>START DATE</span>
            <strong id="employeeHireDate">{formatDate(profile?.hireDate)}</strong>
          </div>
          <div>
            <span>WORK EMAIL</span>
            <strong id="employeeEmail">{profile?.email || "—"}</strong>
          </div>
        </div>
      </section>

      <div className="employee-metrics" id="employeeMetrics" aria-live="polite">
        <article className="mini-stat">
          <div className="mini-stat-label">My skills</div>
          <div className="mini-stat-value">{numberFormat.format(uniqueSkillCount)}</div>
        </article>
        <article className="mini-stat">
          <div className="mini-stat-label">Assessments to complete</div>
          <div className="mini-stat-value">{numberFormat.format(pendingAssessmentsCount)}</div>
        </article>
        <article className="mini-stat">
          <div className="mini-stat-label">Project commitments</div>
          <div className="mini-stat-value">{numberFormat.format(projects.length)}</div>
        </article>
        <article className="mini-stat">
          <div className="mini-stat-label">Role skill focus</div>
          <div className="mini-stat-value">{numberFormat.format(gapCount)}</div>
        </article>
      </div>

      <div className="grid-three employee-panels">
        {/* My skills */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>My skills</h2>
              <p>Self-reported evidence and manager validation</p>
            </div>
            <button
              className="btn btn-small btn-primary"
              id="employeeAddSkill"
              type="button"
              onClick={() => handleOpenSkillModal()}
            >
              ＋ Add evidence
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Skill</th>
                    <th>Proficiency</th>
                    <th>Review</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="employeeSkillRows">
                  {groupedSkills.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        No skill evidence yet. Add a skill to start building your profile.
                      </td>
                    </tr>
                  ) : (
                    groupedSkills.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          <span className="cell-primary">{item.skillName}</span>
                          <span className="secondary">{item.categoryName}</span>
                        </td>
                        <td className="employee-skill-level">
                          <strong>{item.levelName || "Not rated"}</strong>
                          <span className="secondary">{item.scoreValue || 0}/5</span>
                        </td>
                        <td>
                          <span className={`status-pill status-${String(item.validationStatus || "pending").toLowerCase()}`}>
                            {item.validationStatus || "PENDING"}
                          </span>
                        </td>
                        <td className="table-actions">
                          <button
                            className="btn btn-small"
                            type="button"
                            onClick={() => handleOpenSkillModal(item)}
                          >
                            Update
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        {/* My assessments */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>My assessments</h2>
              <p>Assigned assessments and completed results</p>
            </div>
            <span className="panel-badge" id="employeeAssessmentCount">
              {numberFormat.format(assessments.length)} ASSIGNED
            </span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Assessment</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="employeeAssessmentRows">
                  {assessments.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        No assessments have been assigned to you.
                      </td>
                    </tr>
                  ) : (
                    assessments.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          <span className="cell-primary">{item.assessmentTitle}</span>
                          {item.assignedDate && (
                            <span className="secondary">Assigned {formatDate(item.assignedDate)}</span>
                          )}
                        </td>
                        <td>
                          <span className={`status-pill status-${String(item.status || "pending").toLowerCase()}`}>
                            {item.status}
                          </span>
                        </td>
                        <td>{item.score == null ? "—" : `${Number(item.score).toFixed(1)}%`}</td>
                        <td className="table-actions">
                          {item.status !== "COMPLETED" ? (
                            <button className="btn btn-small btn-primary" type="button">
                              Start
                            </button>
                          ) : (
                            <span className="status-pill status-validated">
                              {item.validationStatus || "Validated"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        {/* My education */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>My education</h2>
              <p>Degrees and qualifications on your profile</p>
            </div>
            <button
              className="btn btn-small btn-primary"
              id="employeeAddEducation"
              type="button"
              onClick={() => handleOpenEduModal()}
            >
              ＋ Add education
            </button>
          </div>
          <div className="data-card-body">
            <div className="employee-education-list" id="employeeEducationRows">
              {education.length === 0 ? (
                <div className="empty-state">
                  No qualifications added yet. Add each degree or qualification to your profile.
                </div>
              ) : (
                education.map((item) => (
                  <div key={item.id} className="employee-education-item">
                    <div className="employee-education-copy">
                      <strong>{item.degree || "Qualification"}</strong>
                      <span>{[item.institution, item.specialization].filter(Boolean).join(" · ")}</span>
                    </div>
                    <div className="employee-education-meta">
                      {item.graduationYear && (
                        <span className="employee-education-year">GRAD {item.graduationYear}</span>
                      )}
                      <div className="employee-education-actions">
                        <button
                          className="btn btn-small"
                          type="button"
                          onClick={() => handleOpenEduModal(item)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-small btn-danger"
                          type="button"
                          onClick={() => handleDeleteEducation(item.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </article>
      </div>

      <div className="grid-two employee-panels">
        {/* Project commitments */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>My project commitments</h2>
              <p>Current project allocations and roles</p>
            </div>
            <span className="panel-badge" id="employeeProjectCount">
              {numberFormat.format(projects.length)} PROJECTS
            </span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Role</th>
                    <th>Allocation</th>
                    <th>Dates</th>
                  </tr>
                </thead>
                <tbody id="employeeProjectRows">
                  {projects.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        You are not assigned to a project yet.
                      </td>
                    </tr>
                  ) : (
                    projects.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          <span className="cell-primary">{item.projectName}</span>
                          <span className="secondary">{item.departmentName || item.projectStatus}</span>
                        </td>
                        <td>
                          <span className="cell-primary">{item.roleDescription || "Project contributor"}</span>
                          <span className="secondary">{item.projectStatus?.replace(/_/g, " ")}</span>
                        </td>
                        <td>{item.allocationPercent == null ? "—" : `${Number(item.allocationPercent)}%`}</td>
                        <td>
                          <span className="cell-primary">{formatDate(item.startDate)}</span>
                          <span className="secondary">
                            {item.endDate ? `Through ${formatDate(item.endDate)}` : "No end date"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        {/* Role skill focus */}
        <article className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">Role skill focus</h3>
              <p className="panel-subtitle">Current proficiency against expectations for your role</p>
            </div>
            <span className="panel-badge">EXPECTATIONS</span>
          </div>
          <div className="chart" id="employeeRoleFocus">
            {focusList.length === 0 ? (
              <div className="empty">No role requirements defined for this job title.</div>
            ) : (
              focusList.map((req, idx) => {
                const met = req.gap === 0;
                return (
                  <div key={idx} className="chart-row">
                    <div className="chart-label-row">
                      <span className="chart-label">{req.skillName}</span>
                      <span className="chart-value">
                        {req.current > 0 ? `L${req.current}` : "No evidence"} / L{req.target}
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className={`bar-fill ${met ? "match" : ""}`}
                        style={{ width: `${Math.min(100, (req.current / req.target) * 100)}%` }}
                      />
                    </div>
                    <div className="chart-meta">
                      <span>{met ? "Requirement met" : `Gap of ${req.gap} level(s)`}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </article>
      </div>

      {/* Add/Edit Skill Modal */}
      <Modal
        isOpen={isSkillModalOpen}
        title="Record skill evidence"
        subtitle={`Add or update the SELF-assessed evidence for employee #${selectedEmpId}.`}
        onClose={() => setIsSkillModalOpen(false)}
        onSubmit={handleSaveSkillEvidence}
        submitLabel="Save evidence"
      >
        <div className="form-field">
          <label className="form-label">Skill *</label>
          <select
            className="form-select"
            required
            value={skillForm.skillId}
            onChange={(e) => setSkillForm({ ...skillForm, skillId: e.target.value })}
          >
            <option value="">Select skill</option>
            {catalogSkills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Proficiency level *</label>
          <select
            className="form-select"
            required
            value={skillForm.levelId}
            onChange={(e) => setSkillForm({ ...skillForm, levelId: e.target.value })}
          >
            <option value="">Select proficiency level</option>
            {catalogLevels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} (L{l.levelNumber})
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Evidence note</label>
          <textarea
            className="form-textarea"
            rows="3"
            maxLength={1000}
            placeholder="Describe projects, achievements or evidence..."
            value={skillForm.evidenceNote}
            onChange={(e) => setSkillForm({ ...skillForm, evidenceNote: e.target.value })}
          />
        </div>
      </Modal>

      {/* Add/Edit Education Modal */}
      <Modal
        isOpen={isEduModalOpen}
        title={editingEdu ? "Update education" : "Add education"}
        subtitle="Keep each degree or qualification as its own record on your employee profile."
        onClose={() => setIsEduModalOpen(false)}
        onSubmit={handleSaveEducation}
        submitLabel={editingEdu ? "Save education" : "Add education"}
      >
        <div className="form-field">
          <label className="form-label">Degree or qualification *</label>
          <input
            className="form-input"
            required
            maxLength={150}
            placeholder="e.g. Bachelor of Science"
            value={eduForm.degree}
            onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Specialization</label>
          <input
            className="form-input"
            maxLength={150}
            placeholder="e.g. Computer Science"
            value={eduForm.specialization}
            onChange={(e) => setEduForm({ ...eduForm, specialization: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Institution *</label>
          <input
            className="form-input"
            required
            maxLength={200}
            placeholder="e.g. Stanford University"
            value={eduForm.institution}
            onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Graduation year</label>
          <input
            className="form-input"
            type="number"
            min="1900"
            max="2200"
            placeholder="e.g. 2022"
            value={eduForm.graduationYear}
            onChange={(e) => setEduForm({ ...eduForm, graduationYear: e.target.value })}
          />
        </div>
      </Modal>
    </div>
  );
}
