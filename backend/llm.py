"""LLM provider helpers and Gemini structured-output client.

Gemini is called through its documented GenerateContent REST API so the backend
does not depend on the legacy ``google.generativeai`` SDK. Secrets are sent in
the request header and are never included in log messages.
"""
from __future__ import annotations

import json
import logging
import os
import time
import urllib.error
import urllib.request
from typing import Any, Optional

try:
    from dotenv import load_dotenv

    load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
except Exception:  # dotenv remains optional
    pass

logger = logging.getLogger("novberadari.llm")
GEMINI_MODEL = "gemini-2.5-flash"
GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    f"{GEMINI_MODEL}:generateContent"
)
LOCAL_LLM_URL = os.getenv("LOCAL_LLM_URL", "").rstrip("/")
LOCAL_LLM_MODEL = os.getenv("LOCAL_LLM_MODEL", "qwen2.5:7b")


class GeminiNetworkError(RuntimeError):
    """Gemini could not be reached or returned a transient service failure."""


class GeminiRequestError(RuntimeError):
    """Gemini rejected a configured request; do not silently switch providers."""


class LocalLLMError(RuntimeError):
    """The configured OpenAI-compatible on-premise model failed."""


def active_provider() -> Optional[tuple[str, str]]:
    """Return (provider name, environment variable name), never the secret."""
    if LOCAL_LLM_URL:
        return ("Lokal On-Premise", "LOCAL_LLM_URL")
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


def gemini_json(
    system_instruction: str,
    prompt: str,
    schema: dict[str, Any],
    *,
    max_output_tokens: int = 4096,
) -> dict[str, Any]:
    """Generate one schema-constrained JSON object using Gemini 2.5 Flash."""
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise GeminiNetworkError("GEMINI_API_KEY is not configured")

    body = {
        "systemInstruction": {"parts": [{"text": system_instruction}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "responseJsonSchema": schema,
            "thinkingConfig": {"thinkingBudget": 0},
            "temperature": 0.1,
            "maxOutputTokens": max_output_tokens,
            "candidateCount": 1,
        },
    }
    body_bytes = json.dumps(body, ensure_ascii=False).encode("utf-8")
    payload: dict[str, Any] | None = None
    for attempt in range(2):
        request = urllib.request.Request(
            GEMINI_URL,
            data=body_bytes,
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": key,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=35) as response:
                payload = json.loads(response.read().decode("utf-8"))
            break
        except urllib.error.HTTPError as exc:
            # API error payloads contain provider diagnostics, but never echo the
            # authorization header. Redact defensively before writing the reason.
            raw = exc.read().decode("utf-8", errors="replace")
            try:
                data = json.loads(raw)
                message = data.get("error", {}).get("message", "").strip()
                status = data.get("error", {}).get("status", "").strip()
            except (ValueError, AttributeError):
                message, status = "", ""
            reason = "; ".join(part for part in (status, message) if part)
            reason = (reason or "Gemini returned an HTTP error").replace(key, "[REDACTED]")
            logger.error("Gemini structured request failed (HTTP %s): %s", exc.code, reason)
            if exc.code in (408, 429, 500, 502, 503, 504):
                if attempt == 0:
                    time.sleep(0.6)
                    continue
                raise GeminiNetworkError(f"HTTP {exc.code}: {reason}") from None
            raise GeminiRequestError(f"HTTP {exc.code}: {reason}") from None
        except (TimeoutError, OSError, urllib.error.URLError) as exc:
            reason = str(getattr(exc, "reason", exc)).replace(key, "[REDACTED]")
            logger.error("Gemini structured request unavailable: %s", reason)
            if attempt == 0:
                time.sleep(0.6)
                continue
            raise GeminiNetworkError(reason) from None
        except (UnicodeDecodeError, json.JSONDecodeError, KeyError, TypeError) as exc:
            logger.error("Gemini returned an invalid response envelope (%s)", type(exc).__name__)
            raise GeminiRequestError(f"Invalid Gemini response envelope: {type(exc).__name__}") from None

    assert payload is not None

    try:
        candidates = payload["candidates"]
        parts = candidates[0]["content"]["parts"]
        text = "".join(part.get("text", "") for part in parts)
        result = json.loads(text)
        if not isinstance(result, dict):
            raise ValueError("Expected a JSON object")
        return result
    except (KeyError, IndexError, TypeError, ValueError, json.JSONDecodeError) as exc:
        logger.error("Gemini returned invalid structured JSON (%s)", type(exc).__name__)
        raise GeminiRequestError(f"Invalid Gemini structured JSON: {type(exc).__name__}") from None


def transcribe_audio_gemini(audio_base64: str, mime_type: str) -> str:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise GeminiRequestError("GEMINI_API_KEY is not configured")
    prompt = "Transcribe this Azerbaijani industrial shift handover audio verbatim in Azerbaijani. Keep machine names like Ekstruder-02, Kəsici Blok-01, Kompressor-03 and numbers/units accurate. Return ONLY the clean transcript text with no extra commentary."
    body = {"contents": [{"parts": [{"inline_data": {"mime_type": mime_type.split(";", 1)[0].strip(), "data": audio_base64}}, {"text": prompt}]}]}
    payload: dict[str, Any] | None = None
    request_body = json.dumps(body, ensure_ascii=False).encode("utf-8")
    for attempt in range(2):
        request = urllib.request.Request(GEMINI_URL, data=request_body, headers={"Content-Type": "application/json", "x-goog-api-key": key}, method="POST")
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                payload = json.loads(response.read().decode("utf-8"))
            break
        except urllib.error.HTTPError as exc:
            raw = exc.read().decode("utf-8", errors="replace")
            try:
                detail = json.loads(raw).get("error", {}).get("message", "")
            except (ValueError, AttributeError):
                detail = ""
            detail = (detail or "Gemini returned an HTTP error").replace(key, "[REDACTED]")
            logger.error("Gemini audio transcription failed (HTTP %s): %s", exc.code, detail)
            if exc.code in (408, 429, 500, 502, 503, 504):
                if attempt == 0:
                    time.sleep(0.6)
                    continue
                raise GeminiNetworkError(f"HTTP {exc.code}: {detail}") from None
            raise GeminiRequestError(f"HTTP {exc.code}: {detail}") from None
        except (TimeoutError, OSError, urllib.error.URLError) as exc:
            detail = str(getattr(exc, "reason", exc)).replace(key, "[REDACTED]")
            logger.error("Gemini audio transcription unavailable: %s", detail)
            if attempt == 0:
                time.sleep(0.6)
                continue
            raise GeminiNetworkError(detail) from None
        except (UnicodeDecodeError, json.JSONDecodeError, TypeError) as exc:
            logger.error("Gemini audio response was invalid (%s)", type(exc).__name__)
            raise GeminiRequestError(f"Invalid Gemini audio response: {type(exc).__name__}") from None
    assert payload is not None
    try:
        text = "".join(part.get("text", "") for part in payload["candidates"][0]["content"]["parts"]).strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise GeminiRequestError(f"Invalid Gemini audio response: {type(exc).__name__}") from None
    if not text:
        raise GeminiRequestError("Gemini returned an empty transcript")
    return text


def local_llm_chat(prompt: str) -> Optional[str]:
    if not LOCAL_LLM_URL:
        return None
    return _local_llm_completion([{"role": "user", "content": prompt}])


def local_llm_json(system_instruction: str, prompt: str, schema: dict[str, Any]) -> dict[str, Any]:
    schema_text = json.dumps(schema, ensure_ascii=False)
    content = _local_llm_completion([
        {"role": "system", "content": f"{system_instruction}\nReturn one JSON object matching this schema: {schema_text}"},
        {"role": "user", "content": prompt},
    ], response_format={"type": "json_object"})
    try:
        result = json.loads(content or "")
    except json.JSONDecodeError as exc:
        raise LocalLLMError("Local model returned invalid JSON") from exc
    if not isinstance(result, dict):
        raise LocalLLMError("Local model returned a non-object JSON value")
    return result


def _local_llm_completion(messages: list[dict[str, str]], response_format: Optional[dict[str, str]] = None) -> str:
    if not LOCAL_LLM_URL:
        raise LocalLLMError("LOCAL_LLM_URL is not configured")
    body: dict[str, Any] = {"model": LOCAL_LLM_MODEL, "messages": messages, "temperature": 0}
    if response_format:
        body["response_format"] = response_format
    request = urllib.request.Request(f"{LOCAL_LLM_URL}/chat/completions", data=json.dumps(body, ensure_ascii=False).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            payload = json.loads(response.read().decode("utf-8"))
        return str(payload["choices"][0]["message"]["content"])
    except urllib.error.HTTPError as exc:
        logger.error("Local LLM request failed (HTTP %s)", exc.code)
        raise LocalLLMError(f"OpenAI-compatible endpoint returned HTTP {exc.code}") from None
    except (TimeoutError, OSError, urllib.error.URLError) as exc:
        logger.error("Local LLM endpoint unavailable (%s)", type(exc).__name__)
        raise LocalLLMError(f"Local endpoint unavailable: {type(exc).__name__}") from None
    except (KeyError, IndexError, TypeError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise LocalLLMError(f"Invalid local model response: {type(exc).__name__}") from None


def polish_handover(draft_md: str, context: str) -> Optional[str]:
    """Retained for compatibility with non-Gemini provider configurations."""
    provider = active_provider()
    if not provider or provider[0] == "Gemini":
        return None
    name, _ = provider
    try:
        if name == "OpenAI":
            return _openai(draft_md, context)
        if name == "Anthropic":
            return _anthropic(draft_md, context)
    except Exception as exc:
        logger.error("%s handover polishing failed (%s)", name, type(exc).__name__)
    return None


def _openai(draft_md: str, context: str) -> Optional[str]:
    from openai import OpenAI  # type: ignore

    client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
    resp = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": f"{context}\n\n{draft_md}"}],
    )
    return (resp.choices[0].message.content or "").strip() or None


def _anthropic(draft_md: str, context: str) -> Optional[str]:
    import anthropic  # type: ignore

    client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
    resp = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=1200,
        messages=[{"role": "user", "content": f"{context}\n\n{draft_md}"}],
    )
    return "".join(getattr(block, "text", "") for block in resp.content).strip() or None
