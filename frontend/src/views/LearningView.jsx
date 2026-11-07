import React, { useState, useEffect } from "react";
import { api, asList, formatDate } from "../services/api";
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
    durationMinutes: "",
    description: "",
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
      const list = asList(res);
      setAssessments(list);
      if (list.length > 0 && !selectedAssessmentId) {
        setSelectedAssessmentId(String(list[0].id));
      }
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
    if (!id) return;
    try {
      const res = await api(`/api/assessments/${id}/assignments`);
      setAssignments(asList(res));
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenCreateModal = () => {
    setAssessmentForm({
      title: "",
      durationMinutes: 30,
      description: "",
      questions: [
        {
          questionText: "",
          points: 1,
          options: [
            { optionText: "", correct: true },
            { optionText: "", correct: false },
          ],
        },
      ],
    });
    setIsCreateModalOpen(true);
  };

  const handleAddQuestion = () => {
    setAssessmentForm((prev) => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          questionText: "",
          points: 1,
          options: [
            { optionText: "", correct: true },
            { optionText: "", correct: false },
          ],
        },
      ],
    }));
  };

  const handleRemoveQuestion = (qIndex) => {
    setAssessmentForm((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, idx) => idx !== qIndex),
    }));
  };

  const handleAddOption = (qIndex) => {
    setAssessmentForm((prev) => {
      const questions = [...prev.questions];
      questions[qIndex].options.push({ optionText: "", correct: false });
      return { ...prev, questions };
    });
  };

  const handleRemoveOption = (qIndex, oIndex) => {
    setAssessmentForm((prev) => {
      const questions = [...prev.questions];
      questions[qIndex].options = questions[qIndex].options.filter((_, idx) => idx !== oIndex);
      return { ...prev, questions };
    });
  };

  const handleSetCorrectOption = (qIndex, oIndex) => {
    setAssessmentForm((prev) => {
      const questions = [...prev.questions];
      questions[qIndex].options = questions[qIndex].options.map((opt, idx) => ({
        ...opt,
        correct: idx === oIndex,
      }));
      return { ...prev, questions };
    });
  };

  const handleCreateAssessment = async () => {
    if (!assessmentForm.title.trim()) {
      showToast("Assessment title is required.", "error");
      return;
    }
    const filteredQuestions = assessmentForm.questions
      .map((q) => ({
        questionText: q.questionText.trim(),
        points: Number(q.points || 1),
        options: q.options
          .map((opt) => ({ optionText: opt.optionText.trim(), correct: opt.correct }))
          .filter((opt) => opt.optionText),
      }))
      .filter((q) => q.questionText);

    if (filteredQuestions.length === 0) {
      showToast("Add at least one question.", "error");
      return;
    }

    for (const [index, question] of filteredQuestions.entries()) {
      if (question.options.length < 2) {
        showToast(`Question ${index + 1} needs at least two answer options.`, "error");
        return;
      }
      if (!question.options.some((opt) => opt.correct)) {
        showToast(`Choose the correct option for question ${index + 1}.`, "error");
        return;
      }
    }

    try {
      const created = await api("/api/assessments", {
        method: "POST",
        body: {
          title: assessmentForm.title.trim(),
          description: assessmentForm.description.trim() || null,
          durationMinutes: assessmentForm.durationMinutes ? Number(assessmentForm.durationMinutes) : null,
          questions: filteredQuestions,
        },
      });
      showToast("Assessment published.");
      setIsCreateModalOpen(false);
      setSelectedAssessmentId(String(created.id));
      loadAssessments();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenAssign = (id) => {
    setSelectedAssessmentId(String(id));
    setTargetEmployeeId("");
    setIsAssignModalOpen(true);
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
    const revId = Number(reviewerId || 1);
    if (!revId || revId < 1) {
      showToast("Enter a valid reviewer employee ID first.", "error");
      return;
    }
    try {
      await api(`/api/employee-assessments/${id}/${decision}`, {
        method: "PATCH",
        body: { validatorEmployeeId: revId },
      });
      showToast(`Assessment marked as ${decision}.`);
      if (selectedAssessmentId) loadAssignments(selectedAssessmentId);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const numberFormat = new Intl.NumberFormat();

  return (
    <div className="page-view" id="view-learning">
      <div className="view-heading">
        <div>
          <h1>Learning &amp; assessments</h1>
          <p>Create question sets, assign them to employees, submit attempts and review completed scores.</p>
        </div>
        <div className="heading-actions">
          <div className="reviewer-box">
            <label htmlFor="reviewerIdLearning">Reviewer employee ID</label>
            <input
              className="control"
              id="reviewerIdLearning"
              type="number"
              min="1"
              value={reviewerId}
              onChange={(e) => setReviewerId(e.target.value)}
              aria-label="Assessment reviewer employee ID"
            />
          </div>
          <button className="btn btn-primary" type="button" onClick={handleOpenCreateModal}>
            ＋ Create assessment
          </button>
        </div>
      </div>

      <div className="grid-two">
        {/* Assessment library */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Assessment library</h2>
              <p>Published question sets available for assignment</p>
            </div>
            <span className="panel-badge" id="assessmentCount">
              {numberFormat.format(assessments.length)} ASSESSMENTS
            </span>
          </div>
          <div className="data-card-body flush">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Assessment</th>
                    <th>Questions</th>
                    <th>Duration</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="assessmentRows">
                  {assessments.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        No assessments yet. Create a question set to get started.
                      </td>
                    </tr>
                  ) : (
                    assessments.map((item) => (
                      <tr key={item.id} data-selected={String(item.id) === String(selectedAssessmentId)}>
                        <td>
                          <span className="cell-primary">{item.title}</span>
                          <span className="secondary">{item.description || "No description"}</span>
                        </td>
                        <td>{numberFormat.format(Number(item.questionCount || item.questions?.length || 0))}</td>
                        <td>{item.durationMinutes ? `${item.durationMinutes} min` : "—"}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="btn btn-small btn-primary"
                              type="button"
                              onClick={() => handleOpenAssign(item.id)}
                            >
                              Assign
                            </button>
                            <button
                              className="btn btn-small"
                              type="button"
                              onClick={() => setSelectedAssessmentId(String(item.id))}
                            >
                              Assignments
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
        </article>

        {/* Assignments & review */}
        <article className="data-card">
          <div className="data-card-head">
            <div>
              <h2>Assignments &amp; review</h2>
              <p>Track attempts and validate completed results</p>
            </div>
          </div>
          <div className="data-card-body">
            <label className="field">
              <span className="field-label">Assessment</span>
              <select
                className="field-control"
                id="assignmentAssessment"
                value={selectedAssessmentId}
                onChange={(e) => setSelectedAssessmentId(e.target.value)}
              >
                <option value="">Choose an assessment</option>
                {assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="data-table-wrap" style={{ marginTop: "12px" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody id="assignmentRows">
                  {!selectedAssessmentId ? (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        Select an assessment to review assignments.
                      </td>
                    </tr>
                  ) : assignments.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        No employees are assigned to this assessment yet.
                      </td>
                    </tr>
                  ) : (
                    assignments.map((asg) => (
                      <tr key={asg.id}>
                        <td>
                          <span className="cell-primary">{asg.employeeName}</span>
                          <span className="secondary">
                            {asg.assignedDate ? `Assigned ${formatDate(asg.assignedDate)}` : `ID #${asg.employeeId}`}
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill status-${String(asg.status || "pending").toLowerCase()}`}>
                            {asg.status}
                          </span>
                        </td>
                        <td>{asg.score != null ? `${Number(asg.score).toFixed(1)}%` : "—"}</td>
                        <td>
                          <div className="table-actions">
                            {asg.status !== "COMPLETED" ? (
                              <button className="btn btn-small btn-primary" type="button">
                                Submit
                              </button>
                            ) : asg.validationStatus !== "VALIDATED" && asg.validationStatus !== "REJECTED" ? (
                              <>
                                <button
                                  className="btn btn-small btn-primary"
                                  type="button"
                                  onClick={() => handleReviewAssignment(asg.id, "validate")}
                                >
                                  Validate
                                </button>
                                <button
                                  className="btn btn-small btn-danger"
                                  type="button"
                                  onClick={() => handleReviewAssignment(asg.id, "reject")}
                                >
                                  Reject
                                </button>
                              </>
                            ) : (
                              <span className={`status-pill status-${String(asg.validationStatus).toLowerCase()}`}>
                                {asg.validationStatus}
                              </span>
                            )}
                          </div>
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

      <div className="notice" style={{ marginTop: "14px" }}>
        Attempts are scored automatically for correct multiple-choice options. Open-text responses are stored by the API but are not included in the automatic score.
      </div>

      {/* Create Assessment Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        title="Create assessment"
        subtitle="Build a multiple-choice question set and publish it for assignment."
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateAssessment}
        submitLabel="Publish assessment"
      >
        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Assessment title *</label>
            <input
              className="form-input"
              required
              maxLength={200}
              value={assessmentForm.title}
              onChange={(e) => setAssessmentForm({ ...assessmentForm, title: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Duration (minutes)</label>
            <input
              className="form-input"
              type="number"
              min="1"
              max="600"
              value={assessmentForm.durationMinutes}
              onChange={(e) => setAssessmentForm({ ...assessmentForm, durationMinutes: e.target.value })}
            />
          </div>
          <div className="form-field" style={{ gridColumn: "1 / -1" }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows="3"
              maxLength={2000}
              value={assessmentForm.description}
              onChange={(e) => setAssessmentForm({ ...assessmentForm, description: e.target.value })}
            />
          </div>
        </div>

        <div className="repeat-head" style={{ marginTop: "15px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Questions</strong>
          <button className="btn btn-small" type="button" onClick={handleAddQuestion}>
            ＋ Add question
          </button>
        </div>

        <div className="question-list" style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "12px" }}>
          {assessmentForm.questions.map((q, qIdx) => (
            <div key={qIdx} className="question-block" style={{ padding: "12px", border: "1px solid var(--line-border)", borderRadius: "8px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 80px auto", gap: "8px", marginBottom: "8px" }}>
                <input
                  className="form-input"
                  placeholder="Question text"
                  value={q.questionText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAssessmentForm((prev) => {
                      const questions = [...prev.questions];
                      questions[qIdx].questionText = val;
                      return { ...prev, questions };
                    });
                  }}
                />
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  placeholder="Points"
                  value={q.points}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAssessmentForm((prev) => {
                      const questions = [...prev.questions];
                      questions[qIdx].points = val;
                      return { ...prev, questions };
                    });
                  }}
                />
                <button
                  className="btn btn-small btn-danger"
                  type="button"
                  onClick={() => handleRemoveQuestion(qIdx)}
                >
                  ✕
                </button>
              </div>

              <div style={{ marginLeft: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                {q.options.map((opt, oIdx) => (
                  <div key={oIdx} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <input
                      type="radio"
                      name={`correctOption_${qIdx}`}
                      checked={opt.correct}
                      onChange={() => handleSetCorrectOption(qIdx, oIdx)}
                    />
                    <input
                      className="form-input"
                      placeholder={`Option ${oIdx + 1}`}
                      style={{ flex: 1 }}
                      value={opt.optionText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAssessmentForm((prev) => {
                          const questions = [...prev.questions];
                          questions[qIdx].options[oIdx].optionText = val;
                          return { ...prev, questions };
                        });
                      }}
                    />
                    {q.options.length > 2 && (
                      <button
                        className="btn btn-small btn-danger"
                        type="button"
                        onClick={() => handleRemoveOption(qIdx, oIdx)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  className="btn btn-small"
                  type="button"
                  style={{ alignSelf: "flex-start", marginTop: "4px" }}
                  onClick={() => handleAddOption(qIdx)}
                >
                  ＋ Add option
                </button>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Assign Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        title="Assign assessment"
        subtitle="Choose an employee to receive this question set."
        onClose={() => setIsAssignModalOpen(false)}
        onSubmit={handleAssign}
        submitLabel="Create assignment"
      >
        <div className="form-field">
          <label className="form-label">Employee *</label>
          <select
            className="form-select"
            value={targetEmployeeId}
            onChange={(e) => setTargetEmployeeId(e.target.value)}
            required
          >
            <option value="">Choose an employee</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.firstName} {emp.lastName} · #{emp.id}
              </option>
            ))}
          </select>
        </div>
      </Modal>
    </div>
  );
}
