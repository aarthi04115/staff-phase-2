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

  // AI Resume Extraction Modal
  const [isAiResumeModalOpen, setIsAiResumeModalOpen] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractTargetEmpId, setExtractTargetEmpId] = useState("");
  const [extractedResult, setExtractedResult] = useState(null);

  const handleOpenAiResume = (empId = "") => {
    setExtractTargetEmpId(empId ? String(empId) : (people[0] ? String(people[0].id) : "1"));
    setResumeText("Aarav Sharma is a Senior Software Engineer with 5+ years experience in Java, Spring Boot microservices, SQL databases, Docker, and AWS cloud architecture.");
    setExtractedResult(null);
    setIsAiResumeModalOpen(true);
  };

  const handleRunAiExtract = async () => {
    if (!resumeText.trim()) return;
    setIsExtracting(true);
    try {
      const res = await api("/api/v1/ai/skills/extract", {
        method: "POST",
        body: {
          employeeId: Number(extractTargetEmpId) || 1,
          text: resumeText,
        },
      });
      setExtractedResult(res);
      showToast(`AI successfully extracted ${res.extractedCount} skills and queued them for validation!`);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsExtracting(false);
    }
  };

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
        status: person.employmentStatus || person.status || "ACTIVE",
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

  const handleStatusChange = async (person, newStatus) => {
    try {
      await api(`/api/employees/${person.id}/status`, {
        method: "PATCH",
        body: { status: newStatus },
      });
      showToast(`Employee marked as ${newStatus}.`);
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
    <div style={{ paddingBottom: "40px" }}>
      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#111827", margin: "0 0 6px 0" }}>People</h1>
          <p style={{ color: "#6b7280", margin: 0, fontSize: "14px" }}>
            Search the workforce, maintain employee records, review skill evidence, manage assignments and salary history.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            onClick={() => handleOpenAiResume()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: "600",
              background: "#fdf4ff",
              color: "#7e22ce",
              border: "1px solid #e9d5ff",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            ✦ AI Resume Extract
          </button>
          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 16px",
              fontSize: "13px",
              fontWeight: "600",
              background: "#4f46e5",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
          >
            ＋ Add employee
          </button>
        </div>
      </div>

      {/* Main Employee Directory Card matching screenshot */}
      <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
        
        {/* Card Title & Directory Tag */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#111827", margin: "0 0 4px 0" }}>Employee directory</h3>
            <p style={{ fontSize: "12px", color: "#9ca3af", margin: 0 }}>
              {people.length} employee records - page {page + 1}
            </p>
          </div>
          <span
            style={{
              fontSize: "11px",
              fontWeight: "700",
              background: "#f3f4f6",
              color: "#6b7280",
              padding: "3px 8px",
              borderRadius: "4px",
              letterSpacing: "0.5px",
            }}
          >
            DIRECTORY
          </span>
        </div>

        {/* Filter Controls matching screenshot */}
        <div style={{ display: "flex", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
          <input
            type="search"
            placeholder="Search name or email"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            style={{
              width: "240px",
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontSize: "13px",
              color: "#374151",
              outline: "none",
            }}
          />
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              setPage(0);
            }}
            style={{
              padding: "7px 12px",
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
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPage(0);
            }}
            style={{
              padding: "7px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontSize: "13px",
              color: "#374151",
              background: "#ffffff",
              cursor: "pointer",
            }}
          >
            <option value="">Any status</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="ON_LEAVE">ON_LEAVE</option>
          </select>
        </div>

        {/* Table matching screenshot */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
                <th style={{ padding: "8px 12px 10px 0", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>EMPLOYEE</th>
                <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>ROLE</th>
                <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>DEPARTMENT</th>
                <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>MANAGER</th>
                <th style={{ padding: "8px 12px 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px" }}>STATUS</th>
                <th style={{ padding: "8px 0 10px 12px", fontSize: "11px", fontWeight: "700", color: "#6b7280", letterSpacing: "0.5px", textAlign: "right" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {people.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", padding: "28px", color: "#9ca3af", fontSize: "13px" }}>
                    No employee records match the selected filters.
                  </td>
                </tr>
              ) : (
                people.map((p) => {
                  const name = employeeName(p);
                  const email = p.email || "—";
                  const role = p.jobTitle || p.jobTitleName || "Unassigned";
                  const dept = p.departmentName || "Unassigned";
                  const manager = p.managerName || "—";
                  const status = p.employmentStatus || p.status || "ACTIVE";
                  const isActive = status === "ACTIVE";
                  const badgeInitials = initials(p);

                  return (
                    <tr key={p.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                      {/* Avatar circle + Employee Name & Email */}
                      <td style={{ padding: "14px 12px 14px 0" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <div
                            style={{
                              width: "32px",
                              height: "32px",
                              borderRadius: "50%",
                              background: "#e0e7ff",
                              color: "#4338ca",
                              fontSize: "12px",
                              fontWeight: "700",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            {badgeInitials}
                          </div>
                          <div>
                            <div style={{ fontWeight: "700", fontSize: "13px", color: "#111827" }}>{name}</div>
                            <div style={{ fontSize: "11px", color: "#9ca3af" }}>{email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td style={{ padding: "14px 12px", fontSize: "13px", fontWeight: "600", color: "#111827" }}>
                        {role}
                      </td>

                      {/* Department */}
                      <td style={{ padding: "14px 12px", fontSize: "13px", color: "#374151" }}>
                        {dept}
                      </td>

                      {/* Manager */}
                      <td style={{ padding: "14px 12px", fontSize: "13px", color: "#374151" }}>
                        {manager}
                      </td>

                      {/* Status pill with dot */}
                      <td style={{ padding: "14px 12px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            fontSize: "11px",
                            fontWeight: "700",
                            padding: "3px 8px",
                            borderRadius: "999px",
                            background: isActive ? "#dcfce7" : "#fee2e2",
                            color: isActive ? "#15803d" : "#b91c1c",
                          }}
                        >
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "50%",
                              background: isActive ? "#22c55e" : "#ef4444",
                            }}
                          />
                          {status}
                        </span>
                      </td>

                      {/* Actions: View | Edit | Set active/inactive */}
                      <td style={{ padding: "14px 0 14px 12px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(p)}
                            style={{
                              padding: "4px 8px",
                              fontSize: "11px",
                              fontWeight: "600",
                              background: "#ffffff",
                              color: "#374151",
                              border: "1px solid #d1d5db",
                              borderRadius: "4px",
                              cursor: "pointer",
                            }}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenAddModal(p)}
                            style={{
                              padding: "4px 8px",
                              fontSize: "11px",
                              fontWeight: "600",
                              background: "#ffffff",
                              color: "#374151",
                              border: "1px solid #d1d5db",
                              borderRadius: "4px",
                              cursor: "pointer",
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(p, isActive ? "INACTIVE" : "ACTIVE")}
                            style={{
                              padding: "4px 8px",
                              fontSize: "11px",
                              fontWeight: "600",
                              background: "#ffffff",
                              color: "#374151",
                              border: "1px solid #d1d5db",
                              borderRadius: "4px",
                              cursor: "pointer",
                            }}
                          >
                            {isActive ? "Set inactive" : "Set active"}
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

        {/* Bottom Pagination matching screenshot */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", paddingTop: "14px", borderTop: "1px solid #f3f4f6" }}>
          <span style={{ fontSize: "12px", color: "#9ca3af" }}>
            1-{people.length} of {total} people
          </span>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              style={{
                padding: "4px 10px",
                fontSize: "11px",
                fontWeight: "600",
                background: "#ffffff",
                color: page === 0 ? "#9ca3af" : "#374151",
                border: "1px solid #d1d5db",
                borderRadius: "4px",
                cursor: page === 0 ? "not-allowed" : "pointer",
              }}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={(page + 1) * 10 >= total}
              onClick={() => setPage((p) => p + 1)}
              style={{
                padding: "4px 10px",
                fontSize: "11px",
                fontWeight: "600",
                background: "#ffffff",
                color: (page + 1) * 10 >= total ? "#9ca3af" : "#374151",
                border: "1px solid #d1d5db",
                borderRadius: "4px",
                cursor: (page + 1) * 10 >= total ? "not-allowed" : "pointer",
              }}
            >
              Next
            </button>
          </div>
        </div>

      </div>

      {/* Add / Edit Employee Modal */}
      <Modal
        isOpen={isAddModalOpen}
        title={selectedPerson ? "Edit employee" : "Add employee"}
        subtitle="Manage personal details and organizational role"
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleSavePerson}
        submitLabel={selectedPerson ? "Update employee" : "Save employee"}
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>First Name</label>
            <input
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
              type="text"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Last Name</label>
            <input
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
              type="text"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Corporate Email</label>
            <input
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Phone</label>
            <input
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
              type="text"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Department</label>
            <select
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", background: "#fff" }}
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
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Job Title</label>
            <select
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", background: "#fff" }}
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
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Hire Date</label>
            <input
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px" }}
              type="date"
              value={formData.hireDate}
              onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>Employment Status</label>
            <select
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", background: "#fff" }}
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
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
                <strong>Role:</strong> {selectedPerson.jobTitle || selectedPerson.jobTitleName || "Unassigned"} &nbsp;|&nbsp;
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
                <p style={{ color: "#9ca3af", fontSize: "13px" }}>No skills reported for this employee.</p>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {personDetails.skills.map((s, idx) => (
                    <span key={idx} style={{ background: "#f3f4f6", padding: "4px 8px", borderRadius: "4px", fontSize: "12px", fontWeight: "600" }}>
                      {s.skillName} ({s.levelName || `L${s.proficiencyLevel || 1}`})
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 style={{ fontSize: "14px", fontWeight: "700", marginBottom: "8px" }}>Assessment Records</h3>
              {personDetails.assessments.length === 0 ? (
                <p style={{ color: "#9ca3af", fontSize: "13px" }}>No assessment assignments found.</p>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e5e7eb", textAlign: "left" }}>
                      <th style={{ padding: "6px 0" }}>Assessment</th>
                      <th style={{ padding: "6px 10px" }}>Status</th>
                      <th style={{ padding: "6px 0" }}>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {personDetails.assessments.map((a, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: "8px 0" }}>{a.assessmentTitle || `Quiz #${a.assessmentId}`}</td>
                        <td style={{ padding: "8px 10px" }}>{a.status}</td>
                        <td style={{ padding: "8px 0" }}>{a.score != null ? `${a.score}%` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* AI Resume Skill Extraction Modal */}
      <Modal
        isOpen={isAiResumeModalOpen}
        title="AI Intelligent Skill Extraction"
        subtitle="Extract technical skills from unformatted text & queue for validation"
        onClose={() => setIsAiResumeModalOpen(false)}
        onSubmit={handleRunAiExtract}
        submitLabel={isExtracting ? "Extracting skills…" : "Run AI Extraction"}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>
              Target Employee
            </label>
            <select
              value={extractTargetEmpId}
              onChange={(e) => setExtractTargetEmpId(e.target.value)}
              style={{ width: "100%", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", background: "#fff" }}
            >
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {employeeName(p)} (#{p.id} - {p.jobTitle || "Role"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>
              Resume Text / Project Experience Summary
            </label>
            <textarea
              rows={4}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste candidate resume, project work history, or self-description…"
              style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "13px", fontFamily: "inherit" }}
            />
          </div>

          {extractedResult && (
            <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "13px", fontWeight: "700", color: "#166534", marginBottom: "6px" }}>
                ✓ Successfully extracted {extractedResult.extractedCount} skills (Status: {extractedResult.status})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {extractedResult.skills?.map((s, idx) => (
                  <span key={idx} style={{ padding: "4px 8px", background: "#dcfce7", color: "#15803d", borderRadius: "4px", fontSize: "12px", fontWeight: "600" }}>
                    {s.skillName} (L{s.suggestedLevel})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
