import React from "react";

export default function TopNavigation({
  currentView,
  viewTitles,
  connectionStatus,
  lastUpdated,
  onRefresh,
  onPrimaryAction,
}) {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        STAFF / <strong>{viewTitles[currentView] || "Overview"}</strong>
      </div>

      <div className="top-actions">
        <div className="connection-status">
          <span className={`live-dot ${connectionStatus ? "" : "offline"}`} />
          <span>{connectionStatus ? lastUpdated || "Connected to STAFF" : "Connecting to STAFF…"}</span>
        </div>

        <a className="btn btn-small" href="/api/dashboard/report.pdf" download>
          Download report
        </a>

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
