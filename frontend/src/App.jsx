import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import TopNavigation from "./components/TopNavigation";
import ChatWidget from "./components/ChatWidget";
import { ToastProvider, useToast } from "./context/ToastContext";
import { api, setApiCredentials } from "./services/api";

import OverviewView from "./views/OverviewView";
import PeopleView from "./views/PeopleView";
import SkillsView from "./views/SkillsView";
import LearningView from "./views/LearningView";
import OpportunitiesView from "./views/OpportunitiesView";
import ProjectsView from "./views/ProjectsView";
import PlanningView from "./views/PlanningView";
import OrganizationView from "./views/OrganizationView";
import InsightsView from "./views/InsightsView";
import EmployeeHomeView from "./views/EmployeeHomeView";

const VIEW_TITLES = {
  "employee-home": "My dashboard",
  overview: "Overview",
  people: "People",
  skills: "Skills & reviews",
  learning: "Learning",
  opportunities: "Opportunities",
  projects: "Projects",
  planning: "Planning & capacity",
  organization: "Organization & taxonomy",
  insights: "Insights & gaps",
};

function MainApp() {
  const { showToast } = useToast();
  const [currentView, setCurrentView] = useState("overview");
  const [currentUser, setCurrentUser] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    checkCurrentUser();
    // Check url hash if user navigated with hash
    const hash = window.location.hash.replace("#", "");
    if (hash && VIEW_TITLES[hash]) {
      setCurrentView(hash);
    }
  }, []);

  const checkCurrentUser = async () => {
    try {
      const user = await api("/api/me");
      setCurrentUser(user);
      setConnectionStatus(true);
      setLastUpdated(`Connected as ${user.username || "Staff User"}`);
    } catch (err) {
      setConnectionStatus(false);
      setLastUpdated("Offline / Connecting…");
    }
  };

  const handleViewChange = (view) => {
    setCurrentView(view);
    window.location.hash = view;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRefresh = () => {
    setRefreshKey((k) => k + 1);
    checkCurrentUser();
    showToast("Dashboard data refreshed.");
  };

  const handleSwitchUser = async (username) => {
    setApiCredentials(username, username);
    try {
      const user = await api("/api/me");
      setCurrentUser(user);
      setConnectionStatus(true);
      setLastUpdated(`Connected as ${user.username || username}`);
      const roles = Array.isArray(user.roles) ? user.roles : [];
      const employeeOnly = roles.includes("ROLE_EMPLOYEE") && !roles.includes("ROLE_ADMIN") && !roles.includes("ROLE_MANAGER");
      if (employeeOnly) {
        setCurrentView("employee-home");
        window.location.hash = "employee-home";
      }
      setRefreshKey((k) => k + 1);
      showToast(`Switched account to ${username}.`);
    } catch (err) {
      showToast(`Failed to switch user: ${err.message}`, "error");
    }
  };

  const handlePrimaryAction = () => {
    setCurrentView("people");
    window.location.hash = "people";
  };

  return (
    <div className="app-container">
      <Sidebar
        currentView={currentView}
        onViewChange={handleViewChange}
        currentUser={currentUser}
      />

      <div className="main-wrapper">
        <TopNavigation
          currentView={currentView}
          viewTitles={VIEW_TITLES}
          connectionStatus={connectionStatus}
          lastUpdated={lastUpdated}
          currentUser={currentUser}
          onSwitchUser={handleSwitchUser}
          onRefresh={handleRefresh}
          onPrimaryAction={handlePrimaryAction}
        />

        <main className="content-area" key={refreshKey}>
          {currentView === "overview" && (
            <OverviewView
              onNavigate={handleViewChange}
              onAddEmployee={handlePrimaryAction}
            />
          )}
          {currentView === "employee-home" && (
            <EmployeeHomeView currentUser={currentUser} />
          )}
          {currentView === "people" && <PeopleView currentUser={currentUser} />}
          {currentView === "skills" && <SkillsView currentUser={currentUser} />}
          {currentView === "learning" && <LearningView currentUser={currentUser} />}
          {currentView === "opportunities" && (
            <OpportunitiesView currentUser={currentUser} />
          )}
          {currentView === "projects" && <ProjectsView currentUser={currentUser} />}
          {currentView === "planning" && <PlanningView currentUser={currentUser} />}
          {currentView === "organization" && (
            <OrganizationView currentUser={currentUser} />
          )}
          {currentView === "insights" && <InsightsView currentUser={currentUser} />}

          <footer className="footer">
            <span className="footer-brand">STAFF · MARVELTECH</span>
            <span>
              Workforce management console · Migrated to React.js · Modern Dribbble Warm Ivory &amp; Purple Theme
            </span>
          </footer>
        </main>
      </div>

      <ChatWidget currentUser={currentUser} onNavigate={handleViewChange} />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <MainApp />
    </ToastProvider>
  );
}
