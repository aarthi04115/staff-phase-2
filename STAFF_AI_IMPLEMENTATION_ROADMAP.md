# STAFF: COMPLETE ENTERPRISE AI IMPLEMENTATION ROADMAP & ARCHITECTURE SPECIFICATION

**Document ID:** MT-DOS-MOD03-AI-SPEC-2026-11  
**Project:** STAFF – Talent Management / Workforce Intelligence  
**Suite:** Delivery Operations Suite (Module 03)  
**Author:** Senior Enterprise Software Architect, AI/ML Specialist & Technical Lead  
**Classification:** Enterprise Architecture Proposal & Technical Blueprint  

---

## 1. EXECUTIVE OVERVIEW & CURRENT AI BASELINE

### 1.1 Verified Current Baseline
- **Current State:** **ZERO AI INTEGRATION IN CODEBASE**.
  - No dependencies for Anthropic Claude SDK, OpenAI API, Spring AI, LangChain4j, or HuggingFace exist in `pom.xml`.
  - Matching engine (`OpportunityService.java`), capacity planning (`ForecastService.java`), and gap calculations (`v_skill_gap` view) operate purely on **deterministic integer heuristics and SQL queries**.
- **Objective:** Transform STAFF into an **Enterprise AI-Assisted Talent Intelligence and Workforce Planning Platform**.
- **Core Design Tenet:** **Hybrid Governance**. Deterministic business logic enforces hard constraints (payroll, contracts, validated qualifications, human-in-the-loop approval), while Generative AI and Machine Learning provide semantic extraction, intelligent recommendation, career path reasoning, and natural language interfaces.

---

## 2. THE 8 ENTERPRISE AI CAPABILITIES

```mermaid
flowchart LR
    F1[1. Intelligent Skill Extraction] --> F2[2. Semantic Skill Normalization]
    F2 --> F3[3. Hybrid Opportunity Matching]
    F3 --> F4[4. Explainable Skill Gap Rationale]
    F4 --> F5[5. Personalized Learning Paths]
    F3 --> F6[6. ML Capacity & Demand Forecasting]
    F1 --> F7[7. NL Workforce Search]
    F6 --> F8[8. Scenario Resource Optimization]
```

---

### FEATURE 1: Intelligent Resume & Experience Skill Extraction

#### Purpose & Problem Solved
Manual skill profile creation leads to stale data and employee frustration. This capability ingests unstructured resumes (PDF, DOCX), project completion summaries, and client feedback to automatically extract technical competencies and map them directly into MarvelTech's 40-skill canonical taxonomy.

#### Technical Architecture & Pipeline
1. **Document Ingestion:** React frontend sends multipart binary file to `POST /api/v1/ai/skills/extract`.
2. **Text Extraction:** Spring Boot parses document via **Apache Tika 2.9 / PDFBox**.
3. **PII Masking & Sanitization:** Regex & Named Entity Recognition (NER) strips National ID numbers, home addresses, phone numbers, and compensation before external transmission.
4. **LLM Extraction Engine:** Formatted payload dispatched to **Anthropic Claude 3.5 Sonnet** using **Tool Calling (Structured Outputs)**.
5. **Taxonomy Normalization:** Extracted tokens mapped against the `skills` table (ID, Category, Name).
6. **Persistence & Human-in-the-Loop:** Extracted records saved into `employee_skills` with `is_validated = false`, `validation_status = 'PENDING'`, and tagged with a confidence score (0.0 to 1.0).

#### LLM System Prompt & Schema
```text
System: You are an expert Technical Talent Auditor for MarvelTech. Analyze the candidate's resume text and extract technical skills. For every skill, determine estimated proficiency (1=Novice, 2=Intermediate, 3=Advanced, 4=Proficient, 5=Expert) and cite exact sentence evidence from the text. Map skills to canonical taxonomy where applicable.
```

#### Structured JSON Output Contract
```json
{
  "employeeId": 1,
  "extractedSkills": [
    {
      "rawSkillText": "Built microservices using Spring Boot and JPA",
      "canonicalSkillId": 2,
      "canonicalSkillName": "Spring Boot",
      "category": "Backend Engineering",
      "suggestedLevel": 3,
      "confidenceScore": 0.94,
      "evidenceQuote": "Architected 12 Spring Boot microservices handling 5,000 req/sec over 3 years."
    },
    {
      "rawSkillText": "Amazon Web Services (EC2, S3, RDS)",
      "canonicalSkillId": 22,
      "canonicalSkillName": "AWS",
      "category": "Cloud & DevOps",
      "suggestedLevel": 2,
      "confidenceScore": 0.88,
      "evidenceQuote": "Managed infrastructure provisioning on AWS EC2 and RDS instances."
    }
  ]
}
```

---

### FEATURE 2: Semantic Skill Matching & Vector Embeddings

#### Purpose & Problem Solved
Strict string matching fails when project demands differ in wording (e.g., project requires *"FastAPI & Async Microservices"*, while candidate profile states *"Python, Flask & AsyncIO"*).

#### Methodology & Mathematical Formulation
1. **Embedding Generation:** Compute high-density vector embeddings (1536-dim via `text-embedding-3-small` or 384-dim via local HuggingFace `all-MiniLM-L6-v2`) for all 40 canonical skills and incoming project requirements.
2. **Cosine Similarity Computation:**
   $$\text{CosineSimilarity}(\vec{A}, \vec{B}) = \frac{\vec{A} \cdot \vec{B}}{\|\vec{A}\| \|\vec{B}\|} = \frac{\sum_{i=1}^n A_i B_i}{\sqrt{\sum_{i=1}^n A_i^2} \sqrt{\sum_{i=1}^n B_i^2}}$$
3. **Similarity Threshold Rules:**
   - $\text{CosineSimilarity} \ge 0.85$: Direct Equivalence (Full Match).
   - $0.70 \le \text{CosineSimilarity} < 0.85$: Adjacent/Transferable Competency (Partial Weight: 70%).
   - $\text{CosineSimilarity} < 0.70$: Distinct Competency (Zero Weight).

---

### FEATURE 3: Hybrid Intelligent Opportunity Matching Engine

#### Mathematical Scoring Framework
The engine combines **Deterministic Hard Constraints** ($S_{\text{det}}$), **Semantic Competency Overlap** ($S_{\text{sem}}$), and **Resource Availability** ($A_{\text{avail}}$):

$$\text{TotalFitScore} = (w_1 \times S_{\text{det}}) + (w_2 \times S_{\text{sem}}) + (w_3 \times A_{\text{avail}})$$

Where weights satisfy: $w_1 + w_2 + w_3 = 1.0$ (Default: $w_1 = 0.50$, $w_2 = 0.30$, $w_3 = 0.20$).

#### Sub-Component Definitions:
1. **Deterministic Component ($S_{\text{det}}$):** Verified integer ratio:
   $$S_{\text{det}} = \frac{\sum_{i=1}^m \left( W_i \times \frac{\min(C_i, R_i)}{R_i} \right)}{\sum_{i=1}^m W_i} \times 100$$
   *(Where $W_i$ is requirement weight, $C_i$ is validated candidate score, and $R_i$ is required benchmark level).*
2. **Semantic Component ($S_{\text{sem}}$):** Adjacent skill transferability score:
   $$S_{\text{sem}} = \frac{1}{m} \sum_{i=1}^m \max_{j \in \text{CandidateSkills}} \left( \text{CosineSimilarity}(\vec{S}_{\text{req}, i}, \vec{S}_{\text{cand}, j}) \times \frac{C_j}{5.0} \right) \times 100$$
3. **Availability Factor ($A_{\text{avail}}$):** Computed directly from the `allocations` table:
   $$A_{\text{avail}} = \max\left(0, 100 - \sum \text{ActiveAllocationPercent}\right)$$

---

### FEATURE 4: Explainable AI Skill Gap Analysis

#### Purpose & Value
Black-box AI recommendations reduce trust from project leads. Every candidate recommendation produces an **Explainability Rationale Card**.

#### Architecture & Output Example
The Spring Boot backend aggregates the candidate's verified skills, calculates mathematical scores, and passes the structured summary to Claude 3.5 Sonnet to synthesize a professional, auditable narrative:

```json
{
  "candidateId": 1,
  "candidateName": "Aarav Sharma",
  "opportunityTitle": "Fintech Cloud Modernization Lead",
  "totalFitScore": 86.5,
  "suitabilityVerdict": "HIGHLY RECOMMENDED",
  "matchBreakdown": {
    "deterministicSkillScore": 90.0,
    "semanticAdjacentScore": 82.5,
    "availabilityScore": 85.0
  },
  "executiveRationale": "Aarav is strongly suited for this lead role due to validated Level 4 Spring Boot proficiency and Level 3 Architecture credentials. While his direct Kubernetes rating is Level 1, his verified Docker and CI/CD mastery (adjacent similarity: 0.84) allows rapid onboarding within 2 weeks.",
  "unresolvedGaps": [
    {
      "skill": "Kubernetes",
      "requiredLevel": "Level 3 (Advanced)",
      "currentLevel": "Level 1 (Novice)",
      "deficitSeverity": "MODERATE",
      "mitigationStrategy": "Complete internal Module: 'Kubernetes for Enterprise Production' (15 hours) prior to sprint kickoff."
    }
  ]
}
```

---

### FEATURE 5: AI-Driven Personalized Learning & Upskilling Pathways

#### Purpose & Workflow
When the system identifies skill gaps across client projects or quarterly promotions, it dynamically structures an individualized training roadmap.
1. **Inputs:** `v_skill_gap` records for `employee_id` + Target Project Requirements.
2. **Catalog Matching:** Queries `training_courses` and `course_skills` tables.
3. **AI Curriculum Sequencing:** Orders learning modules logically (Foundational -> Advanced -> Hands-on Assessment).
4. **Outcome:** Generates a structured personal learning plan populated into `development_plans` and `development_goals`.

---

### FEATURE 6: Predictive Demand & Workforce Capacity Forecasting

#### Comparison of Methodologies

| Dimension | Deterministic Snapshots (Current) | Generative LLM Prediction | Machine Learning (Proposed) |
|---|---|---|---|
| **Mechanism** | SQL `SUM(allocation_percent)` | Text generation prompt | Time-series regression (XGBoost / LightGBM) |
| **Accuracy** | Accurate for present day only | Low (prone to hallucinations on math) | High (learns seasonal trends & sales close rates) |
| **Data Inputs** | Active `allocations` records | Summary text | Historical project roll-offs, CRM pipeline, bench hours |
| **Best Application** | Operational snapshot today | Strategic narrative writing | 3-to-12 month hiring and upskilling forecasting |

#### Recommended Hybrid ML Architecture
- **Stage 1 (Numerical Prediction):** Python microservice or Java Weka/Tribuo ML pipeline utilizing **XGBoost Regressor** trained on 24 months of project allocation data to forecast required Full-Time Equivalents (FTEs) per department.
- **Stage 2 (Narrative Synthesis):** Numerical forecast outputs are provided to Claude 3.5 Sonnet to generate executive commentary and talent acquisition advisory briefs for senior delivery directors.

---

### FEATURE 7: Natural Language Workforce Search with Safe SQL Translation

#### Architecture & Strict Guardrails
To prevent SQL injection, model hallucinations, and unauthorized table access, the LLM is **NEVER given direct database execution access**.

```mermaid
sequenceDiagram
    autonumber
    actor Mgr as Resource Manager
    participant UI as Search Interface
    participant Ctrl as AISearchController
    participant LLM as Claude 3.5 API
    participant Spec as EmployeeSpecificationBuilder
    participant Repo as EmployeeRepository
    participant DB as MySQL Database

    Mgr->>UI: "Find 2 available Java leads with at least Level 3 Spring Boot"
    UI->>Ctrl: POST /api/v1/ai/workforce/search { query: "..." }
    Ctrl->>LLM: Formatted Prompt with Strict JSON Schema
    LLM-->>Ctrl: Typed Filter DTO (Zero SQL)
    Ctrl->>Spec: Validate & Construct Criteria Query
    Spec->>Repo: findAll(Specification, Pageable)
    Repo->>DB: Parameterized PreparedStatement (SELECT ... LIMIT 2)
    DB-->>Repo: 2 Employee Records
    Repo-->>Ctrl: Entity Results
    Ctrl-->>UI: Safe, Verified Talent Cards
```

#### Intermediate JSON Query Contract (Validated by Spring Validation)
```json
{
  "skills": [
    { "skillName": "Java", "minLevel": 4 },
    { "skillName": "Spring Boot", "minLevel": 3 }
  ],
  "minAvailabilityPercent": 50,
  "departmentId": null,
  "maxResults": 5,
  "sortBy": "fitScore"
}
```

---

### FEATURE 8: Scenario-Based Resource Planning & Allocation Optimization

#### Purpose & Capabilities
Enables leadership to run "What-If" operational simulations:
- *"What is our bench impact if Project Titan (demanding 8 Cloud Engineers) signs next month?"*
- Calculates resource deficits, cross-training costs, and overtime risks.
- Proposes candidate re-allocations using an optimization solver (**OptaPlanner / Timefold**) subject to human approval.

---

## 3. PROPOSED AI TECHNICAL ARCHITECTURE & ORCHESTRATION

```mermaid
flowchart TD
    subgraph Client [Presentation Layer - React 19]
        UI[User Interface / Dashboards]
        NL_BAR[Natural Language Search & Prompt Bar]
    end

    subgraph Gateway [API Gateway & Security Layer]
        CORS[CORS & Rate Limiter (Bucket4j)]
        AUTH[Spring Security Filter (OAuth2 / JWT)]
        PII[PII Redaction & Sanitization Interceptor]
    end

    subgraph Service_Layer [Spring Boot 4.1 Business Core]
        AI_ORCH[AI Orchestration Service]
        CIRCUIT[Resilience4j Circuit Breaker & Retry]
        CACHE[(Redis Semantic Response Cache)]
        DETERM[Deterministic Rule & Allocation Engine]
    end

    subgraph External_AI [External AI Providers]
        ANTHROPIC[Anthropic Claude 3.5 Sonnet]
        EMB_SVC[Text Embedding Model (OpenAI / Local)]
    end

    subgraph Persistence [Database Layer - MySQL 8]
        MYSQL[(MySQL Database - staff_demo_db)]
        VEC_STORE[(pgvector / Vector Search Extension)]
    end

    UI --> AUTH
    NL_BAR --> AUTH
    AUTH --> CORS
    CORS --> PII
    PII --> AI_ORCH
    AI_ORCH --> CACHE
    AI_ORCH --> CIRCUIT
    CIRCUIT --> ANTHROPIC
    CIRCUIT --> EMB_SVC
    AI_ORCH --> DETERM
    DETERM --> MYSQL
    EMB_SVC --> VEC_STORE
    AI_ORCH --> UI
```

---

## 4. PROPOSED REST API DESIGN (NEW AI SPECIFICATIONS)

All proposed endpoints adhere to standard REST semantics, versioned under `/api/v1/ai/**`.

### Endpoint 1: Extract Skills from Document
- **Method:** `POST /api/v1/ai/skills/extract`
- **Auth:** `ROLE_ADMIN`, `ROLE_MANAGER`, `ROLE_EMPLOYEE`
- **Request:** `multipart/form-data` (file: `resume.pdf`, employeeId: `1`)
- **Status:** `200 OK` (Synchronous with 8-second SLA timeout).

### Endpoint 2: Natural Language Workforce Query
- **Method:** `POST /api/v1/ai/workforce/query`
- **Auth:** `ROLE_ADMIN`, `ROLE_MANAGER`
- **Request Body:**
  ```json
  {
    "query": "Find senior DevOps engineers available immediately",
    "departmentFilter": 3,
    "maxResults": 10
  }
  ```
- **Response Body:**
  ```json
  {
    "parsedIntent": {
      "requiredSkills": ["Kubernetes", "CI/CD"],
      "targetLevel": 3,
      "availabilityRequired": 100
    },
    "matchedCount": 1,
    "candidates": [
      {
        "employeeId": 3,
        "name": "Rohan Mehta",
        "currentRole": "DevOps Engineer",
        "matchScore": 92.0,
        "availabilityPercent": 100
      }
    ]
  }
  ```

### Endpoint 3: Opportunity Fit Rationale & Explainability
- **Method:** `GET /api/v1/ai/opportunities/{opportunityId}/candidates/{employeeId}/rationale`
- **Auth:** `ROLE_ADMIN`, `ROLE_MANAGER`
- **Response:** Detailed JSON matching card including breakdown, narrative, and training recommendations.

### Endpoint 4: AI Skill Gap Upskilling Pathway
- **Method:** `POST /api/v1/ai/employees/{id}/learning-pathway`
- **Auth:** `ROLE_ADMIN`, `ROLE_MANAGER`, `ROLE_EMPLOYEE`
- **Request Body:** `{ "targetJobTitleId": 2 }`
- **Response:** Sequential array of recommended courses, estimated hours, and certification targets.

---

## 5. ENTERPRISE GOVERNANCE, SECURITY & COST OPTIMIZATION

1. **PII & Data Privacy Protection:**
   - Client and employee personal identifying numbers are scrubbed before sending prompts over external internet gateways.
   - Zero retention agreement: Ensure enterprise API terms with Anthropic prohibit training on customer prompt data.
2. **Resilience & Fallback Mechanism:**
   - Implemented via **Resilience4j Circuit Breaker**. If Claude API latency exceeds 5,000ms or returns HTTP 429/500, the system falls back immediately to the existing deterministic heuristic in `OpportunityService.java`. The UI continues operating smoothly without throwing exceptions.
3. **Cost Optimization & Caching:**
   - **Semantic Caching:** Cache identical prompt/query responses in Redis with a 24-hour TTL.
   - Token budgeting: Restrict prompt contexts by summarizing employee histories before transmission, maintaining average inference cost under \$0.01 per matching query.
4. **Audit Trail & Observability:**
   - Store every AI-generated suggestion, confidence score, and timestamp in a new audit table (`ai_inference_audit_logs`).
   - Track prompt token consumption, latency, and model version (`claude-3-5-sonnet-20241022`).

---

## 6. PHASED 4-SPRINT IMPLEMENTATION ROADMAP

```text
SPRINT 1: Resume Extraction & Taxonomy Mapping (Foundation)
├── Add Apache Tika 2.9 to pom.xml for PDF/Word parsing
├── Implement Claude 3.5 Sonnet Tool Calling client in Spring Boot
├── Create Resume Upload UI Modal in React People View
└── Hook extraction output to existing pending validation queue

SPRINT 2: Semantic Skill Search & Embeddings
├── Generate vector embeddings for 40 canonical skills
├── Implement Cosine Similarity utility in Java
├── Upgrade OpportunityService.java to Hybrid Scoring formula
└── Add Explainable Rationale Cards to Opportunities UI

SPRINT 3: Natural Language Workforce Assistant
├── Implement /api/v1/ai/workforce/query endpoint
├── Build safe prompt-to-JSON filter parser (Zero direct SQL)
├── Connect frontend ChatWidget.jsx to live AI query endpoint
└── Add Resilience4j circuit breakers and fallback handlers

SPRINT 4: Predictive Forecasting & Optimization
├── Train XGBoost regression model on historical allocation records
├── Implement 6-month headcount shortage alert engine
├── Add What-If Scenario simulation tab to Planning View
└── Finalize enterprise PII audit and load testing
```
