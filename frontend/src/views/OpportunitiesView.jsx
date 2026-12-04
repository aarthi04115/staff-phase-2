import React, { useState, useEffect } from "react";
import { api, asList, formatDate } from "../services/api";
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

  // Lookups
  const [departments, setDepartments] = useState([]);
  const [skills, setSkills] = useState([]);
  const [levels, setLevels] = useState([]);

  // Create Opportunity Modal & dynamic repeatable requirements
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [oppForm, setOppForm] = useState({
    title: "",
    type: "INTERNAL",
    departmentId: "",
    jobTitleId: "",
    openDate: "",
    closeDate: "",
    description: "",
    requirements: [{ skillId: "", requiredLevelId: "", weight: 1 }],
  });

  useEffect(() => {
    loadLookups();
    loadOpportunities();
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
      const list = asList(res);
      setOpportunities(list);
      if (list.length > 0) {
        selectOpportunity(list[0].id);
      } else {
        setSelectedOppId(null);
        setMatches([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // State for AI Rationale Modal
  const [selectedRationale, setSelectedRationale] = useState(null);
  const [isRationaleOpen, setIsRationaleOpen] = useState(false);
  const [loadingRationale, setLoadingRationale] = useState(false);

  const handleViewAiRationale = async (employeeId) => {
    if (!selectedOppId || !employeeId) return;
    setLoadingRationale(true);
    setIsRationaleOpen(true);
    try {
      const data = await api(`/api/v1/ai/opportunities/${selectedOppId}/candidates/${employeeId}/rationale`);
      setSelectedRationale(data);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingRationale(false);
    }
  };

  const selectOpportunity = async (id) => {
    setSelectedOppId(String(id));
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
      const list = asList(res);
      setMatches(list);
      showToast(`${list.length} candidate matches calculated.`);
      // Reload opportunities to reflect updated match count
      const updatedOpps = await api("/api/opportunities");
      setOpportunities(asList(updatedOpps));
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsMatching(false);
    }
  };

  const handleChangeMatchStatus = async (matchId, statusValue) => {
    try {
      await api(`/api/opportunity-matches/${matchId}/status`, {
        method: "PATCH",
        body: { status: statusValue },
      });
      showToast(`Candidate marked ${statusValue.toLowerCase()}.`);
      if (selectedOppId) selectOpportunity(selectedOppId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenCreateModal = () => {
    setOppForm({
      title: "",
      type: "INTERNAL",
      departmentId: "",
      jobTitleId: "",
      openDate: "",
      closeDate: "",
      description: "",
      requirements: [{ skillId: "", requiredLevelId: "", weight: 1 }],
    });
    setIsCreateModalOpen(true);
  };

  const handleAddRequirementLine = () => {
    setOppForm((prev) => ({
      ...prev,
      requirements: [...prev.requirements, { skillId: "", requiredLevelId: "", weight: 1 }],
    }));
  };

  const handleRemoveRequirementLine = (index) => {
    setOppForm((prev) => ({
      ...prev,
      requirements: prev.requirements.filter((_, idx) => idx !== index),
    }));
  };

  const handleRequirementChange = (index, field, value) => {
    setOppForm((prev) => {
      const updated = [...prev.requirements];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, requirements: updated };
    });
  };

  const handleCreateOpportunity = async () => {
    const validRequirements = oppForm.requirements
      .map((r) => ({
        skillId: r.skillId ? Number(r.skillId) : null,
        requiredLevelId: r.requiredLevelId ? Number(r.requiredLevelId) : null,
        weight: Number(r.weight || 1),
      }))
      .filter((r) => r.skillId && r.requiredLevelId);

    if (!oppForm.title.trim()) {
      showToast("Opportunity title is required.", "error");
      return;
    }
    if (validRequirements.length === 0) {
      showToast("Add at least one complete skill requirement.", "error");
      return;
    }

    try {
      await api("/api/opportunities", {
        method: "POST",
        body: {
          title: oppForm.title.trim(),
          type: oppForm.type || "INTERNAL",
          departmentId: oppForm.departmentId ? Number(oppForm.departmentId) : null,
          jobTitleId: oppForm.jobTitleId ? Number(oppForm.jobTitleId) : null,
          openDate: oppForm.openDate || null,
          closeDate: oppForm.closeDate || null,
          description: oppForm.description.trim() || null,
          requirements: validRequirements,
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
      showToast("Choose both an employee and a target job title.", "info");
      return;
    }
    try {
      const res = await api(`/api/employees/${gapEmpId}/skill-gap?targetJobTitleId=${encodeURIComponent(gapTitleId)}`, {
        method: "POST",
      });
      setGapResult(res);
      showToast("Skill-gap analysis completed.");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const selectedOpp = opportunities.find((o) => String(o.id) === String(selectedOppId));
  const openCount = opportunities.filter((o) => o.status === "OPEN").length;
  const numberFormat = new Intl.NumberFormat();

  return (
    <div className="page-view" id="view-opportunities">
      <div className="view-heading">
        <div>
          <h1>Opportunities</h1>
          <p>Create internal roles, run deterministic skill matches, review gaps and update candidate status.</p>
        </div>
        <div className="heading-actions">
          <button className="btn btn-primary" type="button" onClick={handleOpenCreateModal}>
            ＋ Create opportunity
          </button>
        </div>
      </div>

      <div className="grid-two">
        {/* Internal opportunities */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Internal opportunities</h2>
              <p>Roles and skill requirements available for matching</p>
            </div>
            <span className="panel-badge" id="opportunityCount">
              {numberFormat.format(openCount)} OPEN
            </span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Opportunity</th>
                    <th>Department</th>
                    <th>Requirements</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="opportunityRows">
                  {opportunities.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="5">
                        No opportunities yet. Create an internal role and define its skill requirements.
                      </td>
                    </tr>
                  ) : (
                    opportunities.map((item) => {
                      const isSelected = String(item.id) === String(selectedOppId);
                      return (
                        <tr key={item.id} data-selected={isSelected}>
                          <td>
                            <span className="cell-primary">{item.title}</span>
                            <span className="secondary">{item.type || "Internal opportunity"}</span>
                          </td>
                          <td>
                            <span className="cell-primary">{item.departmentName || "Any department"}</span>
                            <span className="secondary">{item.jobTitle || ""}</span>
                          </td>
                          <td>
                            {item.requirements && item.requirements.length > 0 ? (
                              <div className="tag-list">
                                {item.requirements.slice(0, 4).map((r, idx) => (
                                  <span key={idx} className="tag tag-blue">
                                    {r.skillName} · {r.requiredLevel}
                                  </span>
                                ))}
                                {item.requirements.length > 4 && (
                                  <span className="tag">+{item.requirements.length - 4}</span>
                                )}
                              </div>
                            ) : (
                              "No skill requirements"
                            )}
                          </td>
                          <td>
                            <span className={`status-pill status-${String(item.status || "open").toLowerCase()}`}>
                              {item.status || "OPEN"}
                            </span>
                          </td>
                          <td className="table-actions">
                            <button
                              className="btn btn-small btn-primary"
                              type="button"
                              onClick={() => selectOpportunity(item.id)}
                            >
                              View matches
                            </button>
                            <button
                              className="btn btn-small"
                              type="button"
                              onClick={async () => {
                                await selectOpportunity(item.id);
                                handleRunMatch();
                              }}
                            >
                              Run
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        {/* Candidate matches */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2 id="matchPanelTitle">{selectedOpp ? selectedOpp.title : "Candidate matches"}</h2>
              <p id="matchPanelHint">
                {selectedOpp
                  ? "Saved candidate scores based on weighted skill requirements"
                  : "Choose an opportunity to inspect saved matches or recalculate fit."}
              </p>
            </div>
            <button
              className="btn btn-small"
              id="runMatching"
              type="button"
              disabled={!selectedOppId || isMatching}
              onClick={handleRunMatch}
            >
              {isMatching ? "Running…" : "Run match"}
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Fit</th>
                    <th>Gaps</th>
                    <th>AI Insights</th>
                    <th>Decision</th>
                  </tr>
                </thead>
                <tbody id="opportunityMatchRows">
                  {!selectedOppId ? (
                    <tr>
                      <td className="empty-cell" colSpan="5">
                        Select an opportunity.
                      </td>
                    </tr>
                  ) : matches.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="5">
                        No matches saved yet. Click Run match to calculate qualification scores.
                      </td>
                    </tr>
                  ) : (
                    matches.map((m) => (
                      <tr key={m.match_id || m.matchId || m.id}>
                        <td>
                          <span className="cell-primary">{m.employee_name || m.employeeName}</span>
                          <span className="secondary">ID #{m.employee_id || m.employeeId}</span>
                        </td>
                        <td>{m.department_name || m.departmentName || "—"}</td>
                        <td className="cell-primary">
                          {Math.round(Number(m.match_score ?? m.matchScore ?? 0))}%
                        </td>
                        <td>{numberFormat.format(Number(m.gaps_count ?? m.gapsCount ?? 0))}</td>
                        <td>
                          <button
                            className="btn btn-small"
                            type="button"
                            style={{ background: "#ede9fe", color: "#6d28d9", border: "1px solid #ddd6fe", fontWeight: "600", fontSize: "11px", cursor: "pointer" }}
                            onClick={() => handleViewAiRationale(m.employee_id || m.employeeId)}
                          >
                            AI Rationale
                          </button>
                        </td>
                        <td className="table-actions">
                          <button
                            className="btn btn-small btn-primary"
                            type="button"
                            onClick={() => handleChangeMatchStatus(m.match_id || m.matchId || m.id, "ACCEPTED")}
                          >
                            Accept
                          </button>
                          <button
                            className="btn btn-small btn-danger"
                            type="button"
                            onClick={() => handleChangeMatchStatus(m.match_id || m.matchId || m.id, "REJECTED")}
                          >
                            Reject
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
      </div>

      {/* Individual skill-gap analysis */}
      <article className="data-card" style={{ marginTop: "14px" }}>
        <div className="data-card-head">
          <div>
            <h2>Individual skill-gap analysis</h2>
            <p>Compare an employee's evidence with a target job title's requirements</p>
          </div>
        </div>
        <div className="data-card-body">
          <div className="toolbar" style={{ margin: 0 }}>
            <div className="toolbar-start">
              <select
                className="control"
                id="gapEmployee"
                value={gapEmpId}
                onChange={(e) => setGapEmpId(e.target.value)}
              >
                <option value="">Choose employee</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.firstName} {e.lastName} · #{e.id}
                  </option>
                ))}
              </select>

              <select
                className="control"
                id="gapJobTitle"
                value={gapTitleId}
                onChange={(e) => setGapTitleId(e.target.value)}
              >
                <option value="">Choose target job title</option>
                {jobTitles.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>

              <button className="btn btn-primary" type="button" onClick={handleRunIndividualGap}>
                Analyze gaps
              </button>
            </div>
          </div>

          <div id="gapResult" style={{ marginTop: "13px" }}>
            {!gapResult ? (
              <div className="empty-state">
                Choose a person and target role to calculate a skill-gap analysis.
              </div>
            ) : (
              <div>
                <div className="metric-strip">
                  <div className="mini-stat">
                    <div className="mini-stat-label">Employee</div>
                    <div className="mini-stat-value">{gapResult.employeeName || "—"}</div>
                  </div>
                  <div className="mini-stat">
                    <div className="mini-stat-label">Target role</div>
                    <div className="mini-stat-value">{gapResult.targetJobTitle || "—"}</div>
                  </div>
                  <div className="mini-stat">
                    <div className="mini-stat-label">Skill gaps</div>
                    <div className="mini-stat-value">{gapResult.gapsCount ?? 0}</div>
                  </div>
                </div>
                <p className="muted" style={{ margin: "10px 0" }}>
                  {gapResult.summary || "Skill-gap analysis saved."}
                </p>
                {gapResult.details && gapResult.details.length > 0 && (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Skill</th>
                          <th>Current score</th>
                          <th>Required score</th>
                          <th>Gap</th>
                        </tr>
                      </thead>
                      <tbody>
                        {gapResult.details.map((d, idx) => (
                          <tr key={idx}>
                            <td>{d.skillName}</td>
                            <td>{d.currentScore ?? "None"}</td>
                            <td>{d.requiredScore}</td>
                            <td>
                              <span style={{ color: d.gap > 0 ? "var(--purple-primary)" : "inherit", fontWeight: 700 }}>
                                {d.gap > 0 ? `-${d.gap}` : "Met"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Create Opportunity Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        title="Create opportunity"
        subtitle="Define an internal role and the weighted skills required to match people."
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateOpportunity}
        submitLabel="Create & publish"
      >
        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Opportunity title *</label>
            <input
              className="form-input"
              required
              maxLength={200}
              value={oppForm.title}
              onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Type</label>
            <select
              className="form-select"
              value={oppForm.type}
              onChange={(e) => setOppForm({ ...oppForm, type: e.target.value })}
            >
              <option value="INTERNAL">INTERNAL</option>
              <option value="PROJECT">PROJECT</option>
              <option value="TEMPORARY">TEMPORARY</option>
              <option value="OTHER">OTHER</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={oppForm.departmentId}
              onChange={(e) => setOppForm({ ...oppForm, departmentId: e.target.value })}
            >
              <option value="">Any department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Related job title</label>
            <select
              className="form-select"
              value={oppForm.jobTitleId}
              onChange={(e) => setOppForm({ ...oppForm, jobTitleId: e.target.value })}
            >
              <option value="">No linked job title</option>
              {jobTitles.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Open date</label>
            <input
              className="form-input"
              type="date"
              value={oppForm.openDate}
              onChange={(e) => setOppForm({ ...oppForm, openDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Close date</label>
            <input
              className="form-input"
              type="date"
              value={oppForm.closeDate}
              onChange={(e) => setOppForm({ ...oppForm, closeDate: e.target.value })}
            />
          </div>
          <div className="form-field" style={{ gridColumn: "1 / -1" }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows="3"
              maxLength={2000}
              value={oppForm.description}
              onChange={(e) => setOppForm({ ...oppForm, description: e.target.value })}
            />
          </div>
        </div>

        <div className="repeat-head" style={{ marginTop: "15px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Weighted skill requirements</strong>
          <button className="btn btn-small" type="button" onClick={handleAddRequirementLine}>
            ＋ Add skill
          </button>
        </div>

        <div className="requirements-list" style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
          {oppForm.requirements.map((req, idx) => (
            <div key={idx} className="requirement-row" style={{ display: "grid", gridTemplateColumns: "2fr 2fr 1fr auto", gap: "8px", alignItems: "center" }}>
              <select
                className="form-select"
                required
                value={req.skillId}
                onChange={(e) => handleRequirementChange(idx, "skillId", e.target.value)}
              >
                <option value="">Select skill</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                className="form-select"
                required
                value={req.requiredLevelId}
                onChange={(e) => handleRequirementChange(idx, "requiredLevelId", e.target.value)}
              >
                <option value="">Required level</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} (L{l.levelNumber})
                  </option>
                ))}
              </select>

              <input
                className="form-input"
                type="number"
                min="1"
                placeholder="Weight"
                value={req.weight}
                onChange={(e) => handleRequirementChange(idx, "weight", e.target.value)}
              />

              <button
                className="btn btn-small btn-danger"
                type="button"
                onClick={() => handleRemoveRequirementLine(idx)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </Modal>

      {/* AI Explainability Rationale Modal */}
      <Modal
        isOpen={isRationaleOpen}
        title="AI Candidate Match Rationale"
        subtitle={selectedRationale ? `${selectedRationale.candidateName} for ${selectedRationale.opportunityTitle}` : "Loading AI intelligence…"}
        onClose={() => setIsRationaleOpen(false)}
      >
        {loadingRationale ? (
          <div style={{ textAlign: "center", padding: "30px", color: "#6b7280" }}>
            Analyzing candidate competency profile against opportunity benchmarks…
          </div>
        ) : selectedRationale ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>Suitability Verdict</span>
                <div style={{ fontSize: "15px", fontWeight: "800", color: selectedRationale.fitScore >= 75 ? "#16a34a" : selectedRationale.fitScore >= 50 ? "#d97706" : "#dc2626" }}>
                  {selectedRationale.verdict} ({Math.round(selectedRationale.fitScore)}% Fit)
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>Bench Availability</span>
                <div style={{ fontSize: "15px", fontWeight: "800", color: "#0f172a" }}>
                  {selectedRationale.availabilityPercent}% Free
                </div>
              </div>
            </div>

            <div style={{ padding: "12px 16px", background: "#fdf4ff", borderLeft: "4px solid #c084fc", borderRadius: "4px" }}>
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#7e22ce", marginBottom: "4px" }}>AI Executive Rationale</div>
              <div style={{ fontSize: "13px", color: "#374151", lineHeight: "1.5" }}>{selectedRationale.narrative}</div>
            </div>

            <div>
              <div style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a", marginBottom: "8px" }}>Competency Compliance Breakdown</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {selectedRationale.matchedSkills?.map((s, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "6px" }}>
                    <span style={{ fontSize: "13px", fontWeight: "600", color: "#166534" }}>✓ {s.skillName}</span>
                    <span style={{ fontSize: "12px", color: "#15803d" }}>L{s.candidateLevel} / L{s.requiredLevel} Required</span>
                  </div>
                ))}
                {selectedRationale.unresolvedGaps?.map((s, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "6px" }}>
                    <span style={{ fontSize: "13px", fontWeight: "600", color: "#991b1b" }}>✗ {s.skillName} ({s.status})</span>
                    <span style={{ fontSize: "12px", color: "#b91c1c" }}>L{s.candidateLevel} (Deficit: {s.gap})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
