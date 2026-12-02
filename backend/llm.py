"""Pluggable LLM layer.

Detects an available provider from env (Gemini / OpenAI / Anthropic). When a key
is present it is used to polish the formal handover narrative; the structured
analysis + escalation logic stays deterministic so the demo is reliable even in
Offline Fallback mode (no key, or Wi-Fi drops mid-demo).
"""
from __future__ import annotations

import os
from typing import Optional

try:  # optional dependency
    from dotenv import load_dotenv

    load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
except Exception:  # pragma: no cover - dotenv is optional
    pass


def active_provider() -> Optional[tuple[str, str]]:
    """Return (provider_name, env_key) for the first configured provider, else None."""
    if os.getenv("GEMINI_API_KEY"):
        return ("Gemini", "GEMINI_API_KEY")
    if os.getenv("OPENAI_API_KEY"):
        return ("OpenAI", "OPENAI_API_KEY")
    if os.getenv("ANTHROPIC_API_KEY"):
        return ("Anthropic", "ANTHROPIC_API_KEY")
    return None


def mode_label() -> str:
    provider = active_provider()
    return f"Live LLM ({provider[0]})" if provider else "Offline Fallback"


def polish_handover(draft_md: str, context: str) -> Optional[str]:
    """Best-effort: ask the configured LLM to tighten the Azerbaijani handover act.

    Returns None on any failure so the caller keeps the deterministic draft.
    Network/SDK errors never break the pipeline.
    """
    provider = active_provider()
    if not provider:
        return None
    name, _ = provider
    prompt = (
        "Sən zavod növbə təhvili üçün rəsmi sənəd redaktorusan. Aşağıdakı "
        "'Növbə Təhvil Aktı'nı Azərbaycan dilində, qısa, aydın və peşəkar "
        "saxla. Faktları DƏYİŞMƏ, yeni məlumat ƏLAVƏ ETMƏ, yalnız dili "
        "səlisləşdir. Markdown formatını qoru.\n\n"
        f"Kontekst: {context}\n\n--- AKT ---\n{draft_md}"
    )
    try:
        if name == "Gemini":
            return _gemini(prompt)
        if name == "OpenAI":
            return _openai(prompt)
        if name == "Anthropic":
            return _anthropic(prompt)
    except Exception:
        return None
    return None


def _gemini(prompt: str) -> Optional[str]:
    import google.generativeai as genai  # type: ignore

    genai.configure(api_key=os.environ["GEMINI_API_KEY"])
    model = genai.GenerativeModel("gemini-1.5-flash")
    resp = model.generate_content(prompt)
    return (resp.text or "").strip() or None


def _openai(prompt: str) -> Optional[str]:
    from openai import OpenAI  # type: ignore

    client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
    resp = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
    )
    return (resp.choices[0].message.content or "").strip() or None


def _anthropic(prompt: str) -> Optional[str]:
    import anthropic  # type: ignore

    client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
    resp = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=1200,
        messages=[{"role": "user", "content": prompt}],
    )
    return "".join(getattr(b, "text", "") for b in resp.content).strip() or None
