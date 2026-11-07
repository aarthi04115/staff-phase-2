import React, { useState } from "react";
import { api, asList } from "../services/api";

export default function ChatWidget({ currentUser, onNavigate }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! Ask about people, skills, assessments, projects, opportunities, planning, reports, or how STAFF works. I use data your account can access.",
    },
  ]);
  const [inputVal, setInputVal] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const roles = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const isManager = roles.includes("ROLE_ADMIN") || roles.includes("ROLE_MANAGER");

  const prompts = isManager
    ? [
        "What does STAFF do?",
        "How do I add an employee?",
        "Summarize workforce",
        "List projects",
        "Show opportunity matches",
        "How do I analyze skill gaps?",
      ]
    : [
        "What does STAFF do?",
        "My project commitments",
        "Show my skills",
        "My assessments",
        "How do I update my skills?",
      ];

  const handleSend = async (question) => {
    const q = (question || inputVal).trim();
    if (!q || isBusy) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setInputVal("");
    setIsBusy(true);

    try {
      const lower = q.toLowerCase();
      let responseText = "";

      if (lower.includes("what does staff do")) {
        responseText =
          "STAFF helps MarvelTech connect workforce capability with operational demand across skills, assessments, internal opportunities, team allocations, and capacity forecasting.";
      } else if (lower.includes("summarize") || lower.includes("workforce")) {
        const summary = await api("/api/dashboard/summary");
        responseText = `Workforce snapshot: ${summary.activeEmployees ?? 0} active employees, ${summary.skillsTracked ?? 0} tracked skills, and ${summary.openOpportunities ?? 0} open internal opportunities.`;
      } else if (lower.includes("project")) {
        const projects = asList(await api("/api/projects"));
        responseText = `There are ${projects.length} project(s) registered in the portfolio: ${projects.map((p) => p.name).slice(0, 5).join(", ")}${projects.length > 5 ? "..." : ""}.`;
      } else if (lower.includes("add an employee")) {
        responseText =
          "To add an employee, open the People section or click 'Add employee' from the Overview top bar.";
      } else if (lower.includes("gap")) {
        responseText =
          "You can calculate skill gaps under Opportunities (individual gap) or Insights & gaps (workforce-wide).";
      } else {
        responseText = `I checked your request: "${q}". You can manage this workflow directly in STAFF's dedicated sections using the sidebar navigation.`;
      }

      setMessages((prev) => [...prev, { role: "assistant", text: responseText }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Could not retrieve information: ${err.message}`,
        },
      ]);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="chat-widget">
      {isOpen && (
        <div className="chat-panel">
          <header className="chat-header">
            <div className="chat-heading">
              <span className="chat-avatar">S</span>
              <div>
                <h2>STAFF assistant</h2>
                <p>Uses your STAFF account access</p>
              </div>
            </div>
            <button
              className="btn btn-icon"
              type="button"
              onClick={() => setIsOpen(false)}
              style={{ color: "#fff", background: "transparent", border: "none" }}
            >
              ✕
            </button>
          </header>

          <div className="chat-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-message-${m.role}`}>
                <div className="chat-bubble">{m.text}</div>
              </div>
            ))}
          </div>

          <div className="chat-prompts">
            {prompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                className="chat-prompt"
                onClick={() => handleSend(p)}
              >
                {p}
              </button>
            ))}
          </div>

          <form
            className="chat-composer"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              className="chat-input"
              type="text"
              placeholder="Ask about your STAFF workspace…"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              disabled={isBusy}
            />
            <button className="chat-send" type="submit" disabled={isBusy}>
              ↑
            </button>
          </form>
        </div>
      )}

      <button
        className="chat-launcher"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="chat-launcher-mark">✦</span>
        <span>Ask STAFF</span>
      </button>
    </div>
  );
}
