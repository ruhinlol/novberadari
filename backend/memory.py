"""Read/write the readable shift memory (JSON source of truth + Markdown mirror)."""
from __future__ import annotations

import json
import os
import shutil
import tempfile
from pathlib import Path
from typing import Any

SOURCE_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_DATA_FILES = ("shifts_memory.json", "shifts_memory.md", "shifts_memory.seed.json", "presets.json")


def _directory_is_writable(path: Path) -> bool:
    try:
        path.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=path, prefix=".write-check-", delete=True):
            pass
        return True
    except OSError:
        return False


def _resolve_data_dir() -> Path:
    configured = os.getenv("NOBVERADARI_DATA_DIR")
    if configured:
        target = Path(configured)
        target.mkdir(parents=True, exist_ok=True)
        return target
    if not os.getenv("VERCEL") and _directory_is_writable(SOURCE_DATA_DIR):
        return SOURCE_DATA_DIR

    target = Path(tempfile.gettempdir()) / "novberadari_data"
    target.mkdir(parents=True, exist_ok=True)
    for name in _DATA_FILES:
        source, destination = SOURCE_DATA_DIR / name, target / name
        if source.exists() and not destination.exists():
            shutil.copy2(source, destination)
    return target


DATA_DIR = _resolve_data_dir()
JSON_PATH = DATA_DIR / "shifts_memory.json"
MD_PATH = DATA_DIR / "shifts_memory.md"
SEED_PATH = DATA_DIR / "shifts_memory.seed.json"
PRESETS_PATH = DATA_DIR / "presets.json"

SEVERITY_BADGE = {"red": "🔴 Kritik", "yellow": "🟡 Nəzarət", "green": "🟢 Tamamlandı"}
STATUS_LABEL = {
    "temporary": "Müvəqqəti",
    "permanent": "Daimi",
    "pending": "Gözləmədə",
    "watch": "İzləmədə",
    "resolved": "Həll olundu",
    "escalation": "Eskalasiya",
}


def load_memory() -> dict[str, Any]:
    with JSON_PATH.open(encoding="utf-8") as fh:
        return json.load(fh)


def load_presets() -> dict[str, Any]:
    with PRESETS_PATH.open(encoding="utf-8") as fh:
        return json.load(fh)


def summary_metrics(memory: dict[str, Any]) -> dict[str, Any]:
    """Headline numbers for the history view: open risks + recurring alerts."""
    open_risks = 0
    temporary_by_machine: dict[str, list[str]] = {}
    for shift in memory.get("shifts", []):
        for item in shift.get("items", []):
            if item.get("severity") in ("red", "yellow") and item.get("status") in (
                "temporary",
                "pending",
                "watch",
            ):
                open_risks += 1
            if item.get("status") == "temporary":
                temporary_by_machine.setdefault(item["machine"], []).append(
                    shift["shift_name"]
                )
    recurring = {m: s for m, s in temporary_by_machine.items() if len(s) >= 2}
    return {
        "total_shifts": len(memory.get("shifts", [])),
        "open_risks": open_risks,
        "recurring_alerts": len(recurring),
        "recurring_detail": recurring,
    }


def _render_md(memory: dict[str, Any]) -> str:
    factory_config = memory.get("factory_config", {})
    site_name = factory_config.get("site_name") or memory.get("site", "")
    configured_machines = factory_config.get("machines", {})
    machine_names = list(configured_machines) if isinstance(configured_machines, dict) else configured_machines
    machine_names = machine_names or memory.get("machines", [])
    lines = [
        f"# N\u00f6vb\u0259 Yadda\u015f\u0131 \u2014 {site_name}",
        "",
        "> Bu fayl `shifts_memory.json`-un insan üçün oxunaqlı güzgüsüdür. "
        "Agent hər təsdiqdən sonra avtomatik yenilənir.",
        "",
        f"**Sah\u0259:** {site_name}",
        f"**Avadanl\u0131qlar:** {', '.join(machine_names)}",
        f"**Son yenilənmə:** {memory.get('updated_at', '')}",
        "",
        "---",
        "",
    ]
    for shift in memory.get("shifts", []):
        lines.append(f"## {shift['shift_name']} — {shift.get('date', '')}")
        lines.append(
            f"- **Təhvil verən:** {shift.get('operator_out', '—')} → "
            f"**Təhvil alan:** {shift.get('operator_in', '—')}"
        )
        lines.append("")
        lines.append("| Avadanlıq | Səviyyə | Status | Qeyd |")
        lines.append("|---|---|---|---|")
        for item in shift.get("items", []):
            badge = SEVERITY_BADGE.get(item.get("severity", ""), item.get("severity", ""))
            status = STATUS_LABEL.get(item.get("status", ""), item.get("status", ""))
            detail = str(item.get("detail", "")).replace("\n", " ")
            lines.append(f"| {item['machine']} | {badge} | {status} | {detail} |")
        lines.append("")
    return "\n".join(lines) + "\n"


def reset_memory() -> dict[str, Any]:
    """Restore the clean 3-shift seed (#101-#103) to both JSON + Markdown.

    Used by the demo reset so the radar can be re-run from scratch for each
    mentor / jury walkthrough.
    """
    with SEED_PATH.open(encoding="utf-8") as fh:
        memory = json.load(fh)
    with JSON_PATH.open("w", encoding="utf-8") as fh:
        json.dump(memory, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    MD_PATH.write_text(_render_md(memory), encoding="utf-8")
    return memory


def append_shift(shift: dict[str, Any]) -> dict[str, Any]:
    """Append a confirmed shift to both the JSON source and the Markdown mirror."""
    memory = load_memory()
    memory["shifts"].append(shift)
    memory["updated_at"] = shift.get("date", memory.get("updated_at", ""))
    with JSON_PATH.open("w", encoding="utf-8") as fh:
        json.dump(memory, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    MD_PATH.write_text(_render_md(memory), encoding="utf-8")
    return memory
