# 08 PENDING WORK & FUTURE DEVELOPMENT ROADMAP

This document outlines the strategic enhancements planned for Phase 2 of the STAFF platform. Use this during the presentation to demonstrate your architectural vision and understanding of enterprise scalability.

---

## 1. High-Priority Near-Term Enhancements (Phase 2A)

1. **Enterprise Identity & Single Sign-On (SSO)**
   - *Current State:* Development environment utilizes Spring Security with in-memory users (`admin`, `manager`, `employee`). Database schema tables (`users`, `user_roles`) are already created.
   - *Next Step:* Integrate OAuth2 / OpenID Connect (OIDC) with corporate identity providers (such as Okta, Azure Active Directory, or Google Workspace) and LDAP synchronization.

2. **Automated Notification Triggers (Email / Slack / Teams)**
   - *Current State:* Skill ratings enter a pending validation state displayed on the manager dashboard.
   - *Next Step:* Hook asynchronous event listeners (`@Async`, Spring Application Events) to dispatch immediate Slack/Email alerts to resource managers when an employee submits a new skill rating or completes an assessment.

3. **Employee Education UI Enhancements**
   - *Current State:* Full backend CRUD API exists at `/api/employees/{id}/education`.
   - *Next Step:* Add a dedicated "Academic Qualifications" tab inside the employee profile modal on the React frontend to allow direct in-app degree entry.

---

## 2. Advanced Algorithmic Enhancements (Phase 2B)

1. **AI-Powered Semantic Skill Matching & Resume Ingestion**
   - *Current State:* Opportunity matching uses a deterministic weighted heuristic comparing integer proficiency levels.
   - *Next Step:* Integrate semantic vector search (e.g., Spring AI / pgvector or external embeddings) to parse unstructured employee resumes, automatically suggesting relevant skills and evaluating fuzzy matching against client job descriptions.

2. **Automated Re-Allocation Recommendation Engine**
   - *Current State:* Managers manually review candidate lists and create allocations.
   - *Next Step:* Introduce an optimization solver (e.g., OptaPlanner) that suggests the optimal allocation of the entire talent pool across multiple overlapping projects to maximize billable margin while minimizing bench time.

3. **Predictive Attrition & Upskilling Pathway Forecasting**
   - *Current State:* Capacity planning forecasts headcount based on scheduled project end dates.
   - *Next Step:* Implement predictive analytics modeling historical project turnover and suggesting individualized learning pathways to close forecasted department-wide skill gaps.

---

## 3. Recommended Development & Deployment Sequence

```text
Sprint 1: Education UI Integration + Automated Email Notifications
    │
    ▼
Sprint 2: Enterprise OAuth2 / Azure AD Single Sign-On Integration
    │
    ▼
Sprint 3: High-Volume Benchmark Import (300k Employee Dataset Ingestion)
    │
    ▼
Sprint 4: AI Resume Parsing & Advanced Vector Matching Engine
```
