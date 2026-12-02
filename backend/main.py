"""NövbəRadarı — FastAPI app (CORS enabled, port 5050)."""
from __future__ import annotations

import base64
from datetime import date
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from agents import run_pipeline
from llm import GeminiNetworkError, GeminiRequestError, mode_label, transcribe_audio_gemini
from memory import append_shift, load_memory, load_presets, reset_memory, summary_metrics
from models import AnalyzeRequest, AnalyzeResponse, ConfirmRequest

app = FastAPI(title="NövbəRadarı API", version="1.0.0")


class TranscribeRequest(BaseModel):
    audio_base64: str
    mime_type: str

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


@app.post("/api/transcribe")
def transcribe(req: TranscribeRequest) -> dict[str, str]:
    try:
        audio_bytes = base64.b64decode(req.audio_base64, validate=True)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Səs faylının kodlaşdırması yanlışdır.") from None
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Səs yazısı boşdur.")
    if len(audio_bytes) > 14 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Səs yazısı çox böyükdür; daha qısa qeyd yazın.")
    if not req.mime_type.lower().startswith("audio/"):
        raise HTTPException(status_code=415, detail="Səs formatı dəstəklənmir.")
    try:
        text = transcribe_audio_gemini(req.audio_base64, req.mime_type)
    except GeminiRequestError as exc:
        code = 503 if "not configured" in str(exc) else 502
        detail = "Gemini səs xidməti sazlanmayıb." if code == 503 else "Səs mətnə çevrilmədi. Yenidən cəhd edin."
        raise HTTPException(status_code=code, detail=detail) from None
    except GeminiNetworkError:
        raise HTTPException(status_code=502, detail="Gemini səs xidmətinə qoşulmaq mümkün olmadı.") from None
    return {"text": text, "mode": "Gemini STT"}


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
    factory_config = memory.get("factory_config", {})
    configured_machines = factory_config.get("machines", {})
    machine_names = list(configured_machines) if isinstance(configured_machines, dict) else configured_machines
    return {
        "site": factory_config.get("site_name") or memory.get("site"),
        "machines": machine_names or memory.get("machines", []),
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
