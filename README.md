# 📡 NövbəRadarı — Challenge 01

Shift-handover radar that stops information loss between factory shifts. A visible
**2-agent pipeline** structures the outgoing operator's raw note, cross-checks it
against past-shift memory, auto-escalates recurring temporary fixes, and asks a
clarifying question when a detail is missing — then the incoming operator signs off.

- **Site:** AzPolimer İstehsalat — Xətt №2 · **Machines:** Ekstruder-02, Kəsici Blok-01, Kompressor-03
- **Stack:** FastAPI (5050) · React + Vite + Tailwind (5173, proxies `/api`→5050) · readable JSON+MD memory in `data/`
- **LLM:** Gemini / OpenAI / Anthropic via `backend/.env`, with a deterministic **Offline Fallback** so the demo always works.

## Run locally (two terminals)

**Backend** (from repo root):
```bash
backend/.venv/Scripts/python -m uvicorn main:app --app-dir backend --port 5050
```
> ⚠️ On Windows do **not** add `--reload` — uvicorn's reloader triggers `WinError 10013`
> (socket access forbidden). Run without it; restart manually after backend edits.

**Frontend** (from repo root):
```bash
npm --prefix frontend run dev
```

Then open **http://localhost:5173** (Vite proxies `/api/*` to the backend on 5050).

### First-time setup
```bash
# Backend deps (prebuilt wheels, no compiler needed)
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install --only-binary=:all: -r backend/requirements.txt
# Frontend deps
npm --prefix frontend install
```

## 60-second demo
1. Click **⚡ Əsas Demo Ssenarisi** → **Analiz Et**.
2. Watch the Agent Trace: Hazırlayıcı → Readonly Audit & Risk Radarı inspecting `shifts_memory.json`.
3. Ekstruder-02 → 🔴 **Kritik Eskalasiya** with citations *Növbə #101, #102* + auto maintenance ticket **MT-EKS02**.
4. Kəsici Blok-01 → **Aydınlaşdırma** gate; pick a chip → report locks.
5. Enter incoming operator → **Növbəni Qəbul Edirəm** → shift is written to memory (watch the history panel update).
6. Click **✅ Normal Növbə** to show a clean shift (no escalation, 1 yellow watch).
