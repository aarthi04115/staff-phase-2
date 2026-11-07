import React, { useState, useEffect } from "react";
import { api, asList } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function OpportunitiesView({ currentUser }) {
  const { showToast } = useToast();
  const [opportunities, setOpportunities] = useState([]);
  const [selectedOppId, setSelectedOppId] = useState(null);
  const [matches, setMatches] = useState([]);
  const [isMatching, setIsMatching] = useState(false);

  // Individual gap state
  const [employees, setEmployees] = useState([]);
  const [jobTitles, setJobTitles] = useState([]);
  const [gapEmpId, setGapEmpId] = useState("");
  const [gapTitleId, setGapTitleId] = useState("");
  const [gapResult, setGapResult] = useState(null);

  // Create Opportunity Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [skills, setSkills] = useState([]);
  const [levels, setLevels] = useState([]);
  const [oppForm, setOppForm] = useState({
    title: "",
    description: "",
    departmentId: "",
    status: "OPEN",
    requirements: [],
  });

  useEffect(() => {
    loadOpportunities();
    loadLookups();
  }, []);

  const loadLookups = async () => {
    try {
      const [empRes, titleRes, deptRes, skillRes, lvlRes] = await Promise.all([
        api("/api/employees?page=0&size=100&sort=lastName,asc"),
        api("/api/job-titles"),
        api("/api/departments"),
        api("/api/skills"),
        api("/api/skill-levels"),
      ]);
      setEmployees(empRes?.content ? empRes.content : asList(empRes));
      setJobTitles(asList(titleRes));
      setDepartments(asList(deptRes));
      setSkills(asList(skillRes));
      setLevels(asList(lvlRes));
    } catch (err) {
      console.error(err);
    }
  };

  const loadOpportunities = async () => {
    try {
      const res = await api("/api/opportunities");
      setOpportunities(asList(res));
    } catch (err) {
      console.error(err);
    }
  };

  const selectOpportunity = async (id) => {
    setSelectedOppId(id);
    try {
      const res = await api(`/api/opportunities/${id}/matches`);
      setMatches(asList(res));
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleRunMatch = async () => {
    if (!selectedOppId) return;
    setIsMatching(true);
    try {
      const res = await api(`/api/opportunities/${selectedOppId}/match`, { method: "POST" });
      setMatches(asList(res));
      showToast("Matching algorithm executed successfully.");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsMatching(false);
    }
  };

  const handleCreateOpportunity = async () => {
    try {
      await api("/api/opportunities", {
        method: "POST",
        body: {
          title: oppForm.title,
          description: oppForm.description,
          departmentId: oppForm.departmentId ? Number(oppForm.departmentId) : null,
          status: oppForm.status,
          requirements: oppForm.requirements,
        },
      });
      showToast("Opportunity created.");
      setIsCreateModalOpen(false);
      loadOpportunities();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleRunIndividualGap = async () => {
    if (!gapEmpId || !gapTitleId) {
      showToast("Please choose an employee and a target job title.", "info");
      return;
    }
    try {
      const res = await api(`/api/employees/${gapEmpId}/skill-gap?targetJobTitleId=${encodeURIComponent(gapTitleId)}`, {
        method: "POST",
      });
      setGapResult(res);
      showToast("Individual gap analysis computed.");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <h2>Opportunities &amp; Mobility</h2>
          <p>Create internal roles, run deterministic skill matches, review gaps and update candidate status.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsCreateModalOpen(true)}>
          ＋ Create opportunity
        </button>
      </div>

      <div className="grid-two">
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Internal opportunities</h2>
              <p>Roles available for internal matching</p>
            </div>
            <span className="panel-badge">{opportunities.length} ROLES</span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Opportunity</th>
                    <th>Department</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {opportunities.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "24px" }}>
                        No opportunities defined yet.
                      </td>
                    </tr>
                  ) : (
                    opportunities.map((opp) => (
                      <tr
                        key={opp.id}
                        style={{
                          background: selectedOppId === opp.id ? "var(--purple-light)" : "transparent",
                          cursor: "pointer",
                        }}
                        onClick={() => selectOpportunity(opp.id)}
                      >
                        <td>
                          <strong>{opp.title}</strong>
                          <div className="secondary-text">{opp.description || "No description"}</div>
                        </td>
                        <td>{opp.departmentName || "—"}</td>
                        <td>
                          <span className={`status-pill status-${(opp.status || "open").toLowerCase()}`}>
                            {opp.status || "OPEN"}
                          </span>
                        </td>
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
              <h2>Candidate matches</h2>
              <p>Inspect ranked talent fit for selected role</p>
            </div>
            <button
              className="btn btn-small btn-highlight"
              disabled={!selectedOppId || isMatching}
              onClick={handleRunMatch}
            >
              {isMatching ? "Calculating…" : "Run match"}
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Fit Score</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {!selectedOppId ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "24px" }}>
                        Select an opportunity to view or run candidate matches.
                      </td>
                    </tr>
                  ) : matches.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "24px" }}>
                        No matches recorded yet. Click 'Run match' to evaluate the workforce.
                      </td>
                    </tr>
                  ) : (
                    matches.map((m) => {
                      const empName = m.employeeName || m.employee_name || `Employee #${m.employeeId || m.employee_id}`;
                      const score = Math.round(Number(m.matchScore ?? m.match_score ?? 0));
                      const stat = m.matchStatus || m.match_status || m.status || "SUGGESTED";
                      return (
                        <tr key={m.id}>
                          <td>
                            <strong>{empName}</strong>
                          </td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <div className="mini-track">
                                <div
                                  className="mini-fill"
                                  style={{ width: `${Math.min(100, score)}%` }}
                                />
                              </div>
                              <span>{score}%</span>
                            </div>
                          </td>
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
      </div>

      {/* Individual Skill Gap Analysis */}
      <div className="data-card" style={{ marginTop: "24px" }}>
        <div className="data-card-head">
          <div>
            <h2>Individual skill-gap analysis</h2>
            <p>Compare an employee's evidence with a target job title's requirements</p>
          </div>
        </div>
        <div className="data-card-body">
          <div className="toolbar" style={{ border: "none", padding: 0, marginBottom: "16px" }}>
            <div className="toolbar-group">
              <select
                className="control-select"
                value={gapEmpId}
                onChange={(e) => setGapEmpId(e.target.value)}
              >
                <option value="">Choose employee…</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.firstName} {e.lastName}
                  </option>
                ))}
              </select>

              <select
                className="control-select"
                value={gapTitleId}
                onChange={(e) => setGapTitleId(e.target.value)}
              >
                <option value="">Choose target job title…</option>
                {jobTitles.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>

              <button className="btn btn-primary" onClick={handleRunIndividualGap}>
                Analyze gaps
              </button>
            </div>
          </div>

          {gapResult ? (
            <div style={{ padding: "16px", background: "var(--bg-ivory)", borderRadius: "var(--radius-md)" }}>
              <div style={{ fontWeight: "700", marginBottom: "8px" }}>
                Analysis for {gapResult.employeeName || "Employee"} → {gapResult.targetJobTitle || "Target Role"}
              </div>
              <p className="secondary-text" style={{ marginBottom: "12px" }}>
                {gapResult.summary || `${gapResult.gapsCount ?? 0} skill gap(s) identified.`}
              </p>
              {gapResult.gaps && gapResult.gaps.length > 0 && (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Skill</th>
                        <th>Current Score</th>
                        <th>Required Score</th>
                        <th>Gap</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gapResult.gaps.map((g, idx) => (
                        <tr key={idx}>
                          <td><strong>{g.skillName}</strong></td>
                          <td>{g.currentScore}</td>
                          <td>{g.requiredScore}</td>
                          <td><span className="status-pill status-rejected">-{g.gap}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)" }}>
              Select an employee and role to calculate their qualification fit.
            </div>
          )}
        </div>
      </div>

      {/* Create Opportunity Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        title="Create Internal Opportunity"
        subtitle="Define role requirements and departmental team"
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateOpportunity}
        submitLabel="Create opportunity"
      >
        <div className="form-field">
          <label className="form-label">Role Title *</label>
          <input
            className="form-input"
            required
            value={oppForm.title}
            onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Description</label>
          <textarea
            className="form-textarea"
            rows="3"
            value={oppForm.description}
            onChange={(e) => setOppForm({ ...oppForm, description: e.target.value })}
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={oppForm.departmentId}
              onChange={(e) => setOppForm({ ...oppForm, departmentId: e.target.value })}
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={oppForm.status}
              onChange={(e) => setOppForm({ ...oppForm, status: e.target.value })}
            >
              <option value="OPEN">OPEN</option>
              <option value="CLOSED">CLOSED</option>
              <option value="DRAFT">DRAFT</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
