import React, { useState, useEffect } from "react";
import { api, asList, formatDate } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function ProjectsView({ currentUser }) {
  const { showToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectMembers, setProjectMembers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [skills, setSkills] = useState([]);
  const [levels, setLevels] = useState([]);

  // Create/Edit Project Modal
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectForm, setProjectForm] = useState({
    name: "",
    status: "PLANNED",
    departmentId: "",
    startDate: "",
    endDate: "",
    description: "",
  });

  // Add Member Modal
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [memberForm, setMemberForm] = useState({
    employeeId: "",
    allocationPercent: 100,
    roleDescription: "",
    startDate: "",
    endDate: "",
  });

  // Add Project Skill Modal
  const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);
  const [skillForm, setSkillForm] = useState({
    skillId: "",
    requiredLevelId: "",
  });

  useEffect(() => {
    loadLookups();
    loadProjects();
  }, []);

  const loadLookups = async () => {
    try {
      const [deptRes, empRes, sRes, lRes] = await Promise.all([
        api("/api/departments"),
        api("/api/employees?page=0&size=100&sort=lastName,asc"),
        api("/api/skills"),
        api("/api/skill-levels"),
      ]);
      setDepartments(asList(deptRes));
      setEmployees(empRes?.content ? empRes.content : asList(empRes));
      setSkills(asList(sRes));
      setLevels(asList(lRes));
    } catch (err) {
      console.error(err);
    }
  };

  const loadProjects = async () => {
    try {
      const res = await api("/api/projects");
      const list = asList(res);
      setProjects(list);
      if (selectedProjectId && list.some((p) => String(p.id) === String(selectedProjectId))) {
        selectProject(selectedProjectId);
      } else if (list.length > 0) {
        selectProject(list[0].id);
      } else {
        setSelectedProjectId(null);
        setSelectedProject(null);
        setProjectMembers([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const selectProject = async (id) => {
    setSelectedProjectId(String(id));
    try {
      const [proj, members] = await Promise.all([
        api(`/api/projects/${id}`),
        api(`/api/projects/${id}/members`),
      ]);
      setSelectedProject(proj);
      setProjectMembers(asList(members));
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenProjectModal = (proj = null) => {
    setEditingProject(proj);
    if (proj) {
      setProjectForm({
        name: proj.name || "",
        status: proj.status || "PLANNED",
        departmentId: proj.departmentId ? String(proj.departmentId) : "",
        startDate: proj.startDate || "",
        endDate: proj.endDate || "",
        description: proj.description || "",
      });
    } else {
      setProjectForm({
        name: "",
        status: "PLANNED",
        departmentId: "",
        startDate: "",
        endDate: "",
        description: "",
      });
    }
    setIsProjectModalOpen(true);
  };

  const handleSaveProject = async () => {
    if (!projectForm.name.trim()) {
      showToast("Project name is required.", "error");
      return;
    }
    try {
      const payload = {
        name: projectForm.name.trim(),
        status: projectForm.status,
        departmentId: projectForm.departmentId ? Number(projectForm.departmentId) : null,
        startDate: projectForm.startDate || null,
        endDate: projectForm.endDate || null,
        description: projectForm.description.trim() || null,
        skills: editingProject?.skills?.map((s) => ({ skillId: s.skillId, requiredLevelId: s.requiredLevelId })) || [],
      };

      const url = editingProject ? `/api/projects/${editingProject.id}` : "/api/projects";
      const saved = await api(url, { method: editingProject ? "PUT" : "POST", body: payload });
      showToast(editingProject ? "Project updated." : "Project created.");
      setIsProjectModalOpen(false);
      setSelectedProjectId(String(saved.id));
      loadProjects();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm("Delete this project? Projects with dependent assignments may be protected.")) return;
    try {
      await api(`/api/projects/${id}`, { method: "DELETE" });
      showToast("Project deleted.");
      setSelectedProjectId(null);
      loadProjects();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenMemberModal = () => {
    setMemberForm({
      employeeId: "",
      allocationPercent: 100,
      roleDescription: "",
      startDate: "",
      endDate: "",
    });
    setIsMemberModalOpen(true);
  };

  const handleAddMember = async () => {
    if (!selectedProjectId || !memberForm.employeeId) return;
    try {
      await api(`/api/projects/${selectedProjectId}/members`, {
        method: "POST",
        body: {
          employeeId: Number(memberForm.employeeId),
          allocationPercent: Number(memberForm.allocationPercent || 100),
          roleDescription: memberForm.roleDescription.trim() || null,
          startDate: memberForm.startDate || null,
          endDate: memberForm.endDate || null,
        },
      });
      showToast("Project member assigned.");
      setIsMemberModalOpen(false);
      selectProject(selectedProjectId);
      loadProjects();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm("Remove this person from the project?")) return;
    try {
      await api(`/api/projects/members/${memberId}`, { method: "DELETE" });
      showToast("Project member removed.");
      if (selectedProjectId) selectProject(selectedProjectId);
      loadProjects();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenSkillModal = () => {
    setSkillForm({ skillId: "", requiredLevelId: "" });
    setIsSkillModalOpen(true);
  };

  const handleAddProjectSkill = async () => {
    if (!selectedProjectId || !skillForm.skillId || !skillForm.requiredLevelId) return;
    try {
      await api(`/api/projects/${selectedProjectId}/skills`, {
        method: "POST",
        body: {
          skillId: Number(skillForm.skillId),
          requiredLevelId: Number(skillForm.requiredLevelId),
        },
      });
      showToast("Required skill added to project.");
      setIsSkillModalOpen(false);
      selectProject(selectedProjectId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleRemoveProjectSkill = async (skillLinkId) => {
    if (!window.confirm("Remove this required skill from the project?")) return;
    try {
      await api(`/api/projects/skills/${skillLinkId}`, { method: "DELETE" });
      showToast("Project skill removed.");
      if (selectedProjectId) selectProject(selectedProjectId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const numberFormat = new Intl.NumberFormat();

  return (
    <div className="page-view" id="view-projects">
      <div className="view-heading">
        <div>
          <h1>Projects &amp; teams</h1>
          <p>Maintain delivery projects, map required capabilities and assign people with dated allocation percentages.</p>
        </div>
        <div className="heading-actions">
          <button className="btn btn-primary" type="button" onClick={() => handleOpenProjectModal()}>
            ＋ Create project
          </button>
        </div>
      </div>

      <div className="grid-two projects-layout">
        {/* Project portfolio */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Project portfolio</h2>
              <p>Active and planned delivery work</p>
            </div>
            <span className="panel-badge" id="projectCount">
              {numberFormat.format(projects.length)} PROJECTS
            </span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table project-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Department</th>
                    <th>Dates</th>
                    <th>Team</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="projectRows">
                  {projects.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="6">
                        No projects have been created yet.
                      </td>
                    </tr>
                  ) : (
                    projects.map((item) => {
                      const isSelected = String(item.id) === String(selectedProjectId);
                      return (
                        <tr key={item.id} data-selected={isSelected}>
                          <td>
                            <span className="cell-primary">{item.name}</span>
                            <span className="secondary">{item.description || "No description"}</span>
                          </td>
                          <td>{item.departmentName || "—"}</td>
                          <td>
                            <span className="cell-primary">{formatDate(item.startDate)}</span>
                            <span className="secondary">
                              {item.endDate ? `Through ${formatDate(item.endDate)}` : "No end date"}
                            </span>
                          </td>
                          <td>{numberFormat.format(Number(item.memberCount || 0))}</td>
                          <td>
                            <span className={`status-pill status-${String(item.status || "planned").toLowerCase()}`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="table-actions">
                            <button
                              className="btn btn-small btn-primary"
                              type="button"
                              onClick={() => selectProject(item.id)}
                            >
                              Open
                            </button>
                            <button
                              className="btn btn-small"
                              type="button"
                              onClick={() => handleOpenProjectModal(item)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-small btn-danger"
                              type="button"
                              onClick={() => handleDeleteProject(item.id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        {/* Project details card */}
        <article className="data-card" id="projectDetailCard">
          <div className="data-card-head">
            <div>
              <h2 id="projectDetailTitle">{selectedProject ? selectedProject.name : "Project details"}</h2>
              <p id="projectDetailHint">
                {selectedProject
                  ? [selectedProject.departmentName, selectedProject.status].filter(Boolean).join(" · ")
                  : "Select a project to manage its skills and team."}
              </p>
            </div>
            <button
              className="btn btn-small"
              id="addProjectMember"
              type="button"
              disabled={!selectedProjectId}
              onClick={handleOpenMemberModal}
            >
              ＋ Add member
            </button>
          </div>
          <div className="data-card-body" id="projectDetailBody">
            {!selectedProject ? (
              <div className="empty-state">Select a project to view its requirements and assignments.</div>
            ) : (
              <div>
                {selectedProject.description && (
                  <p className="secondary" style={{ marginBottom: "14px" }}>
                    {selectedProject.description}
                  </p>
                )}

                {/* Required Skills Section */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <h3 style={{ fontSize: "13px", fontWeight: 700, margin: 0 }}>Required capabilities</h3>
                  <button className="btn btn-small" type="button" onClick={handleOpenSkillModal}>
                    ＋ Skill
                  </button>
                </div>
                <div className="tag-list" style={{ marginBottom: "18px" }}>
                  {!selectedProject.skills || selectedProject.skills.length === 0 ? (
                    <span className="muted" style={{ fontSize: "11px" }}>No capability requirements defined yet.</span>
                  ) : (
                    selectedProject.skills.map((s) => (
                      <span key={s.id || s.skillId} className="tag tag-blue" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        {s.skillName} · {s.requiredLevelName || `L${s.requiredLevel || 1}`}
                        <span
                          style={{ cursor: "pointer", fontWeight: 700 }}
                          onClick={() => handleRemoveProjectSkill(s.id)}
                        >
                          ✕
                        </span>
                      </span>
                    ))
                  )}
                </div>

                {/* Team Members Section */}
                <h3 style={{ fontSize: "13px", fontWeight: 700, margin: "0 0 8px" }}>Project team</h3>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Role</th>
                        <th>Allocation</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projectMembers.length === 0 ? (
                        <tr>
                          <td className="empty-cell" colSpan="4">
                            No team members assigned to this project yet.
                          </td>
                        </tr>
                      ) : (
                        projectMembers.map((m) => (
                          <tr key={m.id}>
                            <td>
                              <span className="cell-primary">{m.employeeName}</span>
                              <span className="secondary">{m.departmentName || "—"}</span>
                            </td>
                            <td>{m.roleDescription || "Contributor"}</td>
                            <td>{m.allocationPercent != null ? `${m.allocationPercent}%` : "—"}</td>
                            <td className="table-actions">
                              <button
                                className="btn btn-small btn-danger"
                                type="button"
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
            )}
          </div>
        </article>
      </div>

      {/* Create / Edit Project Modal */}
      <Modal
        isOpen={isProjectModalOpen}
        title={editingProject ? "Edit project" : "Create project"}
        subtitle="Maintain the project record. Skills and team members can be managed from its details panel."
        onClose={() => setIsProjectModalOpen(false)}
        onSubmit={handleSaveProject}
        submitLabel={editingProject ? "Save changes" : "Create project"}
      >
        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Project name *</label>
            <input
              className="form-input"
              required
              maxLength={200}
              value={projectForm.name}
              onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={projectForm.status}
              onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}
            >
              <option value="PLANNED">PLANNED</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={projectForm.departmentId}
              onChange={(e) => setProjectForm({ ...projectForm, departmentId: e.target.value })}
            >
              <option value="">No department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Start date</label>
            <input
              className="form-input"
              type="date"
              value={projectForm.startDate}
              onChange={(e) => setProjectForm({ ...projectForm, startDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">End date</label>
            <input
              className="form-input"
              type="date"
              value={projectForm.endDate}
              onChange={(e) => setProjectForm({ ...projectForm, endDate: e.target.value })}
            />
          </div>
          <div className="form-field" style={{ gridColumn: "1 / -1" }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows="3"
              maxLength={2000}
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
            />
          </div>
        </div>
      </Modal>

      {/* Add Project Member Modal */}
      <Modal
        isOpen={isMemberModalOpen}
        title="Assign project member"
        subtitle="Add a person to the project with an allocation and date range."
        onClose={() => setIsMemberModalOpen(false)}
        onSubmit={handleAddMember}
        submitLabel="Assign to project"
      >
        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Employee *</label>
            <select
              className="form-select"
              required
              value={memberForm.employeeId}
              onChange={(e) => setMemberForm({ ...memberForm, employeeId: e.target.value })}
            >
              <option value="">Select an employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} · #{emp.id}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Allocation (%) *</label>
            <input
              className="form-input"
              type="number"
              min="0"
              max="100"
              step="0.01"
              required
              value={memberForm.allocationPercent}
              onChange={(e) => setMemberForm({ ...memberForm, allocationPercent: e.target.value })}
            />
          </div>
          <div className="form-field" style={{ gridColumn: "1 / -1" }}>
            <label className="form-label">Project role</label>
            <input
              className="form-input"
              maxLength={500}
              placeholder="e.g. Senior Backend Contributor"
              value={memberForm.roleDescription}
              onChange={(e) => setMemberForm({ ...memberForm, roleDescription: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Start date</label>
            <input
              className="form-input"
              type="date"
              value={memberForm.startDate}
              onChange={(e) => setMemberForm({ ...memberForm, startDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">End date</label>
            <input
              className="form-input"
              type="date"
              value={memberForm.endDate}
              onChange={(e) => setMemberForm({ ...memberForm, endDate: e.target.value })}
            />
          </div>
        </div>
      </Modal>

      {/* Add Project Skill Modal */}
      <Modal
        isOpen={isSkillModalOpen}
        title="Add project skill"
        subtitle="Define a capability and minimum proficiency for this project."
        onClose={() => setIsSkillModalOpen(false)}
        onSubmit={handleAddProjectSkill}
        submitLabel="Add skill"
      >
        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Skill *</label>
            <select
              className="form-select"
              required
              value={skillForm.skillId}
              onChange={(e) => setSkillForm({ ...skillForm, skillId: e.target.value })}
            >
              <option value="">Select skill</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Required level *</label>
            <select
              className="form-select"
              required
              value={skillForm.requiredLevelId}
              onChange={(e) => setSkillForm({ ...skillForm, requiredLevelId: e.target.value })}
            >
              <option value="">Select required level</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} (L{l.levelNumber})
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
