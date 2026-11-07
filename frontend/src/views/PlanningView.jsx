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
  const [projects, setProjects] = useState([]);
  const [opportunities, setOpportunities] = useState([]);

  // Create Forecast Modal
  const [isForecastModalOpen, setIsForecastModalOpen] = useState(false);
  const [forecastForm, setForecastForm] = useState({
    scenarioName: "",
    horizonMonths: 6,
    departmentId: "",
  });

  // Create Allocation Modal
  const [isAllocationModalOpen, setIsAllocationModalOpen] = useState(false);
  const [allocForm, setAllocForm] = useState({
    employeeId: "",
    projectId: "",
    opportunityId: "",
    startDate: dateToday(),
    endDate: "",
    allocationPercent: 50,
    status: "PLANNED",
  });

  useEffect(() => {
    loadForecasts();
    loadAllocations();
    loadLookups();
  }, []);

  const loadLookups = async () => {
    try {
      const [deptRes, empRes, projRes, oppRes] = await Promise.all([
        api("/api/departments"),
        api("/api/employees?page=0&size=100&sort=lastName,asc"),
        api("/api/projects"),
        api("/api/opportunities"),
      ]);
      setDepartments(asList(deptRes));
      setEmployees(empRes?.content ? empRes.content : asList(empRes));
      setProjects(asList(projRes));
      setOpportunities(asList(oppRes));
    } catch (err) {
      console.error(err);
    }
  };

  const loadForecasts = async () => {
    try {
      const res = await api("/api/forecasts");
      setForecasts(asList(res));
    } catch (err) {
      console.error(err);
    }
  };

  const loadAllocations = async () => {
    try {
      const res = await api("/api/allocations");
      setAllocations(asList(res));
    } catch (err) {
      console.error(err);
    }
  };

  const handleLoadCapacity = async (generate = false) => {
    setLoadingCapacity(true);
    try {
      const endpoint = generate
        ? `/api/capacity-snapshots/generate?date=${encodeURIComponent(capacityDate)}`
        : `/api/capacity-snapshots?date=${encodeURIComponent(capacityDate)}`;
      const res = await api(endpoint, { method: generate ? "POST" : "GET" });
      setCapacityRows(asList(res));
      showToast(generate ? "Capacity snapshot generated." : "Capacity snapshot loaded.");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingCapacity(false);
    }
  };

  const handleCreateForecast = async () => {
    try {
      await api("/api/forecasts", {
        method: "POST",
        body: {
          scenarioName: forecastForm.scenarioName,
          horizonMonths: Number(forecastForm.horizonMonths),
          departmentId: forecastForm.departmentId ? Number(forecastForm.departmentId) : null,
          lines: [],
        },
      });
      showToast("Demand forecast created.");
      setIsForecastModalOpen(false);
      loadForecasts();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleCreateAllocation = async () => {
    if (!allocForm.employeeId) return;
    try {
      await api("/api/allocations", {
        method: "POST",
        body: {
          employeeId: Number(allocForm.employeeId),
          projectId: allocForm.projectId ? Number(allocForm.projectId) : null,
          opportunityId: allocForm.opportunityId ? Number(allocForm.opportunityId) : null,
          startDate: allocForm.startDate,
          endDate: allocForm.endDate || null,
          allocationPercent: Number(allocForm.allocationPercent),
          status: allocForm.status,
        },
      });
      showToast("Allocation created.");
      setIsAllocationModalOpen(false);
      loadAllocations();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <h2>Planning &amp; capacity</h2>
          <p>Model future demand, create employee allocations and review department capacity snapshots.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button className="btn btn-primary" onClick={() => setIsForecastModalOpen(true)}>
            ＋ Create forecast
          </button>
          <button className="btn" onClick={() => setIsAllocationModalOpen(true)}>
            ＋ Allocation
          </button>
        </div>
      </div>

      <div className="grid-two">
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Demand forecasts</h2>
              <p>Planning horizons and capability targets</p>
            </div>
            <span className="panel-badge">{forecasts.length} SCENARIOS</span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Horizon</th>
                    <th>Department</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {forecasts.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px" }}>
                        No demand forecasts created yet.
                      </td>
                    </tr>
                  ) : (
                    forecasts.map((f) => (
                      <tr key={f.id}>
                        <td><strong>{f.scenarioName}</strong></td>
                        <td>{f.horizonMonths} months</td>
                        <td>{f.departmentName || "All"}</td>
                        <td>
                          <span className={`status-pill status-${(f.status || "active").toLowerCase()}`}>
                            {f.status || "ACTIVE"}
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
              <h2>Department capacity</h2>
              <p>Snapshot records for a planning date</p>
            </div>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <input
                className="control-input"
                type="date"
                value={capacityDate}
                onChange={(e) => setCapacityDate(e.target.value)}
              />
              <button className="btn btn-small" onClick={() => handleLoadCapacity(false)}>
                Load
              </button>
              <button className="btn btn-small btn-primary" onClick={() => handleLoadCapacity(true)}>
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
                    <th>Allocated</th>
                    <th>Utilization</th>
                  </tr>
                </thead>
                <tbody>
                  {capacityRows.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px" }}>
                        Choose a date and load or generate capacity.
                      </td>
                    </tr>
                  ) : (
                    capacityRows.map((c, idx) => (
                      <tr key={idx}>
                        <td><strong>{c.departmentName}</strong></td>
                        <td>{c.headcount}</td>
                        <td>{c.allocatedHours || 0}h</td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div className="mini-track">
                              <div
                                className="mini-fill"
                                style={{ width: `${Math.min(100, c.utilizationPercent || 0)}%` }}
                              />
                            </div>
                            <span>{c.utilizationPercent || 0}%</span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="data-card" style={{ marginTop: "24px" }}>
        <div className="data-card-head">
          <div>
            <h2>Employee allocations</h2>
            <p>Active and planned commitments linked to a project or opportunity</p>
          </div>
          <button className="btn btn-small btn-primary" onClick={() => setIsAllocationModalOpen(true)}>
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
              <tbody>
                {allocations.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: "24px" }}>
                      No allocations recorded.
                    </td>
                  </tr>
                ) : (
                  allocations.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.employeeName || `Employee #${a.employeeId}`}</strong></td>
                      <td>{a.projectName || a.opportunityTitle || "General Allocation"}</td>
                      <td>{formatDate(a.startDate)} to {formatDate(a.endDate)}</td>
                      <td>{a.allocationPercent}%</td>
                      <td>
                        <span className={`status-pill status-${(a.status || "active").toLowerCase()}`}>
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
      </div>

      {/* Create Forecast Modal */}
      <Modal
        isOpen={isForecastModalOpen}
        title="Create Demand Forecast"
        subtitle="Specify planning horizon and target team"
        onClose={() => setIsForecastModalOpen(false)}
        onSubmit={handleCreateForecast}
        submitLabel="Create forecast"
      >
        <div className="form-field">
          <label className="form-label">Scenario Name *</label>
          <input
            className="form-input"
            required
            value={forecastForm.scenarioName}
            onChange={(e) => setForecastForm({ ...forecastForm, scenarioName: e.target.value })}
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Horizon (Months)</label>
            <input
              className="form-input"
              type="number"
              min="1"
              max="60"
              value={forecastForm.horizonMonths}
              onChange={(e) => setForecastForm({ ...forecastForm, horizonMonths: e.target.value })}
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
        </div>
      </Modal>

      {/* Create Allocation Modal */}
      <Modal
        isOpen={isAllocationModalOpen}
        title="Create Employee Allocation"
        subtitle="Assign personnel to project or opportunity"
        onClose={() => setIsAllocationModalOpen(false)}
        onSubmit={handleCreateAllocation}
        submitLabel="Save allocation"
      >
        <div className="form-field">
          <label className="form-label">Employee *</label>
          <select
            className="form-select"
            required
            value={allocForm.employeeId}
            onChange={(e) => setAllocForm({ ...allocForm, employeeId: e.target.value })}
          >
            <option value="">Select an employee…</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.firstName} {e.lastName} ({e.email})
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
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
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Start Date *</label>
            <input
              className="form-input"
              type="date"
              required
              value={allocForm.startDate}
              onChange={(e) => setAllocForm({ ...allocForm, startDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">End Date</label>
            <input
              className="form-input"
              type="date"
              value={allocForm.endDate}
              onChange={(e) => setAllocForm({ ...allocForm, endDate: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Allocation (%)</label>
            <input
              className="form-input"
              type="number"
              min="1"
              max="100"
              value={allocForm.allocationPercent}
              onChange={(e) => setAllocForm({ ...allocForm, allocationPercent: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={allocForm.status}
              onChange={(e) => setAllocForm({ ...allocForm, status: e.target.value })}
            >
              <option value="PLANNED">PLANNED</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
