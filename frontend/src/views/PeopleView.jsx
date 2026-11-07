import React, { useState, useEffect } from "react";
import { api, asList, employeeName, initials, formatDate } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function PeopleView({ currentUser }) {
  const { showToast } = useToast();
  const [people, setPeople] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [jobTitles, setJobTitles] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [personDetails, setPersonDetails] = useState({ skills: [], assessments: [], salaries: [] });

  // Form state
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    hireDate: "",
    jobTitleId: "",
    departmentId: "",
    managerId: "",
    status: "ACTIVE",
  });

  useEffect(() => {
    loadDepartmentsAndTitles();
  }, []);

  useEffect(() => {
    loadPeople();
  }, [page, search, selectedDept, selectedStatus]);

  const loadDepartmentsAndTitles = async () => {
    try {
      const [deptRes, titleRes] = await Promise.all([
        api("/api/departments"),
        api("/api/job-titles"),
      ]);
      setDepartments(asList(deptRes));
      setJobTitles(asList(titleRes));
    } catch (err) {
      console.error(err);
    }
  };

  const loadPeople = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: "10",
        sort: "lastName,asc",
      });
      if (search) params.set("search", search);
      if (selectedDept) params.set("departmentId", selectedDept);
      if (selectedStatus) params.set("status", selectedStatus);

      const res = await api(`/api/employees?${params.toString()}`);
      if (res && res.content) {
        setPeople(res.content);
        setTotal(res.totalElements || res.content.length);
      } else {
        setPeople(asList(res));
        setTotal(asList(res).length);
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = (person = null) => {
    if (person) {
      setSelectedPerson(person);
      setFormData({
        firstName: person.firstName || "",
        lastName: person.lastName || "",
        email: person.email || "",
        phone: person.phone || "",
        hireDate: person.hireDate || "",
        jobTitleId: person.jobTitleId || "",
        departmentId: person.departmentId || "",
        managerId: person.managerId || "",
        status: person.status || "ACTIVE",
      });
    } else {
      setSelectedPerson(null);
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        hireDate: "",
        jobTitleId: "",
        departmentId: "",
        managerId: "",
        status: "ACTIVE",
      });
    }
    setIsAddModalOpen(true);
  };

  const handleSavePerson = async () => {
    try {
      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone || null,
        hireDate: formData.hireDate || null,
        jobTitleId: formData.jobTitleId ? Number(formData.jobTitleId) : null,
        departmentId: formData.departmentId ? Number(formData.departmentId) : null,
        managerId: formData.managerId ? Number(formData.managerId) : null,
        status: formData.status,
      };

      if (selectedPerson) {
        await api(`/api/employees/${selectedPerson.id}`, { method: "PUT", body: payload });
        showToast("Employee record updated successfully.");
      } else {
        await api("/api/employees", { method: "POST", body: payload });
        showToast("Employee added successfully.");
      }

      setIsAddModalOpen(false);
      loadPeople();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenDetails = async (person) => {
    setSelectedPerson(person);
    setIsDetailModalOpen(true);
    try {
      const [skills, assessments, salaries] = await Promise.allSettled([
        api(`/api/employees/${person.id}/skills`),
        api(`/api/employees/${person.id}/assessments`),
        api(`/api/employees/${person.id}/salaries`),
      ]);
      setPersonDetails({
        skills: skills.status === "fulfilled" ? asList(skills.value) : [],
        assessments: assessments.status === "fulfilled" ? asList(assessments.value) : [],
        salaries: salaries.status === "fulfilled" ? asList(salaries.value) : [],
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePerson = async (id) => {
    if (!window.confirm("Are you sure you want to delete this employee record?")) return;
    try {
      await api(`/api/employees/${id}`, { method: "DELETE" });
      showToast("Employee deleted.");
      setIsDetailModalOpen(false);
      loadPeople();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <h2>People</h2>
          <p>Search the workforce, maintain employee records, review skill evidence and salary history.</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenAddModal()}>
          ＋ Add employee
        </button>
      </div>

      <div className="data-card">
        <div className="data-card-head">
          <div>
            <h2>Employee directory</h2>
            <p>Showing {people.length} of {total} records</p>
          </div>
          <span className="panel-badge">DIRECTORY</span>
        </div>

        <div className="toolbar">
          <div className="toolbar-group">
            <input
              className="search-input"
              type="search"
              placeholder="Search name or email…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
            <select
              className="control-select"
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setPage(0);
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
              className="control-select"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(0);
              }}
            >
              <option value="">Any status</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
              <option value="TERMINATED">TERMINATED</option>
            </select>
          </div>
        </div>

        <div className="data-card-body flush">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: "28px" }}>
                      Loading employee records…
                    </td>
                  </tr>
                ) : people.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: "28px" }}>
                      No matching employees found.
                    </td>
                  </tr>
                ) : (
                  people.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="person-cell">
                          <div className="avatar">{initials(p)}</div>
                          <div>
                            <div>{employeeName(p)}</div>
                            <div className="secondary-text">{p.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>{p.jobTitleName || "—"}</td>
                      <td>{p.departmentName || "—"}</td>
                      <td>
                        <span className={`status-pill status-${(p.status || "active").toLowerCase()}`}>
                          {p.status || "ACTIVE"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button className="btn btn-small" onClick={() => handleOpenDetails(p)}>
                            View
                          </button>
                          <button className="btn btn-small" onClick={() => handleOpenAddModal(p)}>
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <span>
              Page {page + 1} of {Math.max(1, Math.ceil(total / 10))}
            </span>
            <div className="pager-actions">
              <button
                className="btn btn-small"
                disabled={page === 0}
                onClick={() => setPage((prev) => Math.max(0, prev - 1))}
              >
                Previous
              </button>
              <button
                className="btn btn-small"
                disabled={(page + 1) * 10 >= total}
                onClick={() => setPage((prev) => prev + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Employee Modal */}
      <Modal
        isOpen={isAddModalOpen}
        title={selectedPerson ? "Edit Employee" : "Add New Employee"}
        subtitle="Maintain core personnel records in the workforce system"
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleSavePerson}
        submitLabel={selectedPerson ? "Update employee" : "Create employee"}
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">First Name *</label>
            <input
              className="form-input"
              required
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Last Name *</label>
            <input
              className="form-input"
              required
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            />
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Work Email *</label>
          <input
            className="form-input"
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={formData.departmentId}
              onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Job Title</label>
            <select
              className="form-select"
              value={formData.jobTitleId}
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
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Hire Date</label>
            <input
              className="form-input"
              type="date"
              value={formData.hireDate}
              onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Employment Status</label>
            <select
              className="form-select"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
              <option value="TERMINATED">TERMINATED</option>
            </select>
          </div>
        </div>
      </Modal>

      {/* Employee Detail Modal */}
      <Modal
        isOpen={isDetailModalOpen}
        title={selectedPerson ? employeeName(selectedPerson) : "Employee profile"}
        subtitle={selectedPerson?.email}
        onClose={() => setIsDetailModalOpen(false)}
      >
        {selectedPerson && (
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong>Role:</strong> {selectedPerson.jobTitleName || "Unassigned"} &nbsp;|&nbsp;
                <strong> Dept:</strong> {selectedPerson.departmentName || "Unassigned"}
              </div>
              <button
                className="btn btn-small"
                style={{ color: "#c65858", borderColor: "#f2c8c8" }}
                onClick={() => handleDeletePerson(selectedPerson.id)}
              >
                Delete record
              </button>
            </div>

            <div>
              <h3 style={{ fontSize: "14px", fontWeight: "700", marginBottom: "8px" }}>Skills Profile</h3>
              {personDetails.skills.length === 0 ? (
                <p className="secondary-text">No skills reported for this employee.</p>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {personDetails.skills.map((s, idx) => (
                    <span key={idx} className="panel-badge">
                      {s.skillName} ({s.levelName || `L${s.proficiencyLevel || 1}`})
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 style={{ fontSize: "14px", fontWeight: "700", marginBottom: "8px" }}>Assessment Records</h3>
              {personDetails.assessments.length === 0 ? (
                <p className="secondary-text">No assessment assignments found.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Status</th>
                      <th>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {personDetails.assessments.map((a, idx) => (
                      <tr key={idx}>
                        <td>{a.assessmentTitle || `Quiz #${a.assessmentId}`}</td>
                        <td>
                          <span className={`status-pill status-${(a.status || "pending").toLowerCase()}`}>
                            {a.status}
                          </span>
                        </td>
                        <td>{a.score != null ? `${a.score}%` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
