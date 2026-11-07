import React, { useState, useEffect } from "react";
import { api, asList } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function InsightsView({ currentUser }) {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [skills, setSkills] = useState([]);

  // Matrix filters & data
  const [matrixDept, setMatrixDept] = useState("");
  const [matrixSkill, setMatrixSkill] = useState("");
  const [matrixStatus, setMatrixStatus] = useState("");
  const [matrixPage, setMatrixPage] = useState(0);
  const [matrixTotal, setMatrixTotal] = useState(0);
  const [matrixRows, setMatrixRows] = useState([]);
  const [matrixLoading, setMatrixLoading] = useState(false);

  // Gaps filters & data
  const [gapsDept, setGapsDept] = useState("");
  const [gapsPage, setGapsPage] = useState(0);
  const [gapsTotal, setGapsTotal] = useState(0);
  const [gapsRows, setGapsRows] = useState([]);
  const [gapsLoading, setGapsLoading] = useState(false);

  useEffect(() => {
    loadLookups();
    loadMatrix();
    loadGaps();
  }, []);

  const loadLookups = async () => {
    try {
      const [d, s] = await Promise.all([api("/api/departments"), api("/api/skills")]);
      setDepartments(asList(d));
      setSkills(asList(s));
    } catch (err) {
      console.error(err);
    }
  };

  const loadMatrix = async () => {
    setMatrixLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(matrixPage),
        size: "10",
      });
      if (matrixDept) params.set("departmentId", matrixDept);
      if (matrixSkill) params.set("skillId", matrixSkill);
      if (matrixStatus) params.set("status", matrixStatus);

      const res = await api(`/api/dashboard/skill-matrix?${params.toString()}`);
      if (res && res.content) {
        setMatrixRows(res.content);
        setMatrixTotal(res.totalElements || res.content.length);
      } else {
        setMatrixRows(asList(res));
        setMatrixTotal(asList(res).length);
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setMatrixLoading(false);
    }
  };

  const loadGaps = async () => {
    setGapsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(gapsPage),
        size: "10",
      });
      if (gapsDept) params.set("departmentId", gapsDept);

      const res = await api(`/api/dashboard/skill-gaps?${params.toString()}`);
      if (res && res.content) {
        setGapsRows(res.content);
        setGapsTotal(res.totalElements || res.content.length);
      } else {
        setGapsRows(asList(res));
        setGapsTotal(asList(res).length);
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setGapsLoading(false);
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <h2>Insights &amp; skill gaps</h2>
          <p>Explore employee skill evidence and compare proficiency with job-title requirements.</p>
        </div>
      </div>

      {/* Skill Matrix */}
      <div className="data-card">
        <div className="data-card-head">
          <div>
            <h2>Skill matrix</h2>
            <p>Verified and self-reported employee competencies</p>
          </div>
          <div className="toolbar-group">
            <select
              className="control-select"
              value={matrixDept}
              onChange={(e) => setMatrixDept(e.target.value)}
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              className="control-select"
              value={matrixSkill}
              onChange={(e) => setMatrixSkill(e.target.value)}
            >
              <option value="">All skills</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              className="control-select"
              value={matrixStatus}
              onChange={(e) => setMatrixStatus(e.target.value)}
            >
              <option value="">Any status</option>
              <option value="VALIDATED">VALIDATED</option>
              <option value="PENDING">PENDING</option>
              <option value="REJECTED">REJECTED</option>
            </select>
            <button className="btn btn-small btn-primary" onClick={loadMatrix}>
              Apply
            </button>
          </div>
        </div>

        <div className="data-card-body flush">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Category</th>
                  <th>Skill</th>
                  <th>Level</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {matrixLoading ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "24px" }}>
                      Loading skill matrix…
                    </td>
                  </tr>
                ) : matrixRows.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "24px" }}>
                      No skills match the specified criteria.
                    </td>
                  </tr>
                ) : (
                  matrixRows.map((r, idx) => {
                    const empName = r.employee_name || r.employeeName || `Employee #${r.employee_id || r.employeeId}`;
                    const deptName = r.department_name || r.departmentName || "—";
                    const catName = r.category_name || r.categoryName || "General";
                    const skillName = r.skill_name || r.skillName;
                    const levelName = r.proficiency_level || r.levelName || `Score ${r.proficiency_score ?? "—"}`;
                    const statusVal = r.validation_status || r.validationStatus || r.reviewStatus || r.status || "PENDING";
                    return (
                      <tr key={idx}>
                        <td><strong>{empName}</strong></td>
                        <td>{deptName}</td>
                        <td>{catName}</td>
                        <td>{skillName}</td>
                        <td>{levelName}</td>
                        <td>
                          <span className={`status-pill status-${statusVal.toLowerCase()}`}>
                            {statusVal}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <span>Showing {matrixRows.length} of {matrixTotal}</span>
            <div className="pager-actions">
              <button
                className="btn btn-small"
                disabled={matrixPage === 0}
                onClick={() => {
                  setMatrixPage((p) => p - 1);
                  loadMatrix();
                }}
              >
                Previous
              </button>
              <button
                className="btn btn-small"
                disabled={(matrixPage + 1) * 10 >= matrixTotal}
                onClick={() => {
                  setMatrixPage((p) => p + 1);
                  loadMatrix();
                }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Role Skill Gaps */}
      <div className="data-card" style={{ marginTop: "24px" }}>
        <div className="data-card-head">
          <div>
            <h2>Role skill gaps</h2>
            <p>Employees whose current proficiency is below role requirements</p>
          </div>
          <div className="toolbar-group">
            <select
              className="control-select"
              value={gapsDept}
              onChange={(e) => setGapsDept(e.target.value)}
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <button className="btn btn-small btn-primary" onClick={loadGaps}>
              Apply
            </button>
          </div>
        </div>

        <div className="data-card-body flush">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Target Role</th>
                  <th>Skill</th>
                  <th>Current</th>
                  <th>Required</th>
                </tr>
              </thead>
              <tbody>
                {gapsLoading ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "24px" }}>
                      Analyzing role gaps…
                    </td>
                  </tr>
                ) : gapsRows.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "24px" }}>
                      No role skill gaps detected in the filtered population.
                    </td>
                  </tr>
                ) : (
                  gapsRows.map((g, idx) => {
                    const empName = g.employee_name || g.employeeName || `Employee #${g.employee_id || g.employeeId}`;
                    const deptName = g.department_name || g.departmentName || "—";
                    const roleName = g.target_job_title || g.jobTitle || g.targetRole || "Assigned Role";
                    const skillName = g.skill_name || g.skillName;
                    const cur = g.current_score ?? g.currentLevel ?? 0;
                    const req = g.required_level || g.required_score || g.requiredLevel || 1;
                    return (
                      <tr key={idx}>
                        <td><strong>{empName}</strong></td>
                        <td>{deptName}</td>
                        <td>{roleName}</td>
                        <td>{skillName}</td>
                        <td>{cur}</td>
                        <td>
                          <strong style={{ color: "#c65858" }}>
                            {req}
                          </strong>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <span>Showing {gapsRows.length} of {gapsTotal}</span>
            <div className="pager-actions">
              <button
                className="btn btn-small"
                disabled={gapsPage === 0}
                onClick={() => {
                  setGapsPage((p) => p - 1);
                  loadGaps();
                }}
              >
                Previous
              </button>
              <button
                className="btn btn-small"
                disabled={(gapsPage + 1) * 10 >= gapsTotal}
                onClick={() => {
                  setGapsPage((p) => p + 1);
                  loadGaps();
                }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
