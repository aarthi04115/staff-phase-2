import React, { useState } from "react";
import { setApiCredentials, getApiCredentials } from "../services/api";

export default function TopNavigation({
  currentView,
  viewTitles,
  connectionStatus,
  lastUpdated,
  onRefresh,
  onPrimaryAction,
}) {
  const [downloading, setDownloading] = useState(false);
  const currentCreds = getApiCredentials() || "admin:admin";
  const currentRole = currentCreds.startsWith("employee:")
    ? "employee"
    : currentCreds.startsWith("manager:")
    ? "manager"
    : "admin";

  const handleRoleChange = (e) => {
    const role = e.target.value;
    if (role === "admin") setApiCredentials("admin", "admin");
    else if (role === "manager") setApiCredentials("manager", "manager");
    else if (role === "employee") setApiCredentials("employee", "employee");
    onRefresh();
  };

  const handleDownloadReport = async (e) => {
    e.preventDefault();
    if (downloading) return;
    setDownloading(true);

    try {
      const headers = { Accept: "application/pdf" };
      if (currentCreds) {
        headers["Authorization"] = `Basic ${btoa(currentCreds)}`;
      }

      const response = await fetch("/api/dashboard/report.pdf", {
        method: "GET",
        headers,
      });

      if (!response.ok) {
        throw new Error(`Failed to generate report (${response.status})`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `STAFF_Executive_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Could not download report: ${err.message}`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <header className="topbar">
      <div className="breadcrumb">
        STAFF / <strong>{viewTitles[currentView] || "Overview"}</strong>
      </div>

      <div className="top-actions">
        {/* Role Switcher for Live Demo */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px" }}>
          <label style={{ color: "#64748b", fontWeight: 500 }}>Active Role:</label>
          <select
            value={currentRole}
            onChange={handleRoleChange}
            style={{
              padding: "4px 8px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontWeight: 600,
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            <option value="admin">Admin (Full Access)</option>
            <option value="manager">Manager (Validate & Plan)</option>
            <option value="employee">Employee (Self-Service)</option>
          </select>
        </div>

        <div className="connection-status">
          <span className={`live-dot ${connectionStatus ? "" : "offline"}`} />
          <span>{connectionStatus ? lastUpdated || "Connected to STAFF" : "Connecting to STAFF…"}</span>
        </div>

        <button
          className="btn btn-small"
          type="button"
          onClick={handleDownloadReport}
          disabled={downloading}
          style={{ cursor: downloading ? "wait" : "pointer" }}
        >
          {downloading ? "Generating PDF…" : "Download report"}
        </button>

        <button className="btn btn-small" type="button" onClick={onRefresh}>
          ↻ Refresh
        </button>

        {currentView === "overview" && (
          <button className="btn btn-small btn-primary" type="button" onClick={onPrimaryAction}>
            ＋ Add employee
          </button>
        )}
      </div>
    </header>
  );
}
