"""Pydantic schemas — the API contract shared with the frontend."""
from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import BaseModel, Field

Severity = Literal["red", "yellow", "green"]


class AnalyzeRequest(BaseModel):
    raw_note: str
    operator_name: str = ""
    shift_name: str = ""
    # machine -> operator's answer to a clarifying question (optional 2nd pass)
    clarifications: Optional[dict[str, str]] = None


class ConfirmRequest(BaseModel):
    shift_name: str
    operator_name: str  # incoming operator who signs off
    operator_out: str = ""
    priority_cards: list[dict[str, Any]] = Field(default_factory=list)
    maintenance_tickets: list[dict[str, Any]] = Field(default_factory=list)
    handover_document_md: str = ""


class TraceStep(BaseModel):
    step: int
    agent: str
    action: str
    tool: str          # tool or file inspected
    finding: str


class PriorityCard(BaseModel):
    severity: Severity
    machine: str
    title: str
    detail: str
    status: str
    source_citations: list[str] = Field(default_factory=list)


class ClarifyingQuestion(BaseModel):
    machine: str
    question: str
    chips: list[str] = Field(default_factory=list)


class MaintenanceTicket(BaseModel):
    ticket_id: str
    machine: str
    title: str
    priority: str
    reason: str
    source_citations: list[str] = Field(default_factory=list)
    recommended_action: str
    estimated_downtime_risk_azn: int = 0
    estimated_stop_hours: float = 0


class AnalyzeResponse(BaseModel):
    mode: str                      # "Live LLM (...)" | "Offline Fallback"
    agent_trace: list[TraceStep]
    needs_clarification: bool
    clarifying_questions: list[ClarifyingQuestion]
    priority_cards: list[PriorityCard]
    maintenance_tickets: list[MaintenanceTicket]
    handover_document_md: str
    audit_status: str              # "pass" | "needs_clarification" | "escalated"
