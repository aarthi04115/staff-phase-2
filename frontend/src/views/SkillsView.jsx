import React, { useState, useEffect } from "react";
import { api, asList, formatDate } from "../services/api";
import { useToast } from "../context/ToastContext";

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
    <div style={{ paddingBottom: "40px" }}>
      {/* Header matching screenshot */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#111827", margin: "0 0 6px 0" }}>Skills &amp; reviews</h1>
          <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>
            See workforce capability, inspect employee evidence and process pending manager reviews.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <label style={{ fontSize: "13px", color: "#6b7280", fontWeight: "500" }}>Reviewer employee ID</label>
          <input
            type="number"
            min="1"
            value={reviewerId}
            onChange={(e) => setReviewerId(e.target.value)}
            style={{
              width: "60px",
              padding: "6px 8px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              textAlign: "center",
              fontSize: "14px",
              fontWeight: "600",
            }}
          />
        </div>
      </div>

      {/* Two Column Layout matching screenshot */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.25fr", gap: "24px", alignItems: "start" }}>
        
        {/* Left Column: Skill Coverage */}
        <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#111827", margin: "0 0 4px 0" }}>Skill coverage</h3>
              <p style={{ fontSize: "12px", color: "#9ca3af", margin: 0 }}>Most represented skills with average proficiency</p>
            </div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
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

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {summary.length === 0 ? (
              <div style={{ textAlign: "center", padding: "20px", color: "#9ca3af", fontSize: "13px" }}>
                No skill coverage records found.
              </div>
            ) : (
              summary.map((s, idx) => {
                const skillName = s.skill_name || s.skillName || s.name || "Skill";
                const count = s.employee_count ?? s.employeeCount ?? s.count ?? 0;
                const avg = s.average_proficiency ?? s.averageProficiency ?? 0;
                const coverage = s.coverage_percent ?? s.coveragePercent ?? Math.round((count / 5) * 100);
                const progressWidth = Math.min(100, (Number(avg) / 5) * 100);

                return (
                  <div key={idx} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "13px", fontWeight: "700", color: "#111827" }}>{skillName}</span>
                      <span style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>{Number(avg).toFixed(1)} / 5</span>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ height: "6px", background: "#f3f4f6", borderRadius: "999px", overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${progressWidth}%`,
                          background: "#6366f1",
                          borderRadius: "999px",
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", color: "#9ca3af" }}>
                      <span>{count} employees</span>
                      <span>{Math.round(coverage)}% coverage</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Pending Skill Reviews */}
        <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#111827", margin: "0 0 4px 0" }}>Pending skill reviews</h3>
              <p style={{ fontSize: "12px", color: "#9ca3af", margin: 0 }}>Validate or reject self-reported evidence</p>
            </div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: "700",
                background: "#f3f4f6",
                color: "#4b5563",
                padding: "3px 8px",
                borderRadius: "6px",
                letterSpacing: "0.5px",
              }}
            >
              {pending.length} PENDING
            </span>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <th style={{ padding: "8px 12px 10px 0", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>EMPLOYEE</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>SKILL</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>LEVEL</th>
                  <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>EVIDENCE</th>
                  <th style={{ padding: "8px 0 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px", textAlign: "right" }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {pending.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: "28px", color: "#9ca3af", fontSize: "13px" }}>
                      No pending skill submissions waiting for review.
                    </td>
                  </tr>
                ) : (
                  pending.map((p) => {
                    const empName = p.employeeName || `Employee #${p.employeeId}`;
                    const skillName = p.skillName || "Skill";
                    const category = p.categoryName || "Engineering";
                    const level = p.levelName || `Level ${p.scoreValue || 1}`;
                    const score = p.scoreValue || p.proficiencyLevel || 1;
                    const evidence = p.evidenceNote || "No evidence note";
                    const date = p.lastAssessedDate ? formatDate(p.lastAssessedDate) : "Recent";

                    return (
                      <tr key={p.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: "14px 12px 14px 0" }}>
                          <div style={{ fontWeight: "700", fontSize: "13px", color: "#111827" }}>{empName}</div>
                          <div style={{ fontSize: "11px", color: "#9ca3af" }}>Employee #{p.employeeId}</div>
                        </td>

                        <td style={{ padding: "14px 12px" }}>
                          <div style={{ fontWeight: "700", fontSize: "13px", color: "#111827" }}>{skillName}</div>
                          <div style={{ fontSize: "11px", color: "#9ca3af" }}>{category}</div>
                        </td>

                        <td style={{ padding: "14px 12px" }}>
                          <div style={{ fontWeight: "600", fontSize: "13px", color: "#374151" }}>{level}</div>
                          <div style={{ fontSize: "11px", color: "#9ca3af" }}>Level score {score}</div>
                        </td>

                        <td style={{ padding: "14px 12px", maxWidth: "160px" }}>
                          <div style={{ fontSize: "12px", color: "#4b5563", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {evidence}
                          </div>
                          <div style={{ fontSize: "11px", color: "#9ca3af" }}>Assessed {date}</div>
                        </td>

                        <td style={{ padding: "14px 0 14px 12px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: "6px" }}>
                            <button
                              type="button"
                              onClick={() => handleReviewSkill(p.id, "validate")}
                              style={{
                                padding: "4px 10px",
                                fontSize: "11px",
                                fontWeight: "600",
                                background: "#4f46e5",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                              }}
                            >
                              Validate
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReviewSkill(p.id, "reject")}
                              style={{
                                padding: "4px 10px",
                                fontSize: "11px",
                                fontWeight: "600",
                                background: "#ffffff",
                                color: "#ef4444",
                                border: "1px solid #fecaca",
                                borderRadius: "4px",
                                cursor: "pointer",
                              }}
                            >
                              Reject
                            </button>
                          </div>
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
  );
}
