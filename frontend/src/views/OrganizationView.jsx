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
  const [reqJobTitleFilter, setReqJobTitleFilter] = useState("");

  // Modals
  const [modalType, setModalType] = useState(null); // 'dept', 'title', 'skill', 'category', 'level', 'req'
  const [formInput, setFormInput] = useState({});

  useEffect(() => {
    loadAllTaxonomy();
  }, []);

  useEffect(() => {
    loadRequirements();
  }, [reqJobTitleFilter]);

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
      const query = reqJobTitleFilter ? `?jobTitleId=${encodeURIComponent(reqJobTitleFilter)}` : "";
      const res = await api(`/api/job-requirements${query}`);
      setRequirements(asList(res));
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenModal = (type) => {
    setModalType(type);
    setFormInput({});
  };

  const handleSaveModal = async () => {
    try {
      if (modalType === "dept") {
        await api("/api/departments", { method: "POST", body: { name: formInput.name, description: formInput.description } });
        showToast("Department added.");
      } else if (modalType === "title") {
        await api("/api/job-titles", { method: "POST", body: { title: formInput.title, description: formInput.description } });
        showToast("Job title added.");
      } else if (modalType === "skill") {
        await api("/api/skills", {
          method: "POST",
          body: {
            name: formInput.name,
            categoryId: formInput.categoryId ? Number(formInput.categoryId) : null,
            description: formInput.description,
            active: true,
          },
        });
        showToast("Skill added.");
      } else if (modalType === "category") {
        await api("/api/skill-categories", { method: "POST", body: { name: formInput.name, description: formInput.description } });
        showToast("Category added.");
      } else if (modalType === "level") {
        await api("/api/skill-levels", {
          method: "POST",
          body: {
            levelNumber: Number(formInput.levelNumber),
            name: formInput.name,
            description: formInput.description,
          },
        });
        showToast("Level added.");
      } else if (modalType === "req") {
        await api("/api/job-requirements", {
          method: "POST",
          body: {
            jobTitleId: Number(formInput.jobTitleId),
            skillId: Number(formInput.skillId),
            requiredLevelId: Number(formInput.requiredLevelId),
          },
        });
        showToast("Job requirement added.");
      }

      setModalType(null);
      loadAllTaxonomy();
      loadRequirements();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDeleteItem = async (type, id) => {
    if (!window.confirm("Are you sure you want to delete this catalog record?")) return;
    try {
      const endpoints = {
        dept: `/api/departments/${id}`,
        title: `/api/job-titles/${id}`,
        skill: `/api/skills/${id}`,
        req: `/api/job-requirements/${id}`,
      };
      await api(endpoints[type], { method: "DELETE" });
      showToast("Item deleted.");
      loadAllTaxonomy();
      loadRequirements();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <h2>Organization &amp; taxonomy</h2>
          <p>Manage departments, job roles, skills catalog, proficiency levels and job requirements.</p>
        </div>
      </div>

      <div className="grid-two">
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Departments</h2>
              <p>Organizational units</p>
            </div>
            <button className="btn btn-small btn-primary" onClick={() => handleOpenModal("dept")}>
              ＋ Department
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.name}</strong></td>
                      <td>
                        <button
                          className="btn btn-small"
                          style={{ color: "#c65858", borderColor: "#f2c8c8" }}
                          onClick={() => handleDeleteItem("dept", d.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Job titles</h2>
              <p>Workforce roles</p>
            </div>
            <button className="btn btn-small btn-primary" onClick={() => handleOpenModal("title")}>
              ＋ Job title
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobTitles.map((t) => (
                    <tr key={t.id}>
                      <td><strong>{t.title}</strong></td>
                      <td>
                        <button
                          className="btn btn-small"
                          style={{ color: "#c65858", borderColor: "#f2c8c8" }}
                          onClick={() => handleDeleteItem("title", t.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-two" style={{ marginTop: "24px" }}>
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Skill catalog</h2>
              <p>Competency definitions</p>
            </div>
            <button className="btn btn-small btn-primary" onClick={() => handleOpenModal("skill")}>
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
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {skills.map((s) => (
                    <tr key={s.id}>
                      <td><strong>{s.name}</strong></td>
                      <td>{s.categoryName || "General"}</td>
                      <td>
                        <button
                          className="btn btn-small"
                          style={{ color: "#c65858", borderColor: "#f2c8c8" }}
                          onClick={() => handleDeleteItem("skill", s.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Role requirements</h2>
              <p>Target skill proficiencies for roles</p>
            </div>
            <button className="btn btn-small btn-primary" onClick={() => handleOpenModal("req")}>
              ＋ Requirement
            </button>
          </div>
          <div className="data-card-body flush">
            <div className="toolbar" style={{ border: "none" }}>
              <select
                className="control-select"
                value={reqJobTitleFilter}
                onChange={(e) => setReqJobTitleFilter(e.target.value)}
              >
                <option value="">All job titles</option>
                {jobTitles.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Skill</th>
                    <th>Level</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requirements.map((r) => (
                    <tr key={r.id}>
                      <td>{r.jobTitleName}</td>
                      <td><strong>{r.skillName}</strong></td>
                      <td>{r.requiredLevelName || `L${r.requiredLevelId}`}</td>
                      <td>
                        <button
                          className="btn btn-small"
                          style={{ color: "#c65858", borderColor: "#f2c8c8" }}
                          onClick={() => handleDeleteItem("req", r.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Catalog Create Modal */}
      <Modal
        isOpen={Boolean(modalType)}
        title={`Add ${
          modalType === "dept"
            ? "Department"
            : modalType === "title"
            ? "Job Title"
            : modalType === "skill"
            ? "Skill"
            : modalType === "req"
            ? "Job Requirement"
            : "Catalog Item"
        }`}
        subtitle="Maintain standardized enterprise taxonomy"
        onClose={() => setModalType(null)}
        onSubmit={handleSaveModal}
        submitLabel="Save item"
      >
        {modalType === "dept" && (
          <div className="form-field">
            <label className="form-label">Department Name *</label>
            <input
              className="form-input"
              required
              value={formInput.name || ""}
              onChange={(e) => setFormInput({ ...formInput, name: e.target.value })}
            />
          </div>
        )}

        {modalType === "title" && (
          <div className="form-field">
            <label className="form-label">Job Title *</label>
            <input
              className="form-input"
              required
              value={formInput.title || ""}
              onChange={(e) => setFormInput({ ...formInput, title: e.target.value })}
            />
          </div>
        )}

        {modalType === "skill" && (
          <>
            <div className="form-field">
              <label className="form-label">Skill Name *</label>
              <input
                className="form-input"
                required
                value={formInput.name || ""}
                onChange={(e) => setFormInput({ ...formInput, name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={formInput.categoryId || ""}
                onChange={(e) => setFormInput({ ...formInput, categoryId: e.target.value })}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {modalType === "req" && (
          <>
            <div className="form-field">
              <label className="form-label">Job Title *</label>
              <select
                className="form-select"
                required
                value={formInput.jobTitleId || ""}
                onChange={(e) => setFormInput({ ...formInput, jobTitleId: e.target.value })}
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
                value={formInput.skillId || ""}
                onChange={(e) => setFormInput({ ...formInput, skillId: e.target.value })}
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
              <label className="form-label">Required Level *</label>
              <select
                className="form-select"
                required
                value={formInput.requiredLevelId || ""}
                onChange={(e) => setFormInput({ ...formInput, requiredLevelId: e.target.value })}
              >
                <option value="">Select minimum proficiency</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} (L{l.levelNumber})
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
