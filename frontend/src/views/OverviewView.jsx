import React, { useState, useEffect } from "react";
import { api, asList } from "../services/api";

const KPI_CONFIGS = [
  { label: "Employees", key: "employees", note: "People in the workforce", tag: "PEOPLE", tone: "blue", icon: "◎" },
  { label: "Departments", key: "departments", note: "Teams across the organization", tag: "TEAMS", tone: "teal", icon: "▦" },
  { label: "Skills", key: "skills", note: "In the capability taxonomy", tag: "CAPABILITY", tone: "violet", icon: "✳" },
  { label: "Open opportunities", key: "openOpportunities", note: "Roles ready for matching", tag: "MOBILITY", tone: "amber", icon: "↗" },
  { label: "Pending skill reviews", key: "pendingSkillValidations", note: "Evidence awaiting review", tag: "REVIEW", tone: "rose", icon: "✓" },
  { label: "Assessment reviews", key: "pendingAssessmentValidations", note: "Completed results to validate", tag: "LEARNING", tone: "sky", icon: "◷" },
  { label: "Forecasts", key: "forecasts", note: "Demand planning scenarios", tag: "PLANNING", tone: "green", icon: "⌁" },
];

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

  const numberFormat = new Intl.NumberFormat();
  const maxCapacity = Math.max(1, ...capacity.map((c) => Number(c.avg_utilization_percent ?? c.utilizationPercent ?? 0)));

  return (
    <div className="page-view" id="view-overview">
      <section className="hero" aria-labelledby="pageTitle">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-mark" />
            WORKFORCE INTELLIGENCE
          </div>
          <h1 id="pageTitle">
            People, skills and opportunity
            <br />
            in one clear view.
          </h1>
          <p>
            Explore your workforce, review capabilities and move talent toward the work that matters.
          </p>
        </div>
        <div className="hero-side">
          <div className="hero-side-icon" aria-hidden="true">◎</div>
          <div>
            <div className="hero-side-label">People in the workforce</div>
            <div className="hero-side-value" id="heroWorkforce">
              {summary?.employees != null ? numberFormat.format(Number(summary.employees)) : "—"}
            </div>
          </div>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <h2>Organization snapshot</h2>
          <p>Live indicators across people, skills, mobility and planning</p>
        </div>
        <span className="section-kicker">Live metrics</span>
      </div>

      <div className="kpi-grid" id="kpis" aria-live="polite">
        {summary == null ? (
          <>
            <div className="kpi skeleton"><div className="kpi-label">Loading workforce data…</div></div>
            <div className="kpi skeleton" />
            <div className="kpi skeleton" />
            <div className="kpi skeleton" />
          </>
        ) : (
          KPI_CONFIGS.map(({ label, key, note, tag, tone, icon }) => (
            <article key={key} className={`kpi tone-${tone}`}>
              <div className="kpi-head">
                <span className="kpi-icon">{icon}</span>
                <span className="kpi-tag">{tag}</span>
              </div>
              <div className="kpi-label">{label}</div>
              <div className="kpi-value">
                {numberFormat.format(Number(summary[key] || 0))}
              </div>
              <div className="kpi-note">{note}</div>
            </article>
          ))
        )}
      </div>

      <div className="section-heading">
        <div>
          <h2>Workforce signals</h2>
          <p>Skill coverage, opportunity fit and department capacity</p>
        </div>
      </div>

      <div className="analytics-grid">
        <article className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">Most represented skills</h3>
              <p className="panel-subtitle">Average proficiency and coverage among active employees</p>
            </div>
            <select
              className="select"
              id="overviewDepartment"
              aria-label="Filter skills by department"
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
            >
              <option value="">All departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
          <div className="chart" id="overviewSkills">
            {skills.length === 0 ? (
              <div className="empty">No skill records are available for this selection.</div>
            ) : (
              skills.map((skill, idx) => {
                const name = skill.skill_name || skill.skillName || "Unnamed skill";
                const avg = Math.max(0, Math.min(5, Number(skill.average_proficiency ?? skill.averageProficiency ?? 0)));
                const empCount = Number(skill.employee_count ?? skill.employeeCount ?? 0);
                const coverage = Math.round(Number(skill.coverage_percent ?? skill.coveragePercent ?? 0));
                return (
                  <div key={idx} className="chart-row">
                    <div className="chart-label-row">
                      <span className="chart-label">{name}</span>
                      <span className="chart-value">{avg.toFixed(1)} / 5</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${(avg / 5) * 100}%` }} />
                    </div>
                    <div className="chart-meta">
                      <span>{numberFormat.format(empCount)} employees</span>
                      <span>{coverage}% coverage</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="chart-meta" style={{ marginTop: "12px" }}>
            <span>Proficiency scale</span>
            <span>0–5</span>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">Department capacity</h3>
              <p className="panel-subtitle">Latest capacity snapshot by team</p>
            </div>
            <span className="panel-badge">CAPACITY</span>
          </div>
          <div className="chart" id="overviewCapacity">
            {capacity.length === 0 ? (
              <div className="empty">No department capacity data is available yet.</div>
            ) : (
              capacity.slice(0, 7).map((row, idx) => {
                const deptName = row.department_name || row.departmentName || "Department";
                const val = Number(row.avg_utilization_percent ?? row.utilizationPercent ?? 0);
                const headcount = Number(row.headcount || 0);
                return (
                  <div key={idx} className="chart-row">
                    <div className="chart-label-row">
                      <span className="chart-label">{deptName}</span>
                      <span className="chart-value">{val.toFixed(1)}%</span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill match"
                        style={{ width: `${Math.min(100, Math.max(2, (val / maxCapacity) * 100))}%` }}
                      />
                    </div>
                    <div className="chart-meta">
                      <span>Headcount {numberFormat.format(headcount)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </article>
      </div>

      <div className="grid-two" style={{ marginTop: "14px" }}>
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h3>Top opportunity matches</h3>
              <p>Highest saved scores across open roles</p>
            </div>
            <button
              className="btn btn-small"
              type="button"
              onClick={() => onNavigate("opportunities")}
            >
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
                    <th>Gaps</th>
                  </tr>
                </thead>
                <tbody id="overviewMatches">
                  {matches.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        No saved matches yet. Open an opportunity and run matching.
                      </td>
                    </tr>
                  ) : (
                    matches.slice(0, 5).map((m, idx) => (
                      <tr key={idx}>
                        <td>
                          <span className="cell-primary">{m.opportunity_title || m.opportunityTitle}</span>
                        </td>
                        <td>
                          <span className="cell-primary">{m.employee_name || m.employeeName}</span>
                          <span className="secondary">{m.department_name || m.departmentName}</span>
                        </td>
                        <td className="cell-primary">
                          {Math.round(Number(m.match_score ?? m.matchScore ?? 0))}%
                        </td>
                        <td>
                          {numberFormat.format(Number(m.gaps_count ?? m.gapsCount ?? 0))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">Quick actions</h3>
              <p className="panel-subtitle">Go directly to common workforce tasks</p>
            </div>
          </div>
          <div className="action-group">
            <button className="btn" type="button" onClick={() => onNavigate("people")}>
              Add or find a person
            </button>
            <button className="btn" type="button" onClick={() => onNavigate("skills")}>
              Review skill evidence
            </button>
            <button className="btn" type="button" onClick={() => onNavigate("learning")}>
              Manage assessments
            </button>
            <button className="btn" type="button" onClick={() => onNavigate("planning")}>
              Plan capacity
            </button>
          </div>
          <div className="notice" style={{ marginTop: "14px" }}>
            All live sections below use the existing authenticated REST APIs. Features that exist only as database tables are identified in Organization &amp; taxonomy.
          </div>
        </article>
      </div>
    </div>
  );
}
