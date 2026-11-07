import React from "react";

export default function Sidebar({ currentView, onViewChange, currentUser }) {
  const roles = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const isManager = roles.includes("ROLE_ADMIN") || roles.includes("ROLE_MANAGER");

  const workspaceNav = [
    { id: "employee-home", label: "My dashboard", icon: "◉" },
    { id: "overview", label: "Overview", icon: "⌂" },
    { id: "people", label: "People", icon: "◎" },
    { id: "skills", label: "Skills & reviews", icon: "✳" },
    { id: "learning", label: "Learning", icon: "✓" },
    { id: "opportunities", label: "Opportunities", icon: "↗" },
    { id: "projects", label: "Projects", icon: "▦" },
    { id: "planning", label: "Planning & capacity", icon: "⌁" },
  ];

  const manageNav = [
    { id: "organization", label: "Organization & taxonomy", icon: "⊞" },
    { id: "insights", label: "Insights & gaps", icon: "▤" },
  ];

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <a className="brand" href="#overview" onClick={(e) => { e.preventDefault(); onViewChange("overview"); }}>
        <span className="brand-mark">S</span>
        <div className="brand-copy">
          <span className="brand-name">STAFF</span>
          <span className="brand-caption">MARVELTECH</span>
        </div>
      </a>

      <div className="nav-group">
        <div className="nav-label">Workspace</div>
        <div className="nav-list">
          {workspaceNav.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${currentView === item.id ? "active" : ""}`}
              onClick={() => onViewChange(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-text">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="nav-group">
        <div className="nav-label">Manage</div>
        <div className="nav-list">
          {manageNav.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${currentView === item.id ? "active" : ""}`}
              onClick={() => onViewChange(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-text">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="side-spacer" />

      <div className="workspace-card">
        <div className="workspace-label">CURRENT WORKSPACE</div>
        <div className="workspace-row">
          <span className="workspace-dot" />
          <span>MarvelTech workforce</span>
        </div>
      </div>

      <div className="sidebar-foot">
        Skills · Talent · Allocation · Forecasting
        <br />
        One workspace for implemented STAFF workflows
      </div>
    </aside>
  );
}
