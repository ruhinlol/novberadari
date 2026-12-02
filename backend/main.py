"""NövbəRadarı — FastAPI app (CORS enabled, port 5050)."""
from __future__ import annotations

from datetime import date
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from agents import run_pipeline
from llm import mode_label
from memory import append_shift, load_memory, load_presets, reset_memory, summary_metrics
from models import AnalyzeRequest, AnalyzeResponse, ConfirmRequest

app = FastAPI(title="NövbəRadarı API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "mode": mode_label()}


@app.get("/api/presets")
def presets() -> dict[str, Any]:
    return load_presets()


@app.post("/api/reset")
def reset() -> dict[str, Any]:
    """Demo reset — restore the clean 3 initial shifts (#101-#103)."""
    memory = reset_memory()
    return {
        "status": "reset",
        "total_shifts": len(memory.get("shifts", [])),
        "shifts": [s["shift_name"] for s in memory.get("shifts", [])],
        "metrics": summary_metrics(memory),
    }


@app.get("/api/history")
def history() -> dict[str, Any]:
    memory = load_memory()
    return {
        "site": memory.get("site"),
        "machines": memory.get("machines", []),
        "shifts": memory.get("shifts", []),
        "metrics": summary_metrics(memory),
    }


@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest) -> Any:
    return run_pipeline(
        raw_note=req.raw_note,
        operator_name=req.operator_name,
        shift_name=req.shift_name,
        clarifications=req.clarifications,
    )


@app.post("/api/confirm")
def confirm(req: ConfirmRequest) -> dict[str, Any]:
    """Human-in-the-loop sign-off → persist to JSON + Markdown memory."""
    memory = load_memory()
    next_id = max((s.get("shift_id", 100) for s in memory.get("shifts", [])), default=100) + 1
    items = []
    for card in req.priority_cards:
        items.append({
            "machine": card.get("machine"),
            "severity": card.get("severity"),
            "status": card.get("status"),
            "title": card.get("title"),
            "detail": card.get("detail"),
            "part": None,
            "part_ordered": False,
        })
    shift = {
        "shift_id": next_id,
        "shift_name": req.shift_name or f"Növbə #{next_id}",
        "date": date.today().isoformat(),
        "operator_out": req.operator_out,
        "operator_in": req.operator_name,
        "items": items,
        "maintenance_tickets": req.maintenance_tickets,
        "confirmed_by": req.operator_name,
    }
    updated = append_shift(shift)
    return {
        "status": "confirmed",
        "shift_name": shift["shift_name"],
        "total_shifts": len(updated.get("shifts", [])),
        "metrics": summary_metrics(updated),
    }
