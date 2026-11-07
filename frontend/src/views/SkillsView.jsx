import React, { useState, useEffect } from "react";
import { api, asList, formatDate } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function SkillsView({ currentUser }) {
  const { showToast } = useToast();
  const [summary, setSummary] = useState([]);
  const [pending, setPending] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [reviewerId, setReviewerId] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    loadSkillsData();
  }, [selectedDept]);

  const loadDepartments = async () => {
    try {
      const depts = await api("/api/departments");
      setDepartments(asList(depts));
    } catch (err) {
      console.error(err);
    }
  };

  const loadSkillsData = async () => {
    setLoading(true);
    try {
      const query = selectedDept ? `?departmentId=${encodeURIComponent(selectedDept)}` : "";
      const [sumRes, pendRes] = await Promise.allSettled([
        api(`/api/dashboard/skill-summary${query}`),
        api("/api/employee-skills/pending"),
      ]);

      if (sumRes.status === "fulfilled") setSummary(asList(sumRes.value));
      if (pendRes.status === "fulfilled") setPending(asList(pendRes.value));
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSkill = async (id, decision) => {
    try {
      await api(`/api/employee-skills/${id}/${decision}`, {
        method: "PATCH",
        body: { validatorEmployeeId: Number(reviewerId) || 1 },
      });
      showToast(`Skill evidence marked as ${decision}.`);
      loadSkillsData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <h2>Skills &amp; reviews</h2>
          <p>See workforce capability, inspect employee evidence and validate pending manager reviews.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label className="form-label" style={{ margin: 0 }}>
            Reviewer employee ID:
          </label>
          <input
            className="control-input"
            type="number"
            min="1"
            value={reviewerId}
            onChange={(e) => setReviewerId(e.target.value)}
            style={{ width: "70px" }}
          />
        </div>
      </div>

      <div className="notice notice-warning" style={{ marginBottom: "20px" }}>
        Review actions require a reviewer employee ID because the current session does not link the signed-in user automatically. Confirm the reviewer ID before validating or rejecting evidence.
      </div>

      <div className="analytics-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">Skill coverage</h3>
              <p className="panel-subtitle">Most represented skills with average proficiency</p>
            </div>
            <select
              className="control-select"
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="panel-body">
            {summary.length === 0 ? (
              <div style={{ textAlign: "center", padding: "24px", color: "var(--text-muted)" }}>
                No skill coverage records found.
              </div>
            ) : (
              <div className="chart-container">
                {summary.map((s, idx) => {
                  const skillName = s.skill_name || s.skillName || s.name;
                  const count = s.employee_count ?? s.employeeCount ?? s.count ?? 0;
                  const avg = Number(s.average_proficiency ?? s.averageProficiency ?? 0);
                  return (
                    <div key={idx} className="chart-bar-row">
                      <div className="chart-bar-labels">
                        <span>{skillName}</span>
                        <span>{count} people ({avg.toFixed(1)}/5 avg)</span>
                      </div>
                      <div className="chart-track">
                        <div
                          className="chart-fill"
                          style={{
                            width: `${Math.min(100, Math.max(4, (avg / 5) * 100))}%`,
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

        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Pending skill reviews</h2>
              <p>Validate or reject self-reported evidence</p>
            </div>
            <span className="panel-badge">{pending.length} PENDING</span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Skill</th>
                    <th>Level</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pending.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px" }}>
                        No pending skill submissions waiting for review.
                      </td>
                    </tr>
                  ) : (
                    pending.map((p) => (
                      <tr key={p.id}>
                        <td>{p.employeeName || `Employee #${p.employeeId}`}</td>
                        <td><strong>{p.skillName}</strong></td>
                        <td>{p.levelName || `L${p.proficiencyLevel || 1}`}</td>
                        <td>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              className="btn btn-small btn-primary"
                              onClick={() => handleReviewSkill(p.id, "validate")}
                            >
                              Validate
                            </button>
                            <button
                              className="btn btn-small"
                              style={{ color: "#c65858", borderColor: "#f2c8c8" }}
                              onClick={() => handleReviewSkill(p.id, "reject")}
                            >
                              Reject
                            </button>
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
    </div>
  );
}
