# Hackathon Lock-In — NövbəRadarı

## Active Challenge
**01 — Növbə dəyişəndə məlumatların itməsi** ("NövbəRadarı")
Problem: when a factory shift changes, critical details (temporary fixes, pending part orders, recurring faults) get lost between the outgoing and incoming operator. NövbəRadarı captures the raw handover note, structures it, cross-checks it against past-shift memory, and refuses to let a recurring/unresolved risk slip through silently.

## Tech Stack (locked)
- **Backend:** Python + FastAPI — CORS enabled, port **5050** (start without `--reload` on Windows; the reloader hits WinError 10013). Vite dev server proxies `/api/*` to it.
- **Frontend:** React + Vite + Tailwind — port **5173**, 100% Azerbaijani UI, high-contrast industrial control-room design (`ui-ux-pro-max` skill).
- **Data / Memory:** readable **JSON + Markdown** files in `data/`:
  - `data/shifts_memory.json` — machine-readable shift memory (source of truth).
  - `data/shifts_memory.md` — human-readable mirror, kept in sync.
  - `data/presets.json` — one-click Azerbaijani demo scenarios.

## Plant Context (demo)
- **Site:** AzPolimer İstehsalat — Xətt №2
- **Machines:** Ekstruder-02, Kəsici Blok-01, Kompressor-03

## 2-Agent Architecture
1. **Agent 1 — Təhvil Hazırlayıcı:** extracts structured items by severity (critical/red, watch/yellow, completed/green), machine IDs, temporary-vs-permanent status; drafts the formal "Növbə Təhvil Aktı".
2. **Agent 2 — Readonly Audit & Risk Radarı:** strictly read-only. Cross-checks `shifts_memory.json` for recurring temporary fixes → auto-creates critical escalation + maintenance ticket with exact citations (e.g. "Növbə #101, #102"). Checks completeness → asks 1–2 Azerbaijani clarifying questions when a temporary fix is missing part/order info.

## Mode
Active LLM mode (`Live LLM` vs `Offline Fallback`) is reported in every `/api/analyze` response so the demo is reliable with or without Wi-Fi / API keys.
