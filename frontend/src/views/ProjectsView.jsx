import React, { useState, useEffect } from "react";
import { api, asList, formatDate } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function ProjectsView({ currentUser }) {
  const { showToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectMembers, setProjectMembers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Create Project Modal
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({
    name: "",
    code: "",
    departmentId: "",
    status: "ACTIVE",
    startDate: "",
    endDate: "",
  });

  // Add Member Modal
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [memberForm, setMemberForm] = useState({
    employeeId: "",
    roleDescription: "Core Contributor",
    allocationPercent: 50,
  });

  useEffect(() => {
    loadProjects();
    loadDepartments();
    loadEmployees();
  }, []);

  const loadProjects = async () => {
    try {
      const res = await api("/api/projects");
      setProjects(asList(res));
    } catch (err) {
      console.error(err);
    }
  };

  const loadDepartments = async () => {
    try {
      const res = await api("/api/departments");
      setDepartments(asList(res));
    } catch (err) {
      console.error(err);
    }
  };

  const loadEmployees = async () => {
    try {
      const res = await api("/api/employees?page=0&size=100&sort=lastName,asc");
      setEmployees(res?.content ? res.content : asList(res));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectProject = async (proj) => {
    setSelectedProject(proj);
    try {
      const res = await api(`/api/projects/${proj.id}/members`);
      setProjectMembers(asList(res));
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleSaveProject = async () => {
    try {
      await api("/api/projects", {
        method: "POST",
        body: {
          name: projectForm.name,
          code: projectForm.code || null,
          departmentId: projectForm.departmentId ? Number(projectForm.departmentId) : null,
          status: projectForm.status,
          startDate: projectForm.startDate || null,
          endDate: projectForm.endDate || null,
        },
      });
      showToast("Project created successfully.");
      setIsProjectModalOpen(false);
      loadProjects();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleAddMember = async () => {
    if (!selectedProject || !memberForm.employeeId) return;
    try {
      await api(`/api/projects/${selectedProject.id}/members`, {
        method: "POST",
        body: {
          employeeId: Number(memberForm.employeeId),
          roleDescription: memberForm.roleDescription,
          allocationPercent: Number(memberForm.allocationPercent),
        },
      });
      showToast("Member assigned to project.");
      setIsMemberModalOpen(false);
      handleSelectProject(selectedProject);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await api(`/api/projects/members/${memberId}`, { method: "DELETE" });
      showToast("Project member removed.");
      handleSelectProject(selectedProject);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <h2>Projects &amp; teams</h2>
          <p>Maintain delivery projects, map required capabilities and assign people with dated allocations.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsProjectModalOpen(true)}>
          ＋ Create project
        </button>
      </div>

      <div className="grid-two">
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Project portfolio</h2>
              <p>Active and planned delivery work</p>
            </div>
            <span className="panel-badge">{projects.length} PROJECTS</span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Department</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "24px" }}>
                        No projects created yet.
                      </td>
                    </tr>
                  ) : (
                    projects.map((p) => (
                      <tr
                        key={p.id}
                        style={{
                          background: selectedProject?.id === p.id ? "var(--purple-light)" : "transparent",
                          cursor: "pointer",
                        }}
                        onClick={() => handleSelectProject(p)}
                      >
                        <td>
                          <strong>{p.name}</strong>
                          <div className="secondary-text">{p.code || "No code"}</div>
                        </td>
                        <td>{p.departmentName || "—"}</td>
                        <td>
                          <span className={`status-pill status-${(p.status || "active").toLowerCase()}`}>
                            {p.status || "ACTIVE"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>{selectedProject ? selectedProject.name : "Project team"}</h2>
              <p>{selectedProject ? "Allocated staff & role descriptions" : "Select a project to manage staff"}</p>
            </div>
            <button
              className="btn btn-small btn-primary"
              disabled={!selectedProject}
              onClick={() => setIsMemberModalOpen(true)}
            >
              ＋ Add member
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Role</th>
                    <th>Allocation</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {!selectedProject ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px" }}>
                        Select a project from the left to view assigned team members.
                      </td>
                    </tr>
                  ) : projectMembers.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px" }}>
                        No members assigned to this project yet.
                      </td>
                    </tr>
                  ) : (
                    projectMembers.map((m) => (
                      <tr key={m.id}>
                        <td>{m.employeeName || `Employee #${m.employeeId}`}</td>
                        <td>{m.roleDescription || "Contributor"}</td>
                        <td>{m.allocationPercent}%</td>
                        <td>
                          <button
                            className="btn btn-small"
                            style={{ color: "#c65858", borderColor: "#f2c8c8" }}
                            onClick={() => handleRemoveMember(m.id)}
                          >
                            Remove
                          </button>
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

      {/* Create Project Modal */}
      <Modal
        isOpen={isProjectModalOpen}
        title="Create New Project"
        subtitle="Set up project details and delivery timeline"
        onClose={() => setIsProjectModalOpen(false)}
        onSubmit={handleSaveProject}
        submitLabel="Create project"
      >
        <div className="form-field">
          <label className="form-label">Project Name *</label>
          <input
            className="form-input"
            required
            value={projectForm.name}
            onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Project Code</label>
            <input
              className="form-input"
              value={projectForm.code}
              onChange={(e) => setProjectForm({ ...projectForm, code: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={projectForm.departmentId}
              onChange={(e) => setProjectForm({ ...projectForm, departmentId: e.target.value })}
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Start Date</label>
            <input
              className="form-input"
              type="date"
              value={projectForm.startDate}
              onChange={(e) => setProjectForm({ ...projectForm, startDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">End Date</label>
            <input
              className="form-input"
              type="date"
              value={projectForm.endDate}
              onChange={(e) => setProjectForm({ ...projectForm, endDate: e.target.value })}
            />
          </div>
        </div>
      </Modal>

      {/* Add Member Modal */}
      <Modal
        isOpen={isMemberModalOpen}
        title={`Add Team Member to ${selectedProject?.name}`}
        subtitle="Select employee and set their commitment percentage"
        onClose={() => setIsMemberModalOpen(false)}
        onSubmit={handleAddMember}
        submitLabel="Add member"
      >
        <div className="form-field">
          <label className="form-label">Employee *</label>
          <select
            className="form-select"
            required
            value={memberForm.employeeId}
            onChange={(e) => setMemberForm({ ...memberForm, employeeId: e.target.value })}
          >
            <option value="">Select an employee…</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.firstName} {e.lastName} ({e.email})
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Project Role</label>
            <input
              className="form-input"
              value={memberForm.roleDescription}
              onChange={(e) => setMemberForm({ ...memberForm, roleDescription: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Allocation (%)</label>
            <input
              className="form-input"
              type="number"
              min="1"
              max="100"
              value={memberForm.allocationPercent}
              onChange={(e) => setMemberForm({ ...memberForm, allocationPercent: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
