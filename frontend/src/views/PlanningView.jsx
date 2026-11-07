import React, { useState, useEffect } from "react";
import { api, asList, formatDate, dateToday } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function PlanningView({ currentUser }) {
  const { showToast } = useToast();
  const [forecasts, setForecasts] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [capacityDate, setCapacityDate] = useState(dateToday());
  const [capacityRows, setCapacityRows] = useState([]);
  const [loadingCapacity, setLoadingCapacity] = useState(false);

  // Lookups
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [jobTitles, setJobTitles] = useState([]);
  const [skills, setSkills] = useState([]);
  const [levels, setLevels] = useState([]);
  const [projects, setProjects] = useState([]);
  const [opportunities, setOpportunities] = useState([]);

  // Create Forecast Modal & repeatable lines
  const [isForecastModalOpen, setIsForecastModalOpen] = useState(false);
  const [forecastForm, setForecastForm] = useState({
    name: "",
    departmentId: "",
    horizonStart: dateToday(),
    horizonEnd: "",
    lines: [
      {
        jobTitleId: "",
        skillId: "",
        requiredLevelId: "",
        periodStart: dateToday(),
        periodEnd: "",
        requiredHeadcount: 1,
        notes: "",
      },
    ],
  });

  // Create Allocation Modal
  const [isAllocationModalOpen, setIsAllocationModalOpen] = useState(false);
  const [allocForm, setAllocForm] = useState({
    employeeId: "",
    allocationPercent: 100,
    projectId: "",
    opportunityId: "",
    startDate: dateToday(),
    endDate: "",
    notes: "",
  });

  useEffect(() => {
    loadLookups();
    loadPlanningData();
  }, []);

  const loadLookups = async () => {
    try {
      const [deptRes, empRes, titleRes, sRes, lRes, projRes, oppRes] = await Promise.all([
        api("/api/departments"),
        api("/api/employees?page=0&size=100&sort=lastName,asc"),
        api("/api/job-titles"),
        api("/api/skills"),
        api("/api/skill-levels"),
        api("/api/projects"),
        api("/api/opportunities"),
      ]);
      setDepartments(asList(deptRes));
      setEmployees(empRes?.content ? empRes.content : asList(empRes));
      setJobTitles(asList(titleRes));
      setSkills(asList(sRes));
      setLevels(asList(lRes));
      setProjects(asList(projRes));
      setOpportunities(asList(oppRes));
    } catch (err) {
      console.error(err);
    }
  };

  const loadPlanningData = async () => {
    try {
      const [fRes, aRes] = await Promise.allSettled([
        api("/api/forecasts"),
        api("/api/allocations"),
      ]);
      if (fRes.status === "fulfilled") setForecasts(asList(fRes.value));
      if (aRes.status === "fulfilled") setAllocations(asList(aRes.value));
    } catch (err) {
      console.error(err);
    }
  };

  const handleLoadCapacity = async (generate = false) => {
    setLoadingCapacity(true);
    try {
      const date = capacityDate || dateToday();
      const endpoint = generate
        ? `/api/capacity-snapshots/generate?date=${encodeURIComponent(date)}`
        : `/api/capacity-snapshots?date=${encodeURIComponent(date)}`;
      const res = await api(endpoint, { method: generate ? "POST" : "GET" });
      setCapacityRows(asList(res));
      showToast(generate ? "Capacity snapshot generated." : "Capacity snapshot loaded.");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingCapacity(false);
    }
  };

  const handleUpdateForecastStatus = async (id, status) => {
    try {
      await api(`/api/forecasts/${id}/status?status=${encodeURIComponent(status)}`, { method: "PATCH" });
      showToast(`Forecast marked ${status.toLowerCase()}.`);
      loadPlanningData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenForecastModal = () => {
    setForecastForm({
      name: "",
      departmentId: "",
      horizonStart: dateToday(),
      horizonEnd: "",
      lines: [
        {
          jobTitleId: "",
          skillId: "",
          requiredLevelId: "",
          periodStart: dateToday(),
          periodEnd: "",
          requiredHeadcount: 1,
          notes: "",
        },
      ],
    });
    setIsForecastModalOpen(true);
  };

  const handleAddForecastLine = () => {
    setForecastForm((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          jobTitleId: "",
          skillId: "",
          requiredLevelId: "",
          periodStart: dateToday(),
          periodEnd: "",
          requiredHeadcount: 1,
          notes: "",
        },
      ],
    }));
  };

  const handleRemoveForecastLine = (index) => {
    setForecastForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, idx) => idx !== index),
    }));
  };

  const handleForecastLineChange = (index, field, value) => {
    setForecastForm((prev) => {
      const lines = [...prev.lines];
      lines[index] = { ...lines[index], [field]: value };
      return { ...prev, lines };
    });
  };

  const handleCreateForecast = async () => {
    if (!forecastForm.name.trim()) {
      showToast("Scenario name is required.", "error");
      return;
    }
    if (!forecastForm.horizonStart || !forecastForm.horizonEnd) {
      showToast("Horizon start and end dates are required.", "error");
      return;
    }
    if (forecastForm.horizonEnd < forecastForm.horizonStart) {
      showToast("The horizon end must be on or after the horizon start.", "error");
      return;
    }

    if (!forecastForm.lines.length) {
      showToast("Add at least one demand line.", "error");
      return;
    }

    for (const line of forecastForm.lines) {
      if (!line.periodStart || !line.periodEnd || Number(line.requiredHeadcount || 0) < 1) {
        showToast("Each demand line needs dates and a headcount of at least one.", "error");
        return;
      }
      if (line.periodEnd < line.periodStart) {
        showToast("A demand line ends before it starts.", "error");
        return;
      }
    }

    try {
      const payload = {
        name: forecastForm.name.trim(),
        departmentId: forecastForm.departmentId ? Number(forecastForm.departmentId) : null,
        horizonStart: forecastForm.horizonStart,
        horizonEnd: forecastForm.horizonEnd,
        lines: forecastForm.lines.map((line) => ({
          jobTitleId: line.jobTitleId ? Number(line.jobTitleId) : null,
          skillId: line.skillId ? Number(line.skillId) : null,
          requiredLevelId: line.requiredLevelId ? Number(line.requiredLevelId) : null,
          periodStart: line.periodStart,
          periodEnd: line.periodEnd,
          requiredHeadcount: Number(line.requiredHeadcount || 1),
          notes: line.notes.trim() || null,
        })),
      };

      await api("/api/forecasts", { method: "POST", body: payload });
      showToast("Demand forecast created.");
      setIsForecastModalOpen(false);
      loadPlanningData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenAllocationModal = () => {
    setAllocForm({
      employeeId: "",
      allocationPercent: 100,
      projectId: "",
      opportunityId: "",
      startDate: dateToday(),
      endDate: "",
      notes: "",
    });
    setIsAllocationModalOpen(true);
  };

  const handleCreateAllocation = async () => {
    if (!allocForm.employeeId) {
      showToast("Employee is required.", "error");
      return;
    }
    if (!allocForm.startDate) {
      showToast("Start date is required.", "error");
      return;
    }
    try {
      await api("/api/allocations", {
        method: "POST",
        body: {
          employeeId: Number(allocForm.employeeId),
          allocationPercent: Number(allocForm.allocationPercent || 100),
          projectId: allocForm.projectId ? Number(allocForm.projectId) : null,
          opportunityId: allocForm.opportunityId ? Number(allocForm.opportunityId) : null,
          startDate: allocForm.startDate,
          endDate: allocForm.endDate || null,
          notes: allocForm.notes.trim() || null,
        },
      });
      showToast("Allocation created.");
      setIsAllocationModalOpen(false);
      loadPlanningData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const numberFormat = new Intl.NumberFormat();

  return (
    <div className="page-view" id="view-planning">
      <div className="view-heading">
        <div>
          <h1>Planning &amp; capacity</h1>
          <p>Model future demand, create employee allocations and review department capacity snapshots.</p>
        </div>
        <div className="heading-actions">
          <button className="btn btn-primary" type="button" onClick={handleOpenForecastModal}>
            ＋ Create forecast
          </button>
          <button className="btn" type="button" onClick={handleOpenAllocationModal}>
            ＋ Allocation
          </button>
        </div>
      </div>

      <div className="grid-two">
        {/* Demand forecasts */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Demand forecasts</h2>
              <p>Planning horizons and required capability</p>
            </div>
            <span className="panel-badge" id="forecastCount">
              {numberFormat.format(forecasts.length)} FORECASTS
            </span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Horizon</th>
                    <th>Department</th>
                    <th>Demand lines</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="forecastRows">
                  {forecasts.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="6">
                        No forecast scenarios yet. Create one with a horizon and at least one demand line.
                      </td>
                    </tr>
                  ) : (
                    forecasts.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <span className="cell-primary">{item.name}</span>
                          <span className="secondary">Scenario #{item.id}</span>
                        </td>
                        <td>{`${formatDate(item.horizonStart)} – ${formatDate(item.horizonEnd)}`}</td>
                        <td>{item.departmentName || "All departments"}</td>
                        <td>{numberFormat.format((item.lines || []).length)}</td>
                        <td>
                          <span className={`status-pill status-${String(item.status || "draft").toLowerCase()}`}>
                            {item.status || "DRAFT"}
                          </span>
                        </td>
                        <td className="table-actions">
                          {item.status !== "ACTIVE" && (
                            <button
                              className="btn btn-small"
                              type="button"
                              onClick={() => handleUpdateForecastStatus(item.id, "ACTIVE")}
                            >
                              Activate
                            </button>
                          )}
                          {item.status !== "COMPLETED" && (
                            <button
                              className="btn btn-small"
                              type="button"
                              onClick={() => handleUpdateForecastStatus(item.id, "COMPLETED")}
                            >
                              Complete
                            </button>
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

        {/* Department capacity */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Department capacity</h2>
              <p>Snapshot records for one planning date</p>
            </div>
            <div className="inline-controls" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <input
                className="control"
                id="capacityDate"
                type="date"
                aria-label="Capacity date"
                value={capacityDate}
                onChange={(e) => setCapacityDate(e.target.value)}
              />
              <button
                className="btn btn-small"
                type="button"
                disabled={loadingCapacity}
                onClick={() => handleLoadCapacity(false)}
              >
                Load
              </button>
              <button
                className="btn btn-small btn-primary"
                type="button"
                disabled={loadingCapacity}
                onClick={() => handleLoadCapacity(true)}
              >
                Generate
              </button>
            </div>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Headcount</th>
                    <th>Available hours</th>
                    <th>Allocated</th>
                    <th>Utilization</th>
                  </tr>
                </thead>
                <tbody id="capacityRows">
                  {capacityRows.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="5">
                        Choose a date and load capacity.
                      </td>
                    </tr>
                  ) : (
                    capacityRows.map((item, idx) => {
                      const utilization = Number(item.utilizationPercent || 0);
                      return (
                        <tr key={idx}>
                          <td>
                            <span className="cell-primary">{item.departmentName}</span>
                            <span className="secondary">{item.jobTitle || "All roles"}</span>
                          </td>
                          <td>{numberFormat.format(Number(item.headcount || 0))}</td>
                          <td>{Number(item.availableHours || 0).toLocaleString()}</td>
                          <td>{Number(item.allocatedHours || 0).toLocaleString()}</td>
                          <td>
                            <span>{utilization.toFixed(1)}%</span>
                            {utilization > 100 && (
                              <span className="secondary" style={{ display: "block", color: "#c65858" }}>
                                Above 100% · review
                              </span>
                            )}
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
      </div>

      {/* Employee allocations */}
      <article className="data-card" style={{ marginTop: "14px" }}>
        <div className="data-card-head">
          <div>
            <h2>Employee allocations</h2>
            <p>Planned or active commitments linked to a project or opportunity</p>
          </div>
          <button className="btn btn-small" type="button" onClick={handleOpenAllocationModal}>
            ＋ Add allocation
          </button>
        </div>
        <div className="data-card-body flush">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Assignment</th>
                  <th>Dates</th>
                  <th>Allocation</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody id="allocationRows">
                {allocations.length === 0 ? (
                  <tr>
                    <td className="empty-cell" colSpan="5">
                      No employee allocations recorded yet.
                    </td>
                  </tr>
                ) : (
                  allocations.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <span className="cell-primary">{a.employeeName}</span>
                        <span className="secondary">{a.departmentName || `ID #${a.employeeId}`}</span>
                      </td>
                      <td>
                        <span className="cell-primary">
                          {a.projectName || a.opportunityTitle || "General allocation"}
                        </span>
                        <span className="secondary">
                          {a.projectId ? "Project" : a.opportunityId ? "Opportunity" : "Assignment"}
                        </span>
                      </td>
                      <td>
                        <span className="cell-primary">{formatDate(a.startDate)}</span>
                        <span className="secondary">
                          {a.endDate ? `Through ${formatDate(a.endDate)}` : "No end date"}
                        </span>
                      </td>
                      <td>{a.allocationPercent != null ? `${a.allocationPercent}%` : "—"}</td>
                      <td>
                        <span className={`status-pill status-${String(a.status || "planned").toLowerCase()}`}>
                          {a.status || "PLANNED"}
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

      {/* Create Demand Forecast Modal */}
      <Modal
        isOpen={isForecastModalOpen}
        title="Create demand forecast"
        subtitle="Create a planning horizon and at least one dated demand line."
        onClose={() => setIsForecastModalOpen(false)}
        onSubmit={handleCreateForecast}
        submitLabel="Save forecast"
      >
        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Scenario name *</label>
            <input
              className="form-input"
              required
              maxLength={200}
              value={forecastForm.name}
              onChange={(e) => setForecastForm({ ...forecastForm, name: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={forecastForm.departmentId}
              onChange={(e) => setForecastForm({ ...forecastForm, departmentId: e.target.value })}
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Horizon start *</label>
            <input
              className="form-input"
              type="date"
              required
              value={forecastForm.horizonStart}
              onChange={(e) => setForecastForm({ ...forecastForm, horizonStart: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Horizon end *</label>
            <input
              className="form-input"
              type="date"
              required
              value={forecastForm.horizonEnd}
              onChange={(e) => setForecastForm({ ...forecastForm, horizonEnd: e.target.value })}
            />
          </div>
        </div>

        <div className="repeat-head" style={{ marginTop: "14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Demand lines</strong>
          <button className="btn btn-small" type="button" onClick={handleAddForecastLine}>
            ＋ Add line
          </button>
        </div>

        <div className="forecast-lines" style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "10px" }}>
          {forecastForm.lines.map((line, idx) => (
            <div key={idx} className="forecast-line-row" style={{ padding: "10px", border: "1px solid var(--line-border)", borderRadius: "8px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginBottom: "8px" }}>
                <select
                  className="form-select"
                  value={line.jobTitleId}
                  onChange={(e) => handleForecastLineChange(idx, "jobTitleId", e.target.value)}
                >
                  <option value="">Job title (optional)</option>
                  {jobTitles.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>

                <select
                  className="form-select"
                  value={line.skillId}
                  onChange={(e) => handleForecastLineChange(idx, "skillId", e.target.value)}
                >
                  <option value="">Skill (optional)</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <select
                  className="form-select"
                  value={line.requiredLevelId}
                  onChange={(e) => handleForecastLineChange(idx, "requiredLevelId", e.target.value)}
                >
                  <option value="">Level (optional)</option>
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} (L{l.levelNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 100px auto", gap: "8px", alignItems: "center" }}>
                <input
                  className="form-input"
                  type="date"
                  placeholder="Start"
                  value={line.periodStart}
                  onChange={(e) => handleForecastLineChange(idx, "periodStart", e.target.value)}
                />
                <input
                  className="form-input"
                  type="date"
                  placeholder="End"
                  value={line.periodEnd}
                  onChange={(e) => handleForecastLineChange(idx, "periodEnd", e.target.value)}
                />
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  placeholder="Headcount"
                  value={line.requiredHeadcount}
                  onChange={(e) => handleForecastLineChange(idx, "requiredHeadcount", e.target.value)}
                />
                {forecastForm.lines.length > 1 && (
                  <button
                    className="btn btn-small btn-danger"
                    type="button"
                    onClick={() => handleRemoveForecastLine(idx)}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Create Allocation Modal */}
      <Modal
        isOpen={isAllocationModalOpen}
        title="Create allocation"
        subtitle="Commit part of an employee's capacity to a project or opportunity."
        onClose={() => setIsAllocationModalOpen(false)}
        onSubmit={handleCreateAllocation}
        submitLabel="Create allocation"
      >
        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Employee *</label>
            <select
              className="form-select"
              required
              value={allocForm.employeeId}
              onChange={(e) => setAllocForm({ ...allocForm, employeeId: e.target.value })}
            >
              <option value="">Select an employee</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.firstName} {e.lastName} · #{e.id}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Allocation (%) *</label>
            <input
              className="form-input"
              type="number"
              min="0"
              max="100"
              step="0.01"
              required
              value={allocForm.allocationPercent}
              onChange={(e) => setAllocForm({ ...allocForm, allocationPercent: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Project</label>
            <select
              className="form-select"
              value={allocForm.projectId}
              onChange={(e) => setAllocForm({ ...allocForm, projectId: e.target.value, opportunityId: "" })}
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Opportunity</label>
            <select
              className="form-select"
              value={allocForm.opportunityId}
              onChange={(e) => setAllocForm({ ...allocForm, opportunityId: e.target.value, projectId: "" })}
            >
              <option value="">None</option>
              {opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Start date *</label>
            <input
              className="form-input"
              type="date"
              required
              value={allocForm.startDate}
              onChange={(e) => setAllocForm({ ...allocForm, startDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">End date</label>
            <input
              className="form-input"
              type="date"
              value={allocForm.endDate}
              onChange={(e) => setAllocForm({ ...allocForm, endDate: e.target.value })}
            />
          </div>
          <div className="form-field" style={{ gridColumn: "1 / -1" }}>
            <label className="form-label">Notes</label>
            <textarea
              className="form-textarea"
              rows="2"
              maxLength={1000}
              value={allocForm.notes}
              onChange={(e) => setAllocForm({ ...allocForm, notes: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
