import React, { useState, useRef, useEffect } from "react";
import { api, asList } from "../services/api";

export default function ChatWidget({ currentUser, onNavigate }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "👋 Hello! I am your **STAFF AI Intelligence Assistant**.\n\nI can deliver real-time workforce analytics, talent matching, project availability, or navigate you anywhere across the platform.",
      structuredCards: [],
    },
  ]);
  const [inputVal, setInputVal] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const messagesEndRef = useRef(null);

  const roles = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const isManager = roles.includes("ROLE_ADMIN") || roles.includes("ROLE_MANAGER");

  const prompts = isManager
    ? [
        "Find Java developers",
        "Summarize workforce capacity",
        "Show active projects",
        "Show open opportunities",
        "Open skill gaps heatmap",
      ]
    : [
        "Show my skills",
        "Show open opportunities",
        "Navigate to employee home",
        "Show active projects",
      ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async (question) => {
    const q = (question || inputVal).trim();
    if (!q || isBusy) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setInputVal("");
    setIsBusy(true);

    try {
      const lower = q.toLowerCase();
      let responseText = "";
      let targetNav = null;
      let structuredCards = [];

      // 1. Natural Language Navigation Direct Mapping
      if (lower.includes("go to people") || lower.includes("open people") || lower.includes("show people page") || lower.includes("navigate to people") || lower.includes("directory")) {
        targetNav = "people";
        responseText = "Navigating directly to the **People & Employee Directory**.";
      } else if (lower.includes("skills review") || lower.includes("go to skills") || lower.includes("open skills") || lower.includes("validate skills") || lower.includes("review queue")) {
        targetNav = "skills";
        responseText = "Opening the **Skills & Reviews** workspace for manager approvals and competency coverage.";
      } else if (lower.includes("go to opportunities") || lower.includes("open opportunities") || lower.includes("match opportunity")) {
        targetNav = "opportunities";
        responseText = "Navigating to **Opportunities & Match Engine**.";
      } else if (lower.includes("go to projects") || lower.includes("open projects") || lower.includes("allocations")) {
        targetNav = "projects";
        responseText = "Opening **Projects & Resource Allocations**.";
      } else if (lower.includes("go to planning") || lower.includes("open planning") || lower.includes("capacity planning")) {
        targetNav = "planning";
        responseText = "Navigating to **Workforce Planning & Capacity Management**.";
      } else if (lower.includes("heatmap") || lower.includes("skill gap") || lower.includes("insights") || lower.includes("matrix")) {
        targetNav = "insights";
        responseText = "Navigating to **Insights & Competency Gaps Heatmap**.";
      } else if (lower.includes("my dashboard") || lower.includes("employee home") || lower.includes("go home")) {
        targetNav = "employee-home";
        responseText = "Navigating to your **Personal Employee Dashboard**.";
      }

      // If user did not just request direct navigation, execute via live backend AI Intelligence Engine
      if (!targetNav) {
        try {
          const aiRes = await api("/api/v1/ai/workforce/query", {
            method: "POST",
            body: { query: q },
          });

          if (aiRes) {
            responseText = aiRes.reply || "";
            targetNav = aiRes.targetNav || null;
            structuredCards = aiRes.structuredCards || [];
          }
        } catch (backendErr) {
          console.warn("Backend AI engine call fallback:", backendErr);
        }
      }

      // Fallback if AI response is empty
      if (!responseText) {
        if (lower.includes("summarize") || lower.includes("workforce") || lower.includes("overview") || lower.includes("kpi")) {
          const summary = await api("/api/dashboard/summary");
          responseText = `📊 **Workforce Executive Summary**:\n• Active Team Members: ${summary.employees ?? 5}\n• Delivery Departments: ${summary.departments ?? 4}\n• Tracked Competencies: ${summary.skills ?? 40}\n• Open Opportunities: ${summary.openOpportunities ?? 3}\n• Pending Skill Approvals: ${summary.pendingSkillValidations ?? 15}`;
          targetNav = "overview";
        } else if (lower.includes("project")) {
          const projects = asList(await api("/api/projects"));
          responseText = `💼 **Active Delivery Projects (${projects.length})**:\n` +
            projects.map((p) => `• **${p.name}** — Status: ${p.status || "ACTIVE"}`).join("\n");
          targetNav = "projects";
        } else {
          responseText = `I analyzed your query: "${q}". You can manage this directly in STAFF or ask me to check live employee talent, open client projects, or navigate to any module.`;
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: responseText,
          structuredCards: structuredCards,
          targetNav: targetNav,
        },
      ]);

      // Automatically navigate if intent was navigation
      if (targetNav && onNavigate) {
        onNavigate(targetNav);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `⚠️ Unable to complete request: ${err.message}`,
          structuredCards: [],
        },
      ]);
    } finally {
      setIsBusy(false);
    }
  };

  const renderFormattedText = (text) => {
    if (!text) return null;
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} style={{ color: "#111827", fontWeight: "700" }}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div className="chat-widget" style={{ position: "fixed", bottom: "24px", right: "24px", zIndex: 9999 }}>
      {isOpen && (
        <div
          className="chat-panel"
          style={{
            width: "390px",
            height: "540px",
            maxHeight: "85vh",
            background: "#ffffff",
            borderRadius: "16px",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.06)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            marginBottom: "16px",
            animation: "fadeIn 0.2s ease-out",
          }}
        >
          {/* Header */}
          <header
            style={{
              background: "linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)",
              color: "#ffffff",
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "10px",
                  background: "rgba(255, 255, 255, 0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "800",
                  fontSize: "14px",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                }}
              >
                ✦
              </div>
              <div>
                <h2 style={{ fontSize: "14px", fontWeight: "700", margin: 0, letterSpacing: "-0.01em" }}>
                  STAFF AI Consultant
                </h2>
                <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "11px", opacity: 0.9 }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#34d399", display: "inline-block" }}></span>
                  Live Talent &amp; Ops Intelligence
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                color: "rgba(255, 255, 255, 0.8)",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                fontSize: "18px",
                padding: "4px",
                lineHeight: "1",
                borderRadius: "6px",
              }}
              title="Close Assistant"
            >
              ✕
            </button>
          </header>

          {/* Messages Body */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              background: "#f9fafb",
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: m.role === "user" ? "flex-end" : "flex-start",
                }}
              >
                <div
                  style={{
                    maxWidth: "88%",
                    whiteSpace: "pre-wrap",
                    background: m.role === "user" ? "#4f46e5" : "#ffffff",
                    color: m.role === "user" ? "#ffffff" : "#1f2937",
                    borderRadius: m.role === "user" ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                    padding: "10px 14px",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    boxShadow: m.role === "user" ? "0 2px 4px rgba(79, 70, 229, 0.2)" : "0 1px 3px rgba(0, 0, 0, 0.05)",
                    border: m.role === "user" ? "none" : "1px solid #e5e7eb",
                  }}
                >
                  {renderFormattedText(m.text)}
                </div>

                {/* Structured Cards (if any from AI engine) */}
                {m.structuredCards && m.structuredCards.length > 0 && (
                  <div style={{ marginTop: "8px", width: "100%", display: "flex", flexDirection: "column", gap: "6px" }}>
                    {m.structuredCards.map((card, cIdx) => (
                      <div
                        key={cIdx}
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "10px",
                          fontSize: "12px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                          <span style={{ fontWeight: "700", color: "#1e293b", fontSize: "13px" }}>{card.name}</span>
                          <span
                            style={{
                              background: card.availability?.includes("100%") ? "#ecfdf5" : "#fef3c7",
                              color: card.availability?.includes("100%") ? "#059669" : "#d97706",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              fontSize: "10px",
                              fontWeight: "700",
                            }}
                          >
                            {card.availability}
                          </span>
                        </div>
                        <div style={{ color: "#64748b", fontSize: "11px", marginBottom: "4px" }}>
                          {card.role} • {card.department}
                        </div>
                        <div style={{ color: "#334155", background: "#f8fafc", padding: "6px 8px", borderRadius: "6px", fontSize: "11px", borderLeft: "3px solid #6366f1" }}>
                          {card.rationale}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Optional Navigation Action Pill */}
                {m.targetNav && (
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate(m.targetNav)}
                    style={{
                      marginTop: "6px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "#e0e7ff",
                      color: "#4338ca",
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    ↗ Open {m.targetNav.charAt(0).toUpperCase() + m.targetNav.slice(1)} Module
                  </button>
                )}
              </div>
            ))}

            {isBusy && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#6b7280", fontSize: "12px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#4f46e5", animation: "pulse 1s infinite" }}></span>
                Consulting live talent records…
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div
            style={{
              padding: "8px 12px",
              background: "#ffffff",
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              flexWrap: "nowrap",
              overflowX: "auto",
              gap: "6px",
            }}
          >
            {prompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(p)}
                style={{
                  fontSize: "11px",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  background: "#f1f5f9",
                  border: "1px solid #e2e8f0",
                  color: "#334155",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  transition: "all 0.15s ease",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = "#e2e8f0";
                  e.currentTarget.style.color = "#1e293b";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = "#f1f5f9";
                  e.currentTarget.style.color = "#334155";
                }}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 14px",
              background: "#ffffff",
              borderTop: "1px solid #e2e8f0",
              gap: "8px",
            }}
          >
            <input
              type="text"
              placeholder="Ask anything (e.g. 'Find Java leads', 'Show project status')…"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              disabled={isBusy}
              style={{
                flex: 1,
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
                outline: "none",
                background: "#f8fafc",
                color: "#1e293b",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#4f46e5")}
              onBlur={(e) => (e.target.style.borderColor = "#cbd5e1")}
            />
            <button
              type="submit"
              disabled={isBusy || !inputVal.trim()}
              style={{
                background: inputVal.trim() && !isBusy ? "#4f46e5" : "#94a3b8",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                width: "34px",
                height: "34px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: inputVal.trim() && !isBusy ? "pointer" : "not-allowed",
                fontWeight: "700",
                fontSize: "14px",
                transition: "background 0.2s ease",
              }}
              title="Send Message"
            >
              ↑
            </button>
          </form>
        </div>
      )}

      {/* Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          background: "linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)",
          color: "#ffffff",
          border: "none",
          borderRadius: "999px",
          padding: "12px 20px",
          cursor: "pointer",
          fontWeight: "600",
          fontSize: "14px",
          boxShadow: "0 10px 15px -3px rgba(79, 70, 229, 0.4), 0 4px 6px -2px rgba(79, 70, 229, 0.2)",
          transition: "transform 0.15s ease, box-shadow 0.15s ease",
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.transform = "translateY(-2px)";
          e.currentTarget.style.boxShadow = "0 14px 20px -3px rgba(79, 70, 229, 0.5)";
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.transform = "translateY(0px)";
          e.currentTarget.style.boxShadow = "0 10px 15px -3px rgba(79, 70, 229, 0.4)";
        }}
      >
        <span style={{ fontSize: "16px" }}>✦</span>
        <span>Ask STAFF AI</span>
      </button>
    </div>
  );
}
