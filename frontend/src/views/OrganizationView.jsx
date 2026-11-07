import React, { useState, useEffect } from "react";
import { api, asList } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function OrganizationView({ currentUser }) {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [jobTitles, setJobTitles] = useState([]);
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [levels, setLevels] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [selectedJobTitleId, setSelectedJobTitleId] = useState("");

  // Modals
  const [modalType, setModalType] = useState(null); // 'department', 'job-title', 'category', 'level', 'skill', 'requirement'
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    loadAllTaxonomy();
  }, []);

  useEffect(() => {
    loadRequirements();
  }, [selectedJobTitleId]);

  const loadAllTaxonomy = async () => {
    try {
      const [d, jt, s, c, l] = await Promise.all([
        api("/api/departments"),
        api("/api/job-titles"),
        api("/api/skills"),
        api("/api/skill-categories"),
        api("/api/skill-levels"),
      ]);
      setDepartments(asList(d));
      setJobTitles(asList(jt));
      setSkills(asList(s));
      setCategories(asList(c));
      setLevels(asList(l));
    } catch (err) {
      console.error(err);
    }
  };

  const loadRequirements = async () => {
    try {
      const query = selectedJobTitleId ? `?jobTitleId=${encodeURIComponent(selectedJobTitleId)}` : "";
      const res = await api(`/api/job-requirements${query}`);
      setRequirements(asList(res));
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenModal = (type, item = null) => {
    setModalType(type);
    setEditingItem(item);
    if (type === "department") {
      setFormData({ name: item?.name || "", description: item?.description || "" });
    } else if (type === "job-title") {
      setFormData({ title: item?.title || "", description: item?.description || "" });
    } else if (type === "category") {
      setFormData({ name: item?.name || "", description: item?.description || "" });
    } else if (type === "level") {
      setFormData({
        name: item?.name || "",
        scoreValue: item?.scoreValue != null ? String(item.scoreValue) : "",
        description: item?.description || "",
      });
    } else if (type === "skill") {
      setFormData({
        name: item?.name || "",
        categoryId: item?.categoryId ? String(item.categoryId) : "",
        active: item?.active !== false ? "true" : "false",
        description: item?.description || "",
      });
    } else if (type === "requirement") {
      setFormData({
        jobTitleId: selectedJobTitleId || (jobTitles[0] ? String(jobTitles[0].id) : ""),
        skillId: skills[0] ? String(skills[0].id) : "",
        requiredLevelId: levels[0] ? String(levels[0].id) : "",
      });
    }
  };

  const handleSaveModal = async () => {
    try {
      if (modalType === "department") {
        if (!formData.name?.trim()) throw new Error("Department name is required.");
        const payload = { name: formData.name.trim(), description: formData.description?.trim() || null };
        const url = editingItem ? `/api/departments/${editingItem.id}` : "/api/departments";
        await api(url, { method: editingItem ? "PUT" : "POST", body: payload });
        showToast(`Department ${editingItem ? "updated" : "created"}.`);
      } else if (modalType === "job-title") {
        if (!formData.title?.trim()) throw new Error("Job title is required.");
        const payload = { title: formData.title.trim(), description: formData.description?.trim() || null };
        const url = editingItem ? `/api/job-titles/${editingItem.id}` : "/api/job-titles";
        await api(url, { method: editingItem ? "PUT" : "POST", body: payload });
        showToast(`Job title ${editingItem ? "updated" : "created"}.`);
      } else if (modalType === "category") {
        if (!formData.name?.trim()) throw new Error("Category name is required.");
        const payload = { name: formData.name.trim(), description: formData.description?.trim() || null };
        const url = editingItem ? `/api/skill-categories/${editingItem.id}` : "/api/skill-categories";
        await api(url, { method: editingItem ? "PUT" : "POST", body: payload });
        showToast(`Category ${editingItem ? "updated" : "created"}.`);
      } else if (modalType === "level") {
        if (!formData.name?.trim() || formData.scoreValue === "") throw new Error("Name and score value are required.");
        const payload = {
          name: formData.name.trim(),
          scoreValue: Number(formData.scoreValue),
          description: formData.description?.trim() || null,
        };
        const url = editingItem ? `/api/skill-levels/${editingItem.id}` : "/api/skill-levels";
        await api(url, { method: editingItem ? "PUT" : "POST", body: payload });
        showToast(`Proficiency level ${editingItem ? "updated" : "created"}.`);
      } else if (modalType === "skill") {
        if (!formData.name?.trim() || !formData.categoryId) throw new Error("Skill name and category are required.");
        const payload = {
          name: formData.name.trim(),
          categoryId: Number(formData.categoryId),
          active: formData.active !== "false",
          description: formData.description?.trim() || null,
        };
        const url = editingItem ? `/api/skills/${editingItem.id}` : "/api/skills";
        await api(url, { method: editingItem ? "PUT" : "POST", body: payload });
        showToast(`Skill ${editingItem ? "updated" : "created"}.`);
      } else if (modalType === "requirement") {
        if (!formData.jobTitleId || !formData.skillId || !formData.requiredLevelId) {
          throw new Error("Job title, skill, and required level are required.");
        }
        await api("/api/job-requirements", {
          method: "POST",
          body: {
            jobTitleId: Number(formData.jobTitleId),
            skillId: Number(formData.skillId),
            requiredLevelId: Number(formData.requiredLevelId),
          },
        });
        showToast("Job requirement added.");
      }

      setModalType(null);
      await loadAllTaxonomy();
      await loadRequirements();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDeleteItem = async (kind, id, label) => {
    if (!window.confirm(`Delete this ${label}? This action cannot be undone.`)) return;
    try {
      const paths = {
        department: "/api/departments",
        "job-title": "/api/job-titles",
        category: "/api/skill-categories",
        level: "/api/skill-levels",
        skill: "/api/skills",
        requirement: "/api/job-requirements",
      };
      await api(`${paths[kind]}/${id}`, { method: "DELETE" });
      showToast(`${label.charAt(0).toUpperCase() + label.slice(1)} deleted.`);
      await loadAllTaxonomy();
      await loadRequirements();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const numberFormat = new Intl.NumberFormat();

  return (
    <div className="page-view" id="view-organization">
      <div className="view-heading">
        <div>
          <h1>Organization &amp; taxonomy</h1>
          <p>Manage teams, job titles, capability categories, skills, proficiency levels and job skill requirements.</p>
        </div>
      </div>

      <div className="grid-two">
        {/* Departments */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Departments</h2>
              <p>Organization units and workforce counts</p>
            </div>
            <button
              className="btn btn-small btn-primary"
              type="button"
              onClick={() => handleOpenModal("department")}
            >
              ＋ Department
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>People</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="departmentRows">
                  {departments.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="3">
                        No departments found or this role cannot access organization records.
                      </td>
                    </tr>
                  ) : (
                    departments.map((dept) => (
                      <tr key={dept.id}>
                        <td>
                          <span className="cell-primary">{dept.name}</span>
                          <span className="secondary">{dept.description || "—"}</span>
                        </td>
                        <td>{numberFormat.format(Number(dept.employeeCount || 0))}</td>
                        <td className="table-actions">
                          <button
                            className="btn btn-small"
                            type="button"
                            onClick={() => handleOpenModal("department", dept)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-small btn-danger"
                            type="button"
                            onClick={() => handleDeleteItem("department", dept.id, "department")}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        {/* Job titles */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Job titles</h2>
              <p>Roles used across employee profiles and demand</p>
            </div>
            <button
              className="btn btn-small btn-primary"
              type="button"
              onClick={() => handleOpenModal("job-title")}
            >
              ＋ Job title
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="jobTitleRows">
                  {jobTitles.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="3">
                        No job titles found.
                      </td>
                    </tr>
                  ) : (
                    jobTitles.map((title) => (
                      <tr key={title.id}>
                        <td>
                          <span className="cell-primary">{title.title}</span>
                        </td>
                        <td>{title.description || "—"}</td>
                        <td className="table-actions">
                          <button
                            className="btn btn-small"
                            type="button"
                            onClick={() => handleOpenModal("job-title", title)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-small btn-danger"
                            type="button"
                            onClick={() => handleDeleteItem("job-title", title.id, "job title")}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>
      </div>

      {/* Skills Catalog & Taxonomy */}
      <div className="grid-two" style={{ marginTop: "14px" }}>
        {/* Skills catalog */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Skills catalog</h2>
              <p>Capability items with categories</p>
            </div>
            <button
              className="btn btn-small btn-primary"
              type="button"
              onClick={() => handleOpenModal("skill")}
            >
              ＋ Skill
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Skill</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="skillRows">
                  {skills.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        No skills found in the catalog.
                      </td>
                    </tr>
                  ) : (
                    skills.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <span className="cell-primary">{s.name}</span>
                          <span className="secondary">{s.description || "—"}</span>
                        </td>
                        <td>{s.categoryName || "Uncategorized"}</td>
                        <td>
                          <span className={`status-pill status-${s.active === false ? "inactive" : "active"}`}>
                            {s.active === false ? "INACTIVE" : "ACTIVE"}
                          </span>
                        </td>
                        <td className="table-actions">
                          <button
                            className="btn btn-small"
                            type="button"
                            onClick={() => handleOpenModal("skill", s)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-small btn-danger"
                            type="button"
                            onClick={() => handleDeleteItem("skill", s.id, "skill")}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        {/* Categories, Levels & Job Requirements */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Categories & Levels Card */}
          <article className="data-card">
            <div className="data-card-head">
              <div>
                <h2>Categories &amp; levels</h2>
                <p>Taxonomy grouping and standardized scales</p>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  className="btn btn-small"
                  type="button"
                  onClick={() => handleOpenModal("category")}
                >
                  ＋ Category
                </button>
                <button
                  className="btn btn-small"
                  type="button"
                  onClick={() => handleOpenModal("level")}
                >
                  ＋ Level
                </button>
              </div>
            </div>
            <div className="data-card-body">
              <div className="tag-list" id="categoryList">
                {categories.length === 0 ? (
                  <span className="muted">No categories</span>
                ) : (
                  categories.map((c) => (
                    <div key={c.id} className="tag" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <span>{c.name}</span>
                      <button
                        className="btn btn-small"
                        type="button"
                        style={{ padding: "1px 5px", minHeight: "20px", fontSize: "10px" }}
                        onClick={() => handleOpenModal("category", c)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-small btn-danger"
                        type="button"
                        style={{ padding: "1px 5px", minHeight: "20px", fontSize: "10px" }}
                        onClick={() => handleDeleteItem("category", c.id, "category")}
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div style={{ height: "12px" }} />
              <div className="tag-list" id="levelList">
                {levels.length === 0 ? (
                  <span className="muted">No proficiency levels</span>
                ) : (
                  levels.map((l) => (
                    <div key={l.id} className="tag tag-blue" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <span>{l.name} · {l.scoreValue}</span>
                      <button
                        className="btn btn-small"
                        type="button"
                        style={{ padding: "1px 5px", minHeight: "20px", fontSize: "10px" }}
                        onClick={() => handleOpenModal("level", l)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-small btn-danger"
                        type="button"
                        style={{ padding: "1px 5px", minHeight: "20px", fontSize: "10px" }}
                        onClick={() => handleDeleteItem("level", l.id, "level")}
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </article>

          {/* Job Requirements Card */}
          <article className="data-card">
            <div className="data-card-head">
              <div>
                <h2>Job requirements</h2>
                <p>Minimum skill levels attached to each job title</p>
              </div>
            </div>
            <div className="data-card-body">
              <div className="toolbar" style={{ margin: "0 0 10px", display: "flex", gap: "8px", alignItems: "center" }}>
                <select
                  className="control"
                  id="requirementJobTitle"
                  value={selectedJobTitleId}
                  onChange={(e) => setSelectedJobTitleId(e.target.value)}
                >
                  <option value="">All job titles</option>
                  {jobTitles.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                <button
                  className="btn btn-small btn-primary"
                  type="button"
                  onClick={() => handleOpenModal("requirement")}
                >
                  ＋ Requirement
                </button>
              </div>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Role</th>
                      <th>Skill</th>
                      <th>Required level</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody id="requirementRows">
                    {requirements.length === 0 ? (
                      <tr>
                        <td className="empty-cell" colSpan="4">
                          No job skill requirements configured for this selection.
                        </td>
                      </tr>
                    ) : (
                      requirements.map((r) => (
                        <tr key={r.id}>
                          <td>
                            <span className="cell-primary">{r.jobTitle}</span>
                          </td>
                          <td>{r.skillName}</td>
                          <td>
                            <span className="cell-primary">{r.requiredLevel}</span>
                            <span className="secondary">Score {r.scoreValue ?? "—"}</span>
                          </td>
                          <td className="table-actions">
                            <button
                              className="btn btn-small btn-danger"
                              type="button"
                              onClick={() => handleDeleteItem("requirement", r.id, "requirement")}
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
          </article>
        </div>
      </div>

      <div className="notice notice-warning" style={{ marginTop: "14px" }}>
        <strong>Not exposed by the current API:</strong> company settings, user and role administration, certifications, training courses, development plans, feedback sessions and peer reviews. The database contains some of these models, but there are no dedicated controller routes to support real UI workflows yet.
      </div>

      {/* Unified Resource Modal */}
      <Modal
        isOpen={Boolean(modalType)}
        title={`${editingItem ? "Edit" : "Add"} ${
          modalType === "department"
            ? "department"
            : modalType === "job-title"
            ? "job title"
            : modalType === "category"
            ? "skill category"
            : modalType === "level"
            ? "proficiency level"
            : modalType === "skill"
            ? "skill"
            : "job requirement"
        }`}
        subtitle="Maintain standardized enterprise taxonomy"
        onClose={() => setModalType(null)}
        onSubmit={handleSaveModal}
        submitLabel={editingItem ? "Save changes" : "Create item"}
      >
        {modalType === "department" && (
          <div className="form-grid">
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Department name *</label>
              <input
                className="form-input"
                required
                maxLength={100}
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                rows="3"
                maxLength={1000}
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
        )}

        {modalType === "job-title" && (
          <div className="form-grid">
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Job title *</label>
              <input
                className="form-input"
                required
                maxLength={100}
                value={formData.title || ""}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                rows="3"
                maxLength={1000}
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
        )}

        {modalType === "category" && (
          <div className="form-grid">
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Category name *</label>
              <input
                className="form-input"
                required
                maxLength={100}
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                rows="3"
                maxLength={1000}
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
        )}

        {modalType === "level" && (
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Level name *</label>
              <input
                className="form-input"
                required
                maxLength={50}
                placeholder="e.g. Advanced"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Score value (0–100) *</label>
              <input
                className="form-input"
                type="number"
                min="0"
                max="100"
                required
                placeholder="e.g. 3"
                value={formData.scoreValue || ""}
                onChange={(e) => setFormData({ ...formData, scoreValue: e.target.value })}
              />
            </div>
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                rows="3"
                maxLength={1000}
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
        )}

        {modalType === "skill" && (
          <div className="form-grid">
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Skill name *</label>
              <input
                className="form-input"
                required
                maxLength={150}
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Category *</label>
              <select
                className="form-select"
                required
                value={formData.categoryId || ""}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Active status</label>
              <select
                className="form-select"
                value={formData.active || "true"}
                onChange={(e) => setFormData({ ...formData, active: e.target.value })}
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                rows="3"
                maxLength={1000}
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
        )}

        {modalType === "requirement" && (
          <div className="form-grid">
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Job title *</label>
              <select
                className="form-select"
                required
                value={formData.jobTitleId || ""}
                onChange={(e) => setFormData({ ...formData, jobTitleId: e.target.value })}
              >
                <option value="">Select job title</option>
                {jobTitles.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Skill *</label>
              <select
                className="form-select"
                required
                value={formData.skillId || ""}
                onChange={(e) => setFormData({ ...formData, skillId: e.target.value })}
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
                value={formData.requiredLevelId || ""}
                onChange={(e) => setFormData({ ...formData, requiredLevelId: e.target.value })}
              >
                <option value="">Select level</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} (L{l.levelNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
