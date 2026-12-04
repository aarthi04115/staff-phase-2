import React, { useState, useEffect, useMemo } from "react";
import { api, asList } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function InsightsView({ currentUser }) {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [skills, setSkills] = useState([]);

  // Active sub-tab: 'heatmap' | 'matrix' | 'gaps'
  const [activeTab, setActiveTab] = useState("heatmap");

  // Matrix filters & data
  const [matrixDept, setMatrixDept] = useState("");
  const [matrixSkill, setMatrixSkill] = useState("");
  const [matrixStatus, setMatrixStatus] = useState("");
  const [matrixPage, setMatrixPage] = useState(0);
  const [matrixTotal, setMatrixTotal] = useState(0);
  const [matrixRows, setMatrixRows] = useState([]);
  const [matrixLoading, setMatrixLoading] = useState(false);

  // All matrix data for interactive heatmap
  const [allMatrixRows, setAllMatrixRows] = useState([]);

  // Gaps filters & data
  const [gapsDept, setGapsDept] = useState("");
  const [gapsPage, setGapsPage] = useState(0);
  const [gapsTotal, setGapsTotal] = useState(0);
  const [gapsRows, setGapsRows] = useState([]);
  const [gapsLoading, setGapsLoading] = useState(false);

  // Heatmap department filter
  const [heatmapDept, setHeatmapDept] = useState("");

  useEffect(() => {
    loadLookups();
    loadAllHeatmapData();
  }, []);

  useEffect(() => {
    loadMatrix();
  }, [matrixPage, matrixDept, matrixSkill, matrixStatus]);

  useEffect(() => {
    loadGaps();
  }, [gapsPage, gapsDept]);

  const loadLookups = async () => {
    try {
      const [d, s] = await Promise.all([api("/api/departments"), api("/api/skills")]);
      setDepartments(asList(d));
      setSkills(asList(s));
    } catch (err) {
      console.error(err);
    }
  };

  const loadAllHeatmapData = async () => {
    try {
      const res = await api("/api/dashboard/skill-matrix?page=0&size=100");
      if (res && res.content) {
        setAllMatrixRows(res.content);
      }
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

  // Build 2D Heatmap Grid from live data
  const heatmapData = useMemo(() => {
    const filteredRows = heatmapDept
      ? allMatrixRows.filter((r) => {
          const deptName = r.department_name || r.departmentName || "";
          const targetDept = departments.find((d) => String(d.id) === String(heatmapDept))?.name || "";
          return deptName.toLowerCase() === targetDept.toLowerCase();
        })
      : allMatrixRows;

    // Distinct employees
    const empMap = new Map();
    filteredRows.forEach((r) => {
      const id = r.employee_id || r.employeeId;
      const name = r.employee_name || r.employeeName || `Employee #${id}`;
      const dept = r.department_name || r.departmentName || "—";
      if (!empMap.has(id)) {
        empMap.set(id, { id, name, dept });
      }
    });

    // Top most represented skills in the matrix
    const skillCountMap = new Map();
    filteredRows.forEach((r) => {
      const s = r.skill_name || r.skillName;
      if (s) {
        skillCountMap.set(s, (skillCountMap.get(s) || 0) + 1);
      }
    });

    const topSkills = Array.from(skillCountMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map((entry) => entry[0]);

    // Cell lookups: empId + skillName -> score (1 to 5)
    const cellMap = new Map();
    filteredRows.forEach((r) => {
      const empId = r.employee_id || r.employeeId;
      const s = r.skill_name || r.skillName;
      const score = Number(r.proficiency_score || 0);
      const status = (r.validation_status || r.status || "PENDING").toUpperCase();
      cellMap.set(`${empId}_${s}`, { score, status });
    });

    return {
      employees: Array.from(empMap.values()),
      skills: topSkills,
      cellMap,
    };
  }, [allMatrixRows, heatmapDept, departments]);

  // Color mapper for skill gap heatmap cells
  const getCellColor = (score) => {
    if (!score || score === 0) return { bg: "#f3f4f6", text: "#9ca3af", label: "0 Gap (None)" };
    if (score === 1) return { bg: "#fed7aa", text: "#9a3412", label: "L1 (Novice)" };
    if (score === 2) return { bg: "#fef08a", text: "#854d0e", label: "L2 (Basic)" };
    if (score === 3) return { bg: "#bbf7d0", text: "#166534", label: "L3 (Competent)" };
    if (score === 4) return { bg: "#86efac", text: "#14532d", label: "L4 (Proficient)" };
    return { bg: "#4ade80", text: "#052e16", label: "L5 (Expert)" };
  };

  return (
    <div style={{ paddingBottom: "40px" }}>
      {/* Header */}
      <div style={{ marginBottom: "20px" }}>
        <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#111827", margin: "0 0 6px 0" }}>
          Insights &amp; skill gaps
        </h1>
        <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>
          Explore employee skill evidence, compare proficiency with job-title requirements, and visualize skill gap heatmaps.
        </p>
      </div>

      {/* View Switcher Tabs - Emojis removed */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setActiveTab("heatmap")}
          style={{
            padding: "8px 16px",
            borderRadius: "6px",
            fontSize: "13px",
            fontWeight: "700",
            cursor: "pointer",
            border: activeTab === "heatmap" ? "none" : "1px solid #d1d5db",
            background: activeTab === "heatmap" ? "#4f46e5" : "#ffffff",
            color: activeTab === "heatmap" ? "#ffffff" : "#4b5563",
            boxShadow: activeTab === "heatmap" ? "0 2px 4px rgba(79, 70, 229, 0.2)" : "none",
          }}
        >
          Skill Gap Heatmap
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("matrix")}
          style={{
            padding: "8px 16px",
            borderRadius: "6px",
            fontSize: "13px",
            fontWeight: "700",
            cursor: "pointer",
            border: activeTab === "matrix" ? "none" : "1px solid #d1d5db",
            background: activeTab === "matrix" ? "#4f46e5" : "#ffffff",
            color: activeTab === "matrix" ? "#ffffff" : "#4b5563",
            boxShadow: activeTab === "matrix" ? "0 2px 4px rgba(79, 70, 229, 0.2)" : "none",
          }}
        >
          Skill Matrix Table
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("gaps")}
          style={{
            padding: "8px 16px",
            borderRadius: "6px",
            fontSize: "13px",
            fontWeight: "700",
            cursor: "pointer",
            border: activeTab === "gaps" ? "none" : "1px solid #d1d5db",
            background: activeTab === "gaps" ? "#4f46e5" : "#ffffff",
            color: activeTab === "gaps" ? "#ffffff" : "#4b5563",
            boxShadow: activeTab === "gaps" ? "0 2px 4px rgba(79, 70, 229, 0.2)" : "none",
          }}
        >
          Role Skill Gaps
        </button>
      </div>

      {/* TAB 1: INTERACTIVE SKILL GAP HEATMAP */}
      {activeTab === "heatmap" && (
        <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#111827", margin: "0 0 4px 0" }}>
                Workforce Skill Proficiency &amp; Gap Heatmap
              </h3>
              <p style={{ fontSize: "12px", color: "#9ca3af", margin: 0 }}>
                Visual 2D matrix mapping employees across key organizational competencies. Darker green indicates expert mastery; lighter/gray indicates skill gaps.
              </p>
            </div>
            
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <label style={{ fontSize: "12px", color: "#6b7280", fontWeight: "600" }}>Filter Department:</label>
              <select
                value={heatmapDept}
                onChange={(e) => setHeatmapDept(e.target.value)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  fontSize: "13px",
                  color: "#374151",
                  background: "#ffffff",
                  cursor: "pointer",
                }}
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

          {/* Heatmap Legend */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "20px", padding: "10px 14px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #f1f5f9", flexWrap: "wrap" }}>
            <span style={{ fontSize: "12px", fontWeight: "700", color: "#475569" }}>Proficiency Scale:</span>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <span style={{ width: "14px", height: "14px", borderRadius: "3px", background: "#f3f4f6", border: "1px solid #e5e7eb" }} />
              <span style={{ color: "#64748b" }}>0 (Gap / Unassigned)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <span style={{ width: "14px", height: "14px", borderRadius: "3px", background: "#fed7aa" }} />
              <span style={{ color: "#9a3412" }}>Level 1 (Novice)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <span style={{ width: "14px", height: "14px", borderRadius: "3px", background: "#fef08a" }} />
              <span style={{ color: "#854d0e" }}>Level 2 (Intermediate)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <span style={{ width: "14px", height: "14px", borderRadius: "3px", background: "#bbf7d0" }} />
              <span style={{ color: "#166534" }}>Level 3 (Advanced)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
              <span style={{ width: "14px", height: "14px", borderRadius: "3px", background: "#4ade80" }} />
              <span style={{ color: "#052e16" }}>Level 4-5 (Expert)</span>
            </div>
          </div>

          {/* 2D Heatmap Grid */}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "4px", textAlign: "center" }}>
              <thead>
                <tr>
                  <th style={{ padding: "8px 12px", textAlign: "left", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>
                    EMPLOYEE / DEPT
                  </th>
                  {heatmapData.skills.map((skillName, idx) => (
                    <th
                      key={idx}
                      style={{
                        padding: "8px 6px",
                        fontSize: "11px",
                        fontWeight: "700",
                        color: "#4b5563",
                        background: "#f8fafc",
                        borderRadius: "6px",
                        minWidth: "75px",
                        letterSpacing: "0.3px",
                      }}
                    >
                      {skillName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {heatmapData.employees.map((emp) => (
                  <tr key={emp.id}>
                    {/* Employee Row Header */}
                    <td style={{ padding: "8px 12px", textAlign: "left", background: "#ffffff", borderBottom: "1px solid #f1f5f9" }}>
                      <div style={{ fontSize: "13px", fontWeight: "700", color: "#111827" }}>{emp.name}</div>
                      <div style={{ fontSize: "11px", color: "#9ca3af" }}>{emp.dept}</div>
                    </td>

                    {/* Skill Heatmap Cells */}
                    {heatmapData.skills.map((skillName, sIdx) => {
                      const cellInfo = heatmapData.cellMap.get(`${emp.id}_${skillName}`);
                      const score = cellInfo?.score || 0;
                      const styleInfo = getCellColor(score);

                      return (
                        <td
                          key={sIdx}
                          title={`${emp.name} - ${skillName}: ${score > 0 ? `Level ${score} (${cellInfo?.status})` : "Skill Gap (Level 0)"}`}
                          style={{
                            background: styleInfo.bg,
                            color: styleInfo.text,
                            fontWeight: "700",
                            fontSize: "12px",
                            padding: "12px 6px",
                            borderRadius: "6px",
                            transition: "transform 0.15s ease, box-shadow 0.15s ease",
                            cursor: "pointer",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "scale(1.08)";
                            e.currentTarget.style.boxShadow = "0 4px 6px rgba(0,0,0,0.1)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "scale(1)";
                            e.currentTarget.style.boxShadow = "none";
                          }}
                        >
                          {score > 0 ? `L${score}` : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SKILL MATRIX TABLE */}
      {activeTab === "matrix" && (
        <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#111827", margin: "0 0 4px 0" }}>Skill matrix</h3>
              <p style={{ fontSize: "12px", color: "#9ca3af", margin: 0 }}>Verified and self-reported employee competencies</p>
            </div>
            
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <select
                value={matrixDept}
                onChange={(e) => {
                  setMatrixDept(e.target.value);
                  setMatrixPage(0);
                }}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  fontSize: "13px",
                  color: "#374151",
                  background: "#ffffff",
                  cursor: "pointer",
                }}
              >
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={matrixSkill}
                onChange={(e) => {
                  setMatrixSkill(e.target.value);
                  setMatrixPage(0);
                }}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  fontSize: "13px",
                  color: "#374151",
                  background: "#ffffff",
                  cursor: "pointer",
                }}
              >
                <option value="">All skills</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={matrixStatus}
                onChange={(e) => {
                  setMatrixStatus(e.target.value);
                  setMatrixPage(0);
                }}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  fontSize: "13px",
                  color: "#374151",
                  background: "#ffffff",
                  cursor: "pointer",
                }}
              >
                <option value="">Any status</option>
                <option value="VALIDATED">VALIDATED</option>
                <option value="PENDING">PENDING</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <th style={{ padding: "8px 12px 10px 0", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>EMPLOYEE</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>DEPARTMENT</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>CATEGORY</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>SKILL</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>LEVEL</th>
                  <th style={{ padding: "8px 0 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px", textAlign: "right" }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {matrixLoading ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "28px", color: "#9ca3af", fontSize: "13px" }}>
                      Loading skill matrix…
                    </td>
                  </tr>
                ) : matrixRows.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "28px", color: "#9ca3af", fontSize: "13px" }}>
                      No matrix rows found.
                    </td>
                  </tr>
                ) : (
                  matrixRows.map((r, idx) => {
                    const empName = r.employee_name || r.employeeName || (r.employee_id || r.employeeId ? `Employee #${r.employee_id || r.employeeId}` : "Unnamed");
                    const dept = r.department_name || r.departmentName || "—";
                    const cat = r.category_name || r.categoryName || "General";
                    const skill = r.skill_name || r.skillName || "—";
                    const level = r.proficiency_level || r.levelName || (r.proficiency_score ? `L${r.proficiency_score}` : "L1");
                    const status = (r.validation_status || r.status || "PENDING").toUpperCase();
                    const isValidated = status === "VALIDATED";

                    return (
                      <tr key={idx} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: "14px 12px 14px 0", fontSize: "13px", fontWeight: "700", color: "#111827" }}>
                          {empName}
                        </td>
                        <td style={{ padding: "14px 12px", fontSize: "13px", color: "#4b5563" }}>
                          {dept}
                        </td>
                        <td style={{ padding: "14px 12px", fontSize: "13px", color: "#4b5563" }}>
                          {cat}
                        </td>
                        <td style={{ padding: "14px 12px", fontSize: "13px", fontWeight: "600", color: "#111827" }}>
                          {skill}
                        </td>
                        <td style={{ padding: "14px 12px", fontSize: "13px", color: "#4b5563" }}>
                          {level}
                        </td>
                        <td style={{ padding: "14px 0 14px 12px", textAlign: "right" }}>
                          <span
                            style={{
                              display: "inline-block",
                              fontSize: "11px",
                              fontWeight: "700",
                              padding: "3px 8px",
                              borderRadius: "4px",
                              background: isValidated ? "#dcfce7" : "#fef3c7",
                              color: isValidated ? "#15803d" : "#b45309",
                              letterSpacing: "0.5px",
                            }}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", paddingTop: "14px", borderTop: "1px solid #f3f4f6" }}>
            <span style={{ fontSize: "12px", color: "#9ca3af" }}>
              Showing {matrixRows.length} of {matrixTotal}
            </span>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                disabled={matrixPage === 0}
                onClick={() => setMatrixPage((p) => Math.max(0, p - 1))}
                style={{
                  padding: "4px 10px",
                  fontSize: "11px",
                  fontWeight: "600",
                  background: "#ffffff",
                  color: matrixPage === 0 ? "#9ca3af" : "#374151",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  cursor: matrixPage === 0 ? "not-allowed" : "pointer",
                }}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={(matrixPage + 1) * 10 >= matrixTotal}
                onClick={() => setMatrixPage((p) => p + 1)}
                style={{
                  padding: "4px 10px",
                  fontSize: "11px",
                  fontWeight: "600",
                  background: "#ffffff",
                  color: (matrixPage + 1) * 10 >= matrixTotal ? "#9ca3af" : "#374151",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  cursor: (matrixPage + 1) * 10 >= matrixTotal ? "not-allowed" : "pointer",
                }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ROLE SKILL GAPS */}
      {activeTab === "gaps" && (
        <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#111827", margin: "0 0 4px 0" }}>Role skill gaps</h3>
              <p style={{ fontSize: "12px", color: "#9ca3af", margin: 0 }}>Employees whose current proficiency is below role requirements</p>
            </div>
            <select
              value={gapsDept}
              onChange={(e) => {
                setGapsDept(e.target.value);
                setGapsPage(0);
              }}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #d1d5db",
                fontSize: "13px",
                color: "#374151",
                background: "#ffffff",
                cursor: "pointer",
              }}
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <th style={{ padding: "8px 12px 10px 0", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>EMPLOYEE</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>DEPARTMENT</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>TARGET ROLE</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>SKILL</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>CURRENT</th>
                  <th style={{ padding: "8px 0 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px", textAlign: "right" }}>REQUIRED</th>
                </tr>
              </thead>
              <tbody>
                {gapsLoading ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "28px", color: "#9ca3af", fontSize: "13px" }}>
                      Analyzing role gaps…
                    </td>
                  </tr>
                ) : gapsRows.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "28px", color: "#9ca3af", fontSize: "13px" }}>
                      No role skill gaps detected in the filtered population.
                    </td>
                  </tr>
                ) : (
                  gapsRows.map((g, idx) => {
                    const empName = g.employee_name || g.employeeName || (g.employee_id ? `Employee #${g.employee_id}` : "Unnamed");
                    const dept = g.department_name || g.departmentName || "—";
                    const role = g.target_job_title || g.jobTitle || g.targetRole || "Assigned Role";
                    const skill = g.skill_name || g.skillName || "—";
                    const current = g.current_score != null ? `Level score ${g.current_score}` : (g.currentLevelName || "None");
                    const required = g.required_level || g.requiredLevelName || `Level score ${g.required_score || 1}`;

                    return (
                      <tr key={idx} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: "14px 12px 14px 0", fontSize: "13px", fontWeight: "700", color: "#111827" }}>
                          {empName}
                        </td>
                        <td style={{ padding: "14px 12px", fontSize: "13px", color: "#4b5563" }}>
                          {dept}
                        </td>
                        <td style={{ padding: "14px 12px", fontSize: "13px", color: "#4b5563" }}>
                          {role}
                        </td>
                        <td style={{ padding: "14px 12px", fontSize: "13px", fontWeight: "600", color: "#111827" }}>
                          {skill}
                        </td>
                        <td style={{ padding: "14px 12px", fontSize: "13px", color: "#4b5563" }}>
                          {current}
                        </td>
                        <td style={{ padding: "14px 0 14px 12px", textAlign: "right" }}>
                          <span style={{ fontSize: "13px", fontWeight: "700", color: "#ef4444" }}>
                            {required}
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
      )}
    </div>
  );
}
