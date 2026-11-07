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

  // Modals
  const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);
  const [isEduModalOpen, setIsEduModalOpen] = useState(false);
  const [catalogSkills, setCatalogSkills] = useState([]);
  const [catalogLevels, setCatalogLevels] = useState([]);

  // Form states
  const [skillForm, setSkillForm] = useState({ skillId: "", levelId: "", evidenceNote: "" });
  const [eduForm, setEduForm] = useState({
    degree: "",
    fieldOfStudy: "",
    institution: "",
    startYear: 2020,
    endYear: 2024,
  });

  const roles = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const isManager = roles.includes("ROLE_ADMIN") || roles.includes("ROLE_MANAGER");

  useEffect(() => {
    loadLookups();
  }, [currentUser]);

  useEffect(() => {
    if (selectedEmpId) {
      loadEmployeeDashboard(selectedEmpId);
    }
  }, [selectedEmpId]);

  const loadLookups = async () => {
    try {
      const ownEmp = currentUser?.employee;
      const ownId = ownEmp?.id ? Number(ownEmp.id) : null;

      let list = [];
      if (isManager) {
        const empRes = await api("/api/employees?page=0&size=100&sort=lastName,asc").catch(() => null);
        list = empRes?.content ? empRes.content : asList(empRes);
        setAllEmployees(list);
      } else if (ownEmp) {
        list = [ownEmp];
        setAllEmployees(list);
      }

      const [sRes, lRes] = await Promise.all([
        api("/api/skills").catch(() => []),
        api("/api/skill-levels").catch(() => []),
      ]);

      setCatalogSkills(asList(sRes));
      setCatalogLevels(asList(lRes));

      // Set default selected employee: prefer own employee record or first employee in list
      if (ownId) {
        setSelectedEmpId(ownId);
      } else if (list.length > 0) {
        setSelectedEmpId(list[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadEmployeeDashboard = async (id) => {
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
    }
  };

  const handleAddSkillEvidence = async () => {
    if (!selectedEmpId || !skillForm.skillId || !skillForm.levelId) return;
    try {
      await api(`/api/employees/${selectedEmpId}/skills`, {
        method: "PUT",
        body: {
          skillId: Number(skillForm.skillId),
          levelId: Number(skillForm.levelId),
          evidenceNote: skillForm.evidenceNote || null,
        },
      });
      showToast("Skill evidence submitted for validation.");
      setIsSkillModalOpen(false);
      loadEmployeeDashboard(selectedEmpId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleAddEducation = async () => {
    if (!selectedEmpId || !eduForm.degree) return;
    try {
      await api(`/api/employees/${selectedEmpId}/education`, {
        method: "POST",
        body: {
          degree: eduForm.degree,
          fieldOfStudy: eduForm.fieldOfStudy,
          institution: eduForm.institution,
          startYear: Number(eduForm.startYear),
          endYear: Number(eduForm.endYear),
        },
      });
      showToast("Education record added.");
      setIsEduModalOpen(false);
      loadEmployeeDashboard(selectedEmpId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <div className="eyebrow">
            <span className="eyebrow-mark" />
            EMPLOYEE SELF SERVICE
          </div>
          <h2>My dashboard</h2>
          <p>Keep your profile, skills, assessments, and project commitments in view.</p>
        </div>

        {isManager && (
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span className="secondary-text" style={{ fontWeight: 600 }}>
              Preview employee:
            </span>
            <select
              className="control-select"
              value={selectedEmpId || ""}
              onChange={(e) => setSelectedEmpId(e.target.value)}
            >
              {allEmployees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.firstName} {e.lastName} ({e.email})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Profile banner */}
      <section className="hero-banner" style={{ marginBottom: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div
            className="avatar"
            style={{ width: "64px", height: "64px", fontSize: "22px", borderRadius: "var(--radius-md)" }}
          >
            {profile ? `${profile.firstName?.[0] || ""}${profile.lastName?.[0] || ""}` : "?"}
          </div>
          <div>
            <span className="status-pill status-active" style={{ marginBottom: "6px" }}>
              {profile?.employmentStatus || profile?.status || "ACTIVE"}
            </span>
            <h1 style={{ fontSize: "22px", fontWeight: "800", color: "var(--text-charcoal)" }}>
              {profile ? `${profile.firstName} ${profile.lastName}` : "Loading…"}
            </h1>
            <p className="secondary-text" style={{ fontSize: "13px" }}>
              {profile?.jobTitle || profile?.jobTitleName || "Role Unassigned"} · {profile?.departmentName || "General Dept"}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "24px" }}>
          <div>
            <div className="secondary-text">WORK EMAIL</div>
            <strong>{profile?.email || "—"}</strong>
          </div>
          <div>
            <div className="secondary-text">HIRE DATE</div>
            <strong>{formatDate(profile?.hireDate)}</strong>
          </div>
        </div>
      </section>

      {/* Mini KPIs */}
      <div className="kpi-grid" style={{ marginBottom: "24px" }}>
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-label">My Skills</span>
            <div className="kpi-icon-wrap">✳</div>
          </div>
          <div className="kpi-value">{skills.length}</div>
          <div className="kpi-note">Reported competencies</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-label">Assessments</span>
            <div className="kpi-icon-wrap highlight">✓</div>
          </div>
          <div className="kpi-value">{assessments.length}</div>
          <div className="kpi-note">Assigned &amp; completed</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-label">Projects</span>
            <div className="kpi-icon-wrap">▦</div>
          </div>
          <div className="kpi-value">{projects.length}</div>
          <div className="kpi-note">Active project teams</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-label">Role Targets</span>
            <div className="kpi-icon-wrap highlight">🎯</div>
          </div>
          <div className="kpi-value">{roleRequirements.length}</div>
          <div className="kpi-note">Expected role skills</div>
        </div>
      </div>

      {/* Skills & Assessments & Education */}
      <div className="grid-three">
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>My skills</h2>
              <p>Self-reported evidence &amp; validation</p>
            </div>
            <button className="btn btn-small btn-primary" onClick={() => setIsSkillModalOpen(true)}>
              ＋ Evidence
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Skill</th>
                    <th>Level</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {skills.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "20px" }}>
                        No skills reported yet.
                      </td>
                    </tr>
                  ) : (
                    skills.map((s, idx) => {
                      const stat = s.validationStatus || s.reviewStatus || "PENDING";
                      return (
                        <tr key={idx}>
                          <td><strong>{s.skillName}</strong></td>
                          <td>{s.levelName || `L${s.proficiencyLevel || s.scoreValue || 1}`}</td>
                          <td>
                            <span className={`status-pill status-${stat.toLowerCase()}`}>
                              {stat}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>My assessments</h2>
              <p>Assigned quizzes &amp; evaluations</p>
            </div>
            <span className="panel-badge">{assessments.length}</span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Assessment</th>
                    <th>Status</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "20px" }}>
                        No assessments assigned.
                      </td>
                    </tr>
                  ) : (
                    assessments.map((a, idx) => (
                      <tr key={idx}>
                        <td>{a.assessmentTitle || `Test #${a.assessmentId}`}</td>
                        <td>
                          <span className={`status-pill status-${(a.status || "pending").toLowerCase()}`}>
                            {a.status}
                          </span>
                        </td>
                        <td>{a.score != null ? `${a.score}%` : "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>My education</h2>
              <p>Qualifications &amp; degrees</p>
            </div>
            <button className="btn btn-small btn-primary" onClick={() => setIsEduModalOpen(true)}>
              ＋ Education
            </button>
          </div>
          <div className="data-card-body">
            {education.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "16px" }}>
                No education history listed.
              </div>
            ) : (
              education.map((e, idx) => (
                <div key={idx} style={{ marginBottom: "12px", borderBottom: "1px solid var(--line-light)", paddingBottom: "8px" }}>
                  <strong>{e.degree} in {e.fieldOfStudy}</strong>
                  <div className="secondary-text">{e.institution} ({e.startYear} – {e.endYear})</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Projects and Role Growth */}
      <div className="grid-two" style={{ marginTop: "20px" }}>
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Project commitments</h2>
              <p>Current team assignments</p>
            </div>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Role</th>
                    <th>Allocation</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "24px" }}>
                        No project commitments assigned.
                      </td>
                    </tr>
                  ) : (
                    projects.map((p, idx) => (
                      <tr key={idx}>
                        <td><strong>{p.projectName}</strong></td>
                        <td>{p.roleDescription || "Contributor"}</td>
                        <td>{p.allocationPercent}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Growth in current role</h2>
              <p>Compare validated skills with role requirements</p>
            </div>
            <span className="panel-badge">ROLE FIT</span>
          </div>
          <div className="data-card-body">
            {roleRequirements.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "24px" }}>
                No requirements defined for this employee's current job role.
              </div>
            ) : (
              <div className="chart-container">
                {roleRequirements.map((r, idx) => {
                  const matchingSkill = skills.find((s) => s.skillId === r.skillId);
                  const met = matchingSkill && matchingSkill.proficiencyLevel >= r.requiredLevelId;
                  return (
                    <div key={idx} className="chart-bar-row">
                      <div className="chart-bar-labels">
                        <span>{r.skillName} (Required: L{r.requiredLevelId})</span>
                        <span style={{ color: met ? "#217346" : "#a62828", fontWeight: 700 }}>
                          {matchingSkill ? `Current: L${matchingSkill.proficiencyLevel}` : "Missing"}
                        </span>
                      </div>
                      <div className="chart-track">
                        <div
                          className="chart-fill"
                          style={{
                            width: matchingSkill ? `${(matchingSkill.proficiencyLevel / 5) * 100}%` : "0%",
                            background: met ? "var(--purple-primary)" : "var(--yellow-mustard)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Skill Modal */}
      <Modal
        isOpen={isSkillModalOpen}
        title="Add Skill Evidence"
        subtitle="Self-report proficiency for manager validation"
        onClose={() => setIsSkillModalOpen(false)}
        onSubmit={handleAddSkillEvidence}
        submitLabel="Submit evidence"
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
          <label className="form-label">Proficiency Level *</label>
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
          <label className="form-label">Evidence Note</label>
          <textarea
            className="form-textarea"
            rows="3"
            placeholder="Describe projects, achievements or evidence..."
            value={skillForm.evidenceNote}
            onChange={(e) => setSkillForm({ ...skillForm, evidenceNote: e.target.value })}
          />
        </div>
      </Modal>

      {/* Add Education Modal */}
      <Modal
        isOpen={isEduModalOpen}
        title="Add Education Qualification"
        subtitle="Record degrees and certifications"
        onClose={() => setIsEduModalOpen(false)}
        onSubmit={handleAddEducation}
        submitLabel="Save education"
      >
        <div className="form-field">
          <label className="form-label">Degree *</label>
          <input
            className="form-input"
            required
            placeholder="e.g. Bachelor of Science"
            value={eduForm.degree}
            onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Field of Study</label>
          <input
            className="form-input"
            placeholder="e.g. Computer Science"
            value={eduForm.fieldOfStudy}
            onChange={(e) => setEduForm({ ...eduForm, fieldOfStudy: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Institution</label>
          <input
            className="form-input"
            placeholder="e.g. Stanford University"
            value={eduForm.institution}
            onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Start Year</label>
            <input
              className="form-input"
              type="number"
              value={eduForm.startYear}
              onChange={(e) => setEduForm({ ...eduForm, startYear: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">End Year</label>
            <input
              className="form-input"
              type="number"
              value={eduForm.endYear}
              onChange={(e) => setEduForm({ ...eduForm, endYear: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
