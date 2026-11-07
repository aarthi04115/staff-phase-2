import React, { useState, useEffect } from "react";
import { api, asList } from "../services/api";

export default function OverviewView({ onNavigate, onAddEmployee }) {
  const [summary, setSummary] = useState(null);
  const [skills, setSkills] = useState([]);
  const [capacity, setCapacity] = useState([]);
  const [matches, setMatches] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOverviewData();
  }, [selectedDept]);

  const loadOverviewData = async () => {
    try {
      const [sumRes, skillRes, capRes, matchRes, depts] = await Promise.allSettled([
        api("/api/dashboard/summary"),
        api(`/api/dashboard/skill-summary${selectedDept ? `?departmentId=${encodeURIComponent(selectedDept)}` : ""}`),
        api("/api/dashboard/capacity"),
        api("/api/dashboard/opportunity-matches"),
        api("/api/departments"),
      ]);

      if (sumRes.status === "fulfilled") setSummary(sumRes.value);
      if (skillRes.status === "fulfilled") setSkills(asList(skillRes.value));
      if (capRes.status === "fulfilled") setCapacity(asList(capRes.value));
      if (matchRes.status === "fulfilled") setMatches(asList(matchRes.value));
      if (depts.status === "fulfilled") setDepartments(asList(depts.value));
    } catch (err) {
      console.error("Failed to load overview data", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-mark" />
            WORKFORCE INTELLIGENCE
          </div>
          <h1 className="hero-title">
            People, skills and opportunity
            <br />
            in one clear view.
          </h1>
          <p className="hero-desc">
            Explore your workforce, review capabilities and move talent toward the work that matters.
          </p>
        </div>
        <div className="hero-badge-card">
          <div className="hero-badge-icon">◉</div>
          <div>
            <div className="hero-badge-label">People in the workforce</div>
            <div className="hero-badge-val">
              {summary?.employees ?? summary?.activeEmployees ?? "—"}
            </div>
          </div>
        </div>
      </section>

      <div className="section-header">
        <div>
          <h2>Organization snapshot</h2>
          <p>Live indicators across people, skills, mobility and planning</p>
        </div>
        <span className="section-kicker">Live metrics</span>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-label">Active workforce</span>
            <div className="kpi-icon-wrap">👥</div>
          </div>
          <div className="kpi-value">{summary?.employees ?? summary?.activeEmployees ?? "0"}</div>
          <div className="kpi-note">Active employees registered</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-label">Skills catalog</span>
            <div className="kpi-icon-wrap highlight">✳</div>
          </div>
          <div className="kpi-value">{summary?.skills ?? summary?.skillsTracked ?? "0"}</div>
          <div className="kpi-note">Tracked competency items</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-label">Open opportunities</span>
            <div className="kpi-icon-wrap">↗</div>
          </div>
          <div className="kpi-value">{summary?.openOpportunities ?? "0"}</div>
          <div className="kpi-note">Internal roles accepting matches</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-head">
            <span className="kpi-label">Pending reviews</span>
            <div className="kpi-icon-wrap highlight">📋</div>
          </div>
          <div className="kpi-value">{summary?.pendingSkillValidations ?? summary?.pendingReviews ?? "0"}</div>
          <div className="kpi-note">Self-reported evidence to validate</div>
        </div>
      </div>

      <div className="section-header">
        <div>
          <h2>Workforce signals</h2>
          <p>Skill coverage, opportunity fit and department capacity</p>
        </div>
      </div>

      <div className="analytics-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">Most represented skills</h3>
              <p className="panel-subtitle">Average proficiency and coverage among active employees</p>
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
            {skills.length === 0 ? (
              <div style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)" }}>
                No skill coverage records found.
              </div>
            ) : (
              <div className="chart-container">
                {skills.slice(0, 5).map((s, idx) => {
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

        <div className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">Department capacity</h3>
              <p className="panel-subtitle">Latest capacity snapshot by team</p>
            </div>
            <span className="panel-badge">CAPACITY</span>
          </div>
          <div className="panel-body">
            {capacity.length === 0 ? (
              <div style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)" }}>
                No capacity snapshots found.
              </div>
            ) : (
              <div className="chart-container">
                {capacity.slice(0, 5).map((c, idx) => {
                  const deptName = c.department_name || c.departmentName || "Department";
                  const util = Number(c.avg_utilization_percent ?? c.utilizationPercent ?? 0);
                  const headcount = c.headcount ?? 0;
                  return (
                    <div key={idx} className="chart-bar-row">
                      <div className="chart-bar-labels">
                        <span>{deptName} ({headcount} staff)</span>
                        <span>{util.toFixed(1)}%</span>
                      </div>
                      <div className="chart-track">
                        <div
                          className="chart-fill match"
                          style={{
                            width: `${Math.min(100, Math.max(2, util))}%`,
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

      <div className="grid-two" style={{ marginTop: "20px" }}>
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Top opportunity matches</h2>
              <p>Highest saved scores across open roles</p>
            </div>
            <button className="btn btn-small" onClick={() => onNavigate("opportunities")}>
              Open matching
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Opportunity</th>
                    <th>Employee</th>
                    <th>Fit</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {matches.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px" }}>
                        No opportunity matches recorded yet.
                      </td>
                    </tr>
                  ) : (
                    matches.slice(0, 5).map((m, idx) => {
                      const oppTitle = m.opportunity_title || m.opportunityTitle || "Role";
                      const empName = m.employee_name || m.employeeName || `ID #${m.employee_id || m.employeeId}`;
                      const score = Math.round(Number(m.match_score ?? m.matchScore ?? 0));
                      const stat = m.match_status || m.matchStatus || m.status || "SUGGESTED";
                      return (
                        <tr key={idx}>
                          <td><strong>{oppTitle}</strong></td>
                          <td>{empName}</td>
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

        <div className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">Quick actions</h3>
              <p className="panel-subtitle">Go directly to common workforce tasks</p>
            </div>
          </div>
          <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <button className="btn" onClick={() => onNavigate("people")}>
              Add or find a person
            </button>
            <button className="btn" onClick={() => onNavigate("skills")}>
              Review skill evidence
            </button>
            <button className="btn" onClick={() => onNavigate("learning")}>
              Manage assessments
            </button>
            <button className="btn" onClick={() => onNavigate("planning")}>
              Plan capacity
            </button>
            <div className="notice" style={{ marginTop: "14px" }}>
              All sections use the existing authenticated REST APIs. Your session credentials and role permissions are preserved.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
