# Industry 4.0 Hackathon 2026 — Shared Agent Instructions

## 1. Project Overview
- **Challenge:** [TODO: 01 Növbə təhvili / 05 KPI anomaliya]
- **Goal:** Build a working 1-day MVP with a real AI agent workflow (not a generic chatbot).
- **UI Language:** All user-facing UI labels, buttons, sample factory data, and agent outputs MUST be in **Azerbaijani**.

## 2. Mandatory Demo & Product Rules
- **4-Step Demo Flow:** The UI must clearly show `Input -> Agent Steps (visible reasoning/tools) -> Structured Output -> Action/Impact`.
- **Trust & Evidence:** Every AI claim/output must cite the exact source record/line it used and include a **Human-in-the-Loop** approve/edit step.
- **No Overengineering:** Prioritize a reliable, bug-free 60-second live demo over complex auth, ERP integrations, or unused features.
- **Up-to-date Docs:** Whenever writing or debugging code with external libraries/APIs (FastAPI, React, Tailwind, LLM SDKs, etc.), automatically use the context7 MCP to check up-to-date documentation before guessing APIs.

## 3. UI / UX Rules
- Always use the installed **`ui-ux-pro-max`** skill for all UI/UX, layout, color palette, and component decisions.
- Design for projector visibility (high-contrast, clean industrial dashboard look, readable numbers, zero text clutter).

## 4. Multi-Agent Coordination & Mandatory Sync
- **Before ANY edit** (Orca workers, Cursor, Codex, Antigravity):
  1. Read `AGENTS.md` (check `Current Status` + `API / Data Contracts`).
  2. Run `git status` and `git log -n 5 --oneline`.
  3. Read `HANDOFF.md`.
  4. Never overwrite uncommitted edits without checking `git diff`.
- **Folder Ownership:** Do NOT edit files outside your assigned folder unless explicitly asked:
  - `backend/` — Agent logic, tools, API endpoints
  - `frontend/` — UI components, charts, demo views
  - `data/` — Sample Azerbaijani factory datasets & scenarios
- **After ANY change:**
  - Append 1 short line to `HANDOFF.md` using the format: `[Time | Agent] What changed | Files | Next notes`
  - Update `Current Status` and add any new endpoint/schema under `API / Data Contracts` in 2-3 bullet points when applicable.

## 5. Tech Stack
- **Backend:** [TODO: e.g., Python + FastAPI]
- **Frontend:** [TODO: e.g., React + Vite + Tailwind]
- **AI / Agent:** [TODO: e.g., OpenAI / Gemini API]

## 6. API / Data Contracts
- *(Agents: list active endpoints, request/response shapes, and sample data filenames here)*

## 7. Current Status
- [ ] Sample factory dataset (`data/`)
- [ ] Core AI agent + tools (`backend/`)
- [ ] Demo UI + visible agent trace (`frontend/`)
- [ ] End-to-end 60s demo test
