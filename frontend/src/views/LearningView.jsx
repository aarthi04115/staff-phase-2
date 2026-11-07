import React, { useState, useEffect } from "react";
import { api, asList } from "../services/api";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";

export default function LearningView({ currentUser }) {
  const { showToast } = useToast();
  const [assessments, setAssessments] = useState([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState("");
  const [assignments, setAssignments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [reviewerId, setReviewerId] = useState(1);

  // Create Assessment Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [assessmentForm, setAssessmentForm] = useState({
    title: "",
    description: "",
    durationMinutes: 30,
    passingScore: 70,
    questions: [],
  });

  // Assign Modal
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [targetEmployeeId, setTargetEmployeeId] = useState("");

  useEffect(() => {
    loadAssessments();
    loadEmployees();
  }, []);

  useEffect(() => {
    if (selectedAssessmentId) {
      loadAssignments(selectedAssessmentId);
    } else {
      setAssignments([]);
    }
  }, [selectedAssessmentId]);

  const loadAssessments = async () => {
    try {
      const res = await api("/api/assessments");
      setAssessments(asList(res));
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

  const loadAssignments = async (id) => {
    try {
      const res = await api(`/api/assessments/${id}/assignments`);
      setAssignments(asList(res));
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleCreateAssessment = async () => {
    try {
      await api("/api/assessments", {
        method: "POST",
        body: {
          title: assessmentForm.title,
          description: assessmentForm.description,
          durationMinutes: Number(assessmentForm.durationMinutes),
          passingScore: Number(assessmentForm.passingScore),
          questions: assessmentForm.questions,
        },
      });
      showToast("Assessment created successfully.");
      setIsCreateModalOpen(false);
      loadAssessments();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleAssign = async () => {
    if (!targetEmployeeId || !selectedAssessmentId) return;
    try {
      await api(`/api/assessments/${selectedAssessmentId}/assign?employeeId=${encodeURIComponent(targetEmployeeId)}`, {
        method: "POST",
      });
      showToast("Assessment assigned successfully.");
      setIsAssignModalOpen(false);
      loadAssignments(selectedAssessmentId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleReviewAssignment = async (id, decision) => {
    try {
      await api(`/api/employee-assessments/${id}/${decision}`, {
        method: "PATCH",
        body: { validatorEmployeeId: Number(reviewerId) || 1 },
      });
      showToast(`Assessment marked as ${decision}.`);
      if (selectedAssessmentId) loadAssignments(selectedAssessmentId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const addQuestion = () => {
    setAssessmentForm((prev) => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          questionText: "Sample question?",
          questionType: "MULTIPLE_CHOICE",
          points: 10,
          options: [
            { optionText: "Option A", correct: true },
            { optionText: "Option B", correct: false },
          ],
        },
      ],
    }));
  };

  return (
    <div>
      <div className="section-header" style={{ marginTop: 0 }}>
        <div>
          <h2>Learning &amp; assessments</h2>
          <p>Create question sets, assign them to employees, track attempts and review completed scores.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsCreateModalOpen(true)}>
          ＋ Create assessment
        </button>
      </div>

      <div className="grid-two">
        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Assessment library</h2>
              <p>Published question sets</p>
            </div>
            <span className="panel-badge">{assessments.length} ASSESSMENTS</span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Duration</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: "center", padding: "24px" }}>
                        No assessments created yet.
                      </td>
                    </tr>
                  ) : (
                    assessments.map((a) => (
                      <tr
                        key={a.id}
                        style={{
                          background: selectedAssessmentId === String(a.id) ? "var(--purple-light)" : "transparent",
                          cursor: "pointer",
                        }}
                        onClick={() => setSelectedAssessmentId(String(a.id))}
                      >
                        <td>
                          <strong>{a.title}</strong>
                          <div className="secondary-text">{a.description || "No description"}</div>
                        </td>
                        <td>{a.durationMinutes ? `${a.durationMinutes} min` : "—"}</td>
                        <td>
                          <button
                            className="btn btn-small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAssessmentId(String(a.id));
                              setIsAssignModalOpen(true);
                            }}
                          >
                            Assign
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

        <div className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Assignments &amp; Review</h2>
              <p>Attempts and scores for selected assessment</p>
            </div>
          </div>
          <div className="data-card-body">
            <div className="form-field" style={{ marginBottom: "16px" }}>
              <label className="form-label">Select assessment to inspect:</label>
              <select
                className="control-select"
                value={selectedAssessmentId}
                onChange={(e) => setSelectedAssessmentId(e.target.value)}
              >
                <option value="">Choose assessment…</option>
                {assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th>Review</th>
                  </tr>
                </thead>
                <tbody>
                  {!selectedAssessmentId ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px" }}>
                        Select an assessment from the left or dropdown above.
                      </td>
                    </tr>
                  ) : assignments.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", padding: "24px" }}>
                        No employee assignments recorded for this assessment.
                      </td>
                    </tr>
                  ) : (
                    assignments.map((asg) => (
                      <tr key={asg.id}>
                        <td>{asg.employeeName || `Employee #${asg.employeeId}`}</td>
                        <td>
                          <span className={`status-pill status-${(asg.status || "pending").toLowerCase()}`}>
                            {asg.status}
                          </span>
                        </td>
                        <td>{asg.score != null ? `${asg.score}%` : "—"}</td>
                        <td>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              className="btn btn-small btn-primary"
                              onClick={() => handleReviewAssignment(asg.id, "validate")}
                            >
                              Pass
                            </button>
                            <button
                              className="btn btn-small"
                              style={{ color: "#c65858", borderColor: "#f2c8c8" }}
                              onClick={() => handleReviewAssignment(asg.id, "reject")}
                            >
                              Fail
                            </button>
                          </div>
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

      {/* Create Assessment Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        title="Create New Assessment"
        subtitle="Configure title, duration, and question sets"
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateAssessment}
        submitLabel="Create assessment"
      >
        <div className="form-field">
          <label className="form-label">Title *</label>
          <input
            className="form-input"
            required
            value={assessmentForm.title}
            onChange={(e) => setAssessmentForm({ ...assessmentForm, title: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Description</label>
          <input
            className="form-input"
            value={assessmentForm.description}
            onChange={(e) => setAssessmentForm({ ...assessmentForm, description: e.target.value })}
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label className="form-label">Duration (minutes)</label>
            <input
              className="form-input"
              type="number"
              value={assessmentForm.durationMinutes}
              onChange={(e) => setAssessmentForm({ ...assessmentForm, durationMinutes: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Passing Score (%)</label>
            <input
              className="form-input"
              type="number"
              value={assessmentForm.passingScore}
              onChange={(e) => setAssessmentForm({ ...assessmentForm, passingScore: e.target.value })}
            />
          </div>
        </div>

        <div style={{ marginTop: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span className="form-label">Questions ({assessmentForm.questions.length})</span>
            <button className="btn btn-small" type="button" onClick={addQuestion}>
              ＋ Add question
            </button>
          </div>
          {assessmentForm.questions.map((q, idx) => (
            <div key={idx} style={{ padding: "8px", border: "1px solid var(--line-border)", borderRadius: "6px", marginBottom: "6px" }}>
              <strong>Q{idx + 1}:</strong> {q.questionText} ({q.options.length} options)
            </div>
          ))}
        </div>
      </Modal>

      {/* Assign Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        title="Assign Assessment"
        subtitle="Choose an employee to assign this assessment"
        onClose={() => setIsAssignModalOpen(false)}
        onSubmit={handleAssign}
        submitLabel="Assign to employee"
      >
        <div className="form-field">
          <label className="form-label">Employee</label>
          <select
            className="form-select"
            value={targetEmployeeId}
            onChange={(e) => setTargetEmployeeId(e.target.value)}
            required
          >
            <option value="">Select an employee…</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.firstName} {emp.lastName} ({emp.email})
              </option>
            ))}
          </select>
        </div>
      </Modal>
    </div>
  );
}
