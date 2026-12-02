# Industry 4.0 Hackathon 2026 — Shared Agent Instructions

## 1. Project Overview
- **Product:** **NövbəRadarı** — shift-handover radar that stops information loss between shifts.
- **Challenge:** **01 — Növbə dəyişəndə məlumatların itməsi** (information lost when shifts change).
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
- **Backend:** Python + FastAPI (CORS enabled, port 5050). Start WITHOUT `--reload` on Windows — the reloader triggers WinError 10013.
- **Frontend:** React + Vite + Tailwind (port 5173), 100% Azerbaijani UI.
- **Data / Memory:** Human-readable JSON + Markdown files in `data/` (`shifts_memory.json` + mirror `shifts_memory.md`).
- **AI / Agent:** 2-agent pipeline (Təhvil Hazırlayıcı + Readonly Audit & Risk Radarı). Pluggable LLM via `GEMINI_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`, with a deterministic **offline fallback** so the demo always works.

## 6. API / Data Contracts
- `GET /api/health` → `{ status, mode }` (mode = "Live LLM (...)" | "Offline Fallback").
- `GET /api/presets` → `{ presets: [{ id, label, description, operator_name, shift_name, raw_note }] }`.
- `GET /api/history` → `{ site, machines[], shifts[], metrics: { total_shifts, open_risks, recurring_alerts, recurring_detail } }`.
- `POST /api/analyze` ← `{ raw_note, operator_name, shift_name, clarifications? }` → `{ mode, agent_trace[], needs_clarification, clarifying_questions[{machine,question,chips[]}], priority_cards[{severity,machine,title,detail,status,source_citations[]}], maintenance_tickets[{ticket_id,machine,title,priority,reason,source_citations[],recommended_action,estimated_downtime_risk_azn,estimated_stop_hours}], handover_document_md, audit_status }`.
- `POST /api/transcribe` request `{ audio_base64, mime_type }` returns `{ text, mode: "Gemini STT" }` (plain JSON inline audio; no multipart dependency).
- `POST /api/confirm` ← `{ shift_name, operator_name, operator_out, priority_cards[], maintenance_tickets[], handover_document_md }` → appends to `data/shifts_memory.json` + `.md`.
- `POST /api/reset` → restores the clean 3-shift seed (#101–#103) to `shifts_memory.json` + `.md`; returns `{ status, total_shifts, shifts[], metrics }`. Demo reset.
- **Data files:** `data/shifts_memory.json` (source of truth), `data/shifts_memory.md` (mirror), `data/shifts_memory.seed.json` (clean reset seed), `data/presets.json` (demo scenarios). | `factory_config.site_name` and `factory_config.machines` hold site, ticket codes, hourly downtime risk, and estimated stop hours.

## 7. Current Status
- [x] Sample factory dataset (`data/` — 3 past shifts + 2 demo presets, planted recurring Ekstruder-02 pattern)
- [x] Core AI agent + tools (`backend/` — 2-agent FastAPI pipeline, LLM + offline fallback, all endpoints verified)
- [x] Demo UI + visible agent trace (`frontend/` — React/Vite/Tailwind industrial control-room, builds clean)
- [x] End-to-end 60s demo test (both presets validated: escalation + clarification + clean shift)
- [x] Factory config drives site/machine metadata and hypothetical downtime estimates on maintenance tickets.
