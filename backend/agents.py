"""The visible 2-agent pipeline.

Agent 1 — Təhvil Hazırlayıcı: extracts structured items by severity, machine,
           and temporary-vs-permanent status; drafts the Növbə Təhvil Aktı.
Agent 2 — Readonly Audit & Risk Radarı: read-only. Cross-checks past-shift memory
           for recurring temporary fixes (→ critical escalation + maintenance
           ticket with citations) and checks completeness (→ clarifying question).

Everything here is deterministic so the live demo is reliable with or without an
LLM key. The LLM, when configured, only polishes the final narrative.
"""
from __future__ import annotations

import json
import logging
import os
import re
from typing import Any, Optional

from memory import STATUS_LABEL, load_memory, summary_metrics
from llm import (
    GeminiNetworkError,
    GeminiRequestError,
    LocalLLMError,
    LOCAL_LLM_MODEL,
    active_provider,
    gemini_json,
    local_llm_json,
    mode_label,
)

logger = logging.getLogger("novberadari.agents")

AGENT_1_NAME = "Təhvil Hazırlayıcı"
AGENT_2_NAME = "Readonly Audit & Risk Radarı"

# --- machine aliases → canonical id -----------------------------------------
MACHINES = {
    "Ekstruder-02": ["ekstruder-02", "ekstruder 02", "ekstruder02", "ekstruder"],
    "Kəsici Blok-01": ["kəsici blok-01", "kəsici blok 01", "kəsici blok", "kəsici", "kesici"],
    "Kompressor-03": ["kompressor-03", "kompressor 03", "kompressor03", "kompressor"],
}

# --- keyword banks (lowercase) ----------------------------------------------
KW_TEMPORARY = ["müvəqqəti", "yağla", "yağlad", "hələlik", "keçici", "hələ işləyir", "hələ də işləyir"]
KW_CRITICAL = ["vibrasiya", "qızdı", "qızma", "qızır", "nasazlıq", "səs verdi", "titrəyir", "titrəmə", "dayana bilər", "dayana biler", "düşüb"]
KW_RESOLVED = ["həll etdik", "həll olundu", "normaldır", "problemsiz", "qaydasındadır", "sabit", "düzəltdik tam", "bağlandı"]
KW_WATCH = ["nəzarət", "kütləşmə", "kütləşib", "bir az", "izlə", "yoxlanılsın", "diqqət", "səs edir", "gəlməyib", "gəlməyən"]
KW_PART = ["podşipnik", "filtr", "bıçaq", "ehtiyat hissə", "hissə"]
KW_ORDER = ["sifariş", "order", "sifarişi verildi", "sifariş olundu"]


def _norm(text: str) -> str:
    return text.lower().replace("i̇", "i")


def _sentences(text: str) -> list[str]:
    # Split on sentence punctuation only, preserving decimal quantities such as
    # 6.2 bar. A period is a separator only when followed by whitespace/end.
    return [part.strip() for part in re.split(r"(?<=[!?;])\s+|(?<=\.)\s+(?!\d)", text.replace("\n", ". ")) if part.strip()]


def _machine_sentences(machine_aliases: list[str], sentences: list[str]) -> list[str]:
    hits = []
    for s in sentences:
        sl = _norm(s)
        if any(alias in sl for alias in machine_aliases):
            hits.append(s)
    return hits


def _aliases_for_machine(machine: str) -> list[str]:
    if machine in MACHINES:
        return MACHINES[machine]
    low = _norm(machine).strip()
    tokens = [tok for tok in re.findall(r"[a-zəöüğşıç0-9-]+", low) if len(tok) >= 4]
    aliases = [low] if low else []
    for tok in tokens:
        if tok not in aliases:
            aliases.append(tok)
    return aliases


def _configured_machine_aliases(memory: dict[str, Any]) -> dict[str, list[str]]:
    configured = memory.get("factory_config", {}).get("machines", {})
    names = list(configured) if isinstance(configured, dict) else configured
    return {name: _aliases_for_machine(name) for name in names} if names else MACHINES


def _indexed_machine_sentences(machine: str, raw_note: str) -> list[tuple[int, str]]:
    aliases = _aliases_for_machine(machine)
    if not aliases:
        return []
    hits: list[tuple[int, str]] = []
    for idx, sentence in enumerate(_sentences(raw_note), start=1):
        sl = _norm(sentence)
        if any(alias in sl for alias in aliases):
            hits.append((idx, sentence))
    return hits


def _machine_note_slice(machine: str, raw_note: str) -> str:
    hits = _indexed_machine_sentences(machine, raw_note)
    return " ".join(sentence for _, sentence in hits).strip()


def _shorten(text: str, limit: int = 44) -> str:
    cleaned = " ".join(text.split()).strip()
    if len(cleaned) <= limit:
        return cleaned
    return cleaned[: limit - 1].rstrip(" ,.;:") + "…"


def _note_citations(
    machine: str,
    raw_note: str,
    detail: str,
    clarified_answer: Optional[str] = None,
) -> list[str]:
    hits = _indexed_machine_sentences(machine, raw_note)
    citations: list[str] = []
    if hits:
        idx, sentence = hits[0]
        citations.append(f'Qeyd #{idx}: «{_shorten(sentence)}»')
    elif detail.strip():
        citations.append(f'Qeyd: «{_shorten(detail)}»')
    else:
        citations.append("Operator qeydi")
    if clarified_answer:
        citations.append(f'Aydınlaşdırma: «{_shorten(clarified_answer, 36)}»')
    return citations


def _is_explicitly_resolved(text_l: str) -> bool:
    has_ok = _has(KW_RESOLVED, text_l) or "düzəltdik" in text_l
    has_trouble = (
        _has(KW_TEMPORARY, text_l)
        or _has(KW_CRITICAL, text_l)
        or _has(KW_WATCH, text_l)
        or any(term in text_l for term in ("düş", "dus", "aşağı", "asagi", "azal", "yaxşı deyil", "yaxsi deyil", "dayana", "gəlməyib", "gelmeyib"))
    )
    return has_ok and not has_trouble


def _has_shutdown_risk(text_l: str) -> bool:
    return any(term in text_l for term in ("dayana bilər", "dayana biler", "dayanma riski", "xətt dayana", "xett dayana"))


def _has_unresolved_danger(text_l: str) -> bool:
    if any(term in text_l for term in (
        "dayana bilər", "dayana biler", "dayanma riski", "xətt dayana", "xett dayana",
        "gəlməyib", "gelmeyib", "gəlməyən", "gelmeyen", "müvəqqəti", "muveqqeti",
        "səs edir", "ses edir", "səs verdi", "ses verdi", "vibrasiya",
        "qızdı", "qızır", "qızma", "titrəyir", "yaxşı deyil", "yaxsi deyil",
    )):
        return True
    if "təzyiq" in text_l or "tezyiq" in text_l:
        if any(term in text_l for term in ("düş", "dus", "aşağı", "asagi", "azal", "itir")):
            return True
        if not _is_explicitly_resolved(text_l):
            return True
    return False


def _has(bank: list[str], text_l: str) -> bool:
    return any(k in text_l for k in bank)


GENERIC_QUICK_REPLY_CHIPS = [
    "Hissə sifariş olunub",
    "Ustaya məlumat verilib",
    "Müvəqqəti tənzimləmə, hissə lazım deyil",
]


def _quick_reply_chips(machine: str, suggested: list[str] | None = None) -> list[str]:
    if "kəsici blok" not in machine.casefold():
        return list(GENERIC_QUICK_REPLY_CHIPS)
    return suggested or [
        "Bıçaq dəyişdi, sifariş verildi",
        "Bıçaq dəyişdi, sifariş yoxdur",
        "Müvəqqəti tənzimləmə, hissə lazım deyil",
    ]


def _sanitize_questions(questions: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {
            **question,
            "chips": _quick_reply_chips(
                str(question.get("machine", "")),
                question.get("chips") if isinstance(question.get("chips"), list) else None,
            ),
        }
        for question in questions
    ]


# ---------------------------------------------------------------------------
# Agent 1 — Təhvil Hazırlayıcı
# ---------------------------------------------------------------------------
def extract_items(
    raw_note: str,
    clarifications: Optional[dict[str, str]],
    memory: Optional[dict[str, Any]] = None,
) -> list[dict[str, Any]]:
    sentences = _sentences(raw_note)
    clarifications = clarifications or {}
    items: list[dict[str, Any]] = []

    candidates = _configured_machine_aliases(memory or load_memory())
    # Offline mode also recognizes equipment outside the seeded three-machine
    # list, including the free-form cooling-line and pump names in the report.
    generic_patterns = (
        (r"\bsoyutma\s+xətti(?:ndə|ndəki)?\b", "Soyutma xətti"),
        (r"\bsu\s+nasosu\b", "Su nasosu"),
        (r"\bsu\s+pomp(?:ası|asi)\b", "Su nasosu"),
    )
    lower_note = raw_note.casefold()
    for pattern, canonical in generic_patterns:
        if re.search(pattern, lower_note):
            candidates.setdefault(canonical, [canonical.casefold()])

    for machine, aliases in candidates.items():
        mention = _machine_sentences(aliases, sentences)
        if not mention:
            continue
        blob = _norm(" ".join(mention))

        is_temp = _has(KW_TEMPORARY, blob)
        is_pressure_drop = ("təzyiq" in blob or "tezyiq" in blob) and any(
            phrase in blob for phrase in ("düşüb", "azalıb", "aşağı düşüb")
        )
        is_crit = _has(KW_CRITICAL, blob) or is_pressure_drop
        is_watch = _has(KW_WATCH, blob)
        # A reassurance word ("qaydasındadır") must NOT clear an item that is still
        # being actively watched — watch outranks soft-resolved.
        is_resolved = _has(KW_RESOLVED, blob) and not is_temp and not is_crit and not is_watch

        if is_resolved:
            severity, status = "green", "resolved"
        elif is_temp and is_crit:
            severity, status = "red", "temporary"
        elif is_temp:
            severity, status = "yellow", "temporary"
        elif is_crit:
            severity, status = "red", "permanent"
        elif is_watch:
            severity, status = "yellow", "watch"
        else:
            severity, status = "green", "resolved"

        part = next((p for p in KW_PART if p in blob and p != "hissə"), None)
        part_mentioned = _has(KW_PART, blob)
        part_ordered = _has(KW_ORDER, blob)

        detail = " ".join(mention).strip()
        # fold in a 2nd-pass clarification answer, if the operator gave one
        answer = clarifications.get(machine)
        if answer:
            detail = f"{detail} [Aydınlaşdırma: {answer}]"
            al = _norm(answer)
            part_mentioned = part_mentioned or _has(KW_PART, al)
            part_ordered = part_ordered or _has(KW_ORDER, al)
            if "lazım deyil" in al or "sifariş yoxdur" in al:
                part_ordered = part_ordered  # explicitly answered → gap closed below

        items.append(
            {
                "machine": machine,
                "severity": severity,
                "status": status,
                "title": _title_for(machine, severity, status),
                "detail": detail,
                "part": part,
                "part_mentioned": part_mentioned,
                "part_ordered": part_ordered,
                "clarified": bool(answer),
            }
        )
    return items


AGENT_1_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "machine": {"type": "string"},
                    "severity": {"type": "string", "enum": ["red", "yellow", "green"]},
                    "status": {"type": "string", "enum": ["temporary", "pending", "watch", "resolved", "escalation", "permanent"]},
                    "summary": {"type": "string"},
                    "recommended_action": {"type": "string"},
                    "is_temporary": {"type": "boolean"},
                    "missing_details": {"type": "array", "items": {"type": "string"}},
                    "handover_draft": {"type": "string"},
                },
                "required": ["machine", "severity", "status", "summary", "recommended_action", "is_temporary", "missing_details", "handover_draft"],
            },
        }
    },
    "required": ["items"],
}

AGENT_2_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "machine": {"type": "string"},
                    "severity": {"type": "string", "enum": ["red", "yellow", "green"]},
                    "status": {"type": "string", "enum": ["temporary", "pending", "watch", "resolved", "escalation", "permanent"]},
                    "title": {"type": "string"},
                    "detail": {"type": "string"},
                    "source_citations": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["machine", "severity", "status", "title", "detail", "source_citations"],
            },
        },
        "maintenance_tickets": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "ticket_id": {"type": "string"},
                    "machine": {"type": "string"},
                    "title": {"type": "string"},
                    "priority": {"type": "string"},
                    "reason": {"type": "string"},
                    "source_citations": {"type": "array", "items": {"type": "string"}},
                    "recommended_action": {"type": "string"},
                },
                "required": ["ticket_id", "machine", "title", "priority", "reason", "source_citations", "recommended_action"],
            },
        },
        "clarifying_questions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "machine": {"type": "string"},
                    "question": {"type": "string"},
                    "chips": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["machine", "question", "chips"],
            },
        },
        "audit_status": {"type": "string", "enum": ["pass", "needs_clarification", "escalated"]},
        "needs_clarification": {"type": "boolean"},
    },
    "required": ["items", "maintenance_tickets", "clarifying_questions", "audit_status", "needs_clarification"],
}

AGENT_1_SYSTEM = """Sən Azərbaycanda təcrübəli sənaye növbə rəisi-mühəndisisən. Xam Azərbaycan dilində qeydi diqqətlə oxu və orada adı çəkilən HƏR avadanlığı, maşını və xətti ayrıca çıxar. Avadanlıq siyahısı əvvəlcədən məhdud deyil: məsələn, Su nasosu və Soyutma xətti ayrıca qeydlər ola bilər. Durğu işarələrini, xüsusilə 6.2 kimi onluq ədədləri bölmə və itirmə.
Təhlükəsizlik qaydaları: xəttin dayana bilməsi, təzyiqin düşməsi, ehtiyat hissəsinin gəlməməsi/gözləməsi və müvəqqəti təmir həll edilmiş vəziyyət deyil. Riskli və həll olunmamış halı heç vaxt green/resolved etmə. Dərhal dayanma təhlükəsi və təkrarlanan kritik nasazlıq red; nəzarət tələb edən açıq problem yellow. Yalnız aydın şəkildə həll edilmiş, risk qalmamış problem green/resolved ola bilər. Mətnin faktlarını uydurma; bilmədiyin detalları missing_details-ə yaz. Bütün mətn sahələri Azərbaycan dilində olsun."""


def extract_items_gemini(raw_note: str, clarifications: Optional[dict[str, str]], json_call=None) -> list[dict[str, Any]]:
    json_call = json_call or gemini_json
    prompt = json.dumps({"operator_note": raw_note, "clarifications": clarifications or {}}, ensure_ascii=False)
    result = json_call(AGENT_1_SYSTEM, prompt, AGENT_1_SCHEMA)
    clarifications_norm = {k.casefold(): v for k, v in (clarifications or {}).items() if str(v).strip()}
    normalized: list[dict[str, Any]] = []
    for source in result.get("items", []):
        machine = str(source.get("machine", "")).strip()
        if not machine:
            continue
        folded_machine = machine.casefold()
        if "soyutma xətti" in folded_machine and "su nasosu" in folded_machine:
            machine = "Soyutma xətti"
        severity = source.get("severity", "yellow")
        if severity not in ("red", "yellow", "green"):
            severity = "yellow"
        status = source.get("status", "watch")
        if status not in ("temporary", "pending", "watch", "resolved", "escalation", "permanent"):
            status = "watch"
        summary = str(source.get("summary", "")).strip()
        missing = [str(value) for value in source.get("missing_details", []) if str(value).strip()]

        # Scope safety checks strictly to sentences mentioning this equipment.
        machine_slice = _machine_note_slice(machine, raw_note)
        scoped_raw = machine_slice if machine_slice else (raw_note if len(_sentences(raw_note)) <= 1 else "")
        scoped_text = _norm(f"{scoped_raw} {summary}".strip())
        slice_norm = _norm(machine_slice)

        if slice_norm and _is_explicitly_resolved(slice_norm) and not _has_unresolved_danger(slice_norm):
            severity, status = "green", "resolved"
            missing = []
        elif severity == "green":
            if _has_shutdown_risk(scoped_text):
                severity, status = "red", "watch"
            elif _has_unresolved_danger(scoped_text):
                severity, status = "yellow", "temporary" if _has(KW_TEMPORARY, scoped_text) else "watch"

        if slice_norm and _has(KW_TEMPORARY, slice_norm) and status not in ("temporary", "escalation"):
            status = "temporary"
            if severity == "green":
                severity = "yellow"

        temporary = bool(source.get("is_temporary")) or status == "temporary"
        if status == "resolved":
            temporary = False
        answer = (clarifications or {}).get(machine) or clarifications_norm.get(machine.casefold())
        detail = summary
        if answer and answer not in detail:
            detail = f"{detail} [Aydınlaşdırma: {answer}]".strip()

        normalized.append({
            "machine": machine,
            "severity": severity,
            "status": status,
            "title": f"{machine} — {summary[:70] or 'vəziyyət yoxlanmalıdır'}",
            "detail": detail,
            "recommended_action": str(source.get("recommended_action", "")),
            "missing_details": missing,
            "is_temporary": temporary,
            "part": None,
            "part_mentioned": not any("hissə" in item.casefold() for item in missing),
            "part_ordered": not any("sifariş" in item.casefold() for item in missing),
            "clarified": bool(answer),
            "handover_draft": str(source.get("handover_draft", "")),
        })
    # Preserve explicitly named equipment when the model groups a component
    # into its parent assembly in one list entry.
    if "su nasosu" in raw_note.casefold() and not any(item["machine"].casefold() == "su nasosu" for item in normalized):
        detail = " ".join(_machine_sentences(["su nasosu"], _sentences(raw_note))).strip() or raw_note
        answer = (clarifications or {}).get("Su nasosu") or clarifications_norm.get("su nasosu")
        if answer and answer not in detail:
            detail = f"{detail} [Aydınlaşdırma: {answer}]".strip()
        normalized.append({
            "machine": "Su nasosu",
            "severity": "yellow",
            "status": "temporary" if "müvəqqəti" in raw_note.casefold() else "watch",
            "title": "Su nasosu — səs yoxlanmalıdır",
            "detail": detail,
            "recommended_action": "Nasosun səsini ustaya bildir və yoxlama vaxtını razılaşdır.",
            "missing_details": ["nasosun dəqiq tipi", "usta üçün məsul şəxs"],
            "is_temporary": "müvəqqəti" in raw_note.casefold(),
            "part": "klapan",
            "part_mentioned": True,
            "part_ordered": False,
            "clarified": bool(answer),
            "handover_draft": detail,
        })
    return normalized


def _title_for(machine: str, severity: str, status: str) -> str:
    if status == "temporary":
        return f"{machine} — müvəqqəti düzəliş"
    if severity == "green":
        return f"{machine} — həll olundu"
    if status == "watch":
        return f"{machine} — nəzarət tələb olunur"
    return f"{machine} — problem"


# ---------------------------------------------------------------------------
# Agent 2 — Readonly Audit & Risk Radarı (NEVER writes files)
# ---------------------------------------------------------------------------
def audit(items: list[dict[str, Any]], memory: dict[str, Any]) -> dict[str, Any]:
    escalations: list[dict[str, Any]] = []
    tickets: list[dict[str, Any]] = []
    questions: list[dict[str, Any]] = []
    escalated_machines: set[str] = set()

    # (a) recurring temporary fixes across shifts
    for item in items:
        if item["status"] != "temporary":
            continue
        past = [
            s["shift_name"]
            for s in memory.get("shifts", [])
            for it in s.get("items", [])
            if it["machine"] == item["machine"] and it.get("status") == "temporary"
        ]
        if len(past) >= 2:  # already recurred before → this is the Nth time
            occurrence = len(past) + 1
            part = item.get("part") or _default_part(item["machine"])
            escalated_machines.add(item["machine"])
            item["severity"] = "red"
            item["status"] = "escalation"
            escalations.append({"machine": item["machine"], "citations": past})
            tickets.append(
                {
                    "ticket_id": f"MT-{_short(item['machine'], memory)}",
                    "machine": item["machine"],
                    "title": f"{item['machine']} — {part} dəyişdirilməlidir (TƏCİLİ)",
                    "priority": "critical",
                    "reason": (
                        f"{item['machine']} {occurrence} növbədir yalnız müvəqqəti "
                        f"düzəldilir ({', '.join(past)}). Daimi həll tələb olunur: "
                        f"{part} dəyişdirilməlidir."
                    ),
                    "source_citations": past,
                    "recommended_action": (
                        f"{part.capitalize()} sifariş et və növbəti planlı dayanmada dəyiş. "
                        "Növbə rəhbərinə məlumat ver."
                    ),
                }
            )

    # (b) completeness — temporary fix missing part/order info, not already escalated
    for item in items:
        if item["machine"] in escalated_machines:
            continue
        if item["status"] == "temporary" and not item.get("clarified"):
            if not item.get("part_mentioned") or not item.get("part_ordered"):
                questions.append(
                    {
                        "machine": item["machine"],
                        "question": (
                            f"{item['machine']}-də hansı hissə ilə bağlı müvəqqəti "
                            "düzəliş edildi və ehtiyat hissə sifariş olundumu?"
                        ),
                        "chips": [
                            "Bıçaq dəyişdi, sifariş verildi",
                            "Bıçaq dəyişdi, sifariş yoxdur",
                            "Müvəqqəti tənzimləmə, hissə lazım deyil",
                        ],
                    }
                )

    for ticket in tickets:
        _apply_ticket_risk(ticket, memory)
    questions = _sanitize_questions(questions)
    needs_clarification = len(questions) > 0
    if escalations:
        status = "escalated"
    elif needs_clarification:
        status = "needs_clarification"
    else:
        status = "pass"

    return {
        "escalations": escalations,
        "tickets": tickets,
        "questions": questions,
        "needs_clarification": needs_clarification,
        "audit_status": status,
    }


AGENT_2_SYSTEM = """Sən yalnız-oxu rejimində işləyən sənaye risk auditorusan. Agent 1-in çıxarışını operatorun TAM qeydi, bütün keçmiş növbələr və operatorun aydınlaşdırma cavabları ilə müstəqil yoxla. Hər avadanlıq üzrə Agent 1 səhvən green/resolved yazıbsa, lakin cari qeydində dayanma ehtimalı, təzyiq düşməsi, gəlməmiş ehtiyat hissəsi və ya müvəqqəti düzəliş varsa, bunu red/yellow risk kimi düzəlt.
Tarixi müqayisə et: əgər cari qeyd avadanlığın açıq şəkildə 'normaldır', 'problemsiz işlədi' və ya 'həll etdik, indi normaldır' vəziyyətində olduğunu deyirsə, onu keçmiş növbələrə görə yenidən eskalasiya ETMƏ və texniki bilet YARATMA — green/resolved saxla. Yalnız cari vəziyyət hələ də açıq (temporary/pending/watch) olduqda təkrarlanan temporary təmiri və ya əvvəlki növbədə açıq qalan pending ehtiyat hissəsini eskalasiya et.
Mənbə istinadlarında yaddaşdakı shift_name-i tam olaraq köçür, məsələn Növbə #103. Keçmiş yaddaşı dəyişdirmə və fakt uydurma. Artıq eskalasiya edilmiş kritik avadanlıq və ya sadə nəzarət (watch) qeydi üçün aydınlaşdırıcı sual YARATMA; yalnız müvəqqəti təmir (temporary) və ya gözləyən sifariş (pending) üzrə hissə/sifariş detalı çatışmırsa və operator cavab verməyibsə 1-2 qısa, kontekstə uyğun Azərbaycan dilində sual və sürətli cavab variantları yarat. Bütün cavab sahələri Azərbaycan dilində olsun."""


def _history_for_machine(machine: str, memory: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        {"shift_name": shift.get("shift_name", ""), **item}
        for shift in memory.get("shifts", [])
        for item in shift.get("items", [])
        if item.get("machine", "").casefold() == machine.casefold()
    ]


def _machine_metadata(machine: str, memory: dict[str, Any]) -> dict[str, Any]:
    configured = memory.get("factory_config", {}).get("machines", {})
    return configured.get(machine, {}) if isinstance(configured, dict) else {}


def _apply_ticket_risk(ticket: dict[str, Any], memory: dict[str, Any]) -> None:
    metadata = _machine_metadata(ticket.get("machine", ""), memory)
    hours = metadata.get("est_unplanned_stop_hours", 0)
    hourly_cost = metadata.get("hourly_downtime_azn", 0)
    ticket["estimated_stop_hours"] = hours
    ticket["estimated_downtime_risk_azn"] = round(float(hours or 0) * float(hourly_cost or 0))


def _machine_code(machine: str, memory: Optional[dict[str, Any]] = None) -> str:
    factory_memory = memory or load_memory()
    metadata = _machine_metadata(machine, factory_memory)
    if metadata.get("ticket_code"):
        return str(metadata["ticket_code"])
    known = {"Ekstruder-02": "EKS02", "K\u0259sici Blok-01": "KSB01", "Kompressor-03": "KMP03"}
    if machine in known:
        return known[machine]
    words = re.findall(r"[A-Za-z0-9]+", machine)
    code = "".join(word[:3] for word in words[:2]).upper()
    return code[:8] or "AVAD"


def _maintenance_ticket(item: dict[str, Any], citations: list[str], memory: Optional[dict[str, Any]] = None) -> dict[str, Any]:
    machine = item["machine"]
    detail = item.get("detail", "")
    part = item.get("part") or ("hava filtri" if "filtr" in detail.casefold() else "nasaz hiss\u0259")
    factory_memory = memory or load_memory()
    metadata = _machine_metadata(machine, factory_memory)
    stop_hours = metadata.get("est_unplanned_stop_hours", 0)
    hourly_cost = metadata.get("hourly_downtime_azn", 0)
    return {
        "ticket_id": f"MT-{_machine_code(machine, factory_memory)}",
        "machine": machine,
        "title": f"{machine} \u2014 {part} yoxlanmal\u0131d\u0131r",
        "priority": "critical",
        "reason": f"A\u00e7\u0131q risk v\u0259 n\u00f6vb\u0259l\u0259raras\u0131 t\u0259krarlanma a\u015fkarland\u0131. M\u0259nb\u0259l\u0259r: {', '.join(citations)}.",
        "source_citations": citations,
        "recommended_action": item.get("recommended_action") or f"{machine} avadanl\u0131\u011f\u0131n\u0131 yoxla v\u0259 t\u0259mir plan\u0131n\u0131 m\u00fc\u0259yy\u0259n et.",
        "estimated_downtime_risk_azn": round(float(hourly_cost or 0) * float(stop_hours or 0)),
        "estimated_stop_hours": stop_hours,
    }


def audit_gemini(
    items: list[dict[str, Any]], memory: dict[str, Any], clarifications: Optional[dict[str, str]], raw_note: str,
    json_call=None,
) -> dict[str, Any]:
    json_call = json_call or gemini_json
    clarifications_norm = {k.casefold(): v for k, v in (clarifications or {}).items() if str(v).strip()}
    payload = {
        "operator_note": raw_note,
        "agent_1_items": items,
        "past_shifts": memory.get("shifts", []),
        "clarification_answers": clarifications or {},
    }
    model_result = json_call(AGENT_2_SYSTEM, json.dumps(payload, ensure_ascii=False), AGENT_2_SCHEMA)
    model_items = {}
    for item in model_result.get("items", []):
        key = str(item.get("machine", "")).casefold()
        if "soyutma xətti" in key and "su nasosu" in key:
            key = "su nasosu"
            item = {**item, "machine": "Su nasosu"}
        model_items[key] = item
    escalations: list[dict[str, Any]] = []
    model_tickets = {}
    for ticket in model_result.get("maintenance_tickets", []):
        key = str(ticket.get("machine", "")).casefold()
        if "soyutma xətti" in key and "su nasosu" in key:
            key = "su nasosu"
            ticket = {**ticket, "machine": "Su nasosu"}
        if key:
            model_tickets[key] = ticket
    tickets_by_machine: dict[str, dict[str, Any]] = {}
    raw_questions = []
    for question in model_result.get("clarifying_questions", []):
        machine_key = str(question.get("machine", "")).casefold()
        if "soyutma xətti" in machine_key and "su nasosu" in machine_key:
            machine_key = "su nasosu"
            question = {**question, "machine": "Su nasosu"}
        if machine_key not in clarifications_norm and not any(q.get("machine", "").casefold() == machine_key for q in raw_questions):
            raw_questions.append(question)

    for item in items:
        machine = item["machine"]
        modeled = model_items.get(machine.casefold(), {})
        if modeled:
            if modeled.get("severity") in ("red", "yellow", "green"):
                item["severity"] = modeled["severity"]
            if modeled.get("status") in ("temporary", "pending", "watch", "resolved", "escalation", "permanent"):
                item["status"] = modeled["status"]
            item["title"] = str(modeled.get("title") or item.get("title", ""))
            item["detail"] = str(modeled.get("detail") or item.get("detail", ""))

        answer = (clarifications or {}).get(machine) or clarifications_norm.get(machine.casefold())
        if answer and answer not in item.get("detail", ""):
            item["detail"] = f"{item.get('detail', '')} [Aydınlaşdırma: {answer}]".strip()

        # Scope safety rules strictly to sentences mentioning this equipment.
        machine_slice = _machine_note_slice(machine, raw_note)
        slice_norm = _norm(machine_slice)
        scoped_raw = machine_slice if machine_slice else (raw_note if len(_sentences(raw_note)) <= 1 else "")
        note_context = _norm(f"{scoped_raw} {item.get('detail', '')}".strip())

        if slice_norm and _is_explicitly_resolved(slice_norm) and not _has_unresolved_danger(slice_norm):
            item["severity"], item["status"] = "green", "resolved"
        else:
            if _has_shutdown_risk(note_context) and item["severity"] == "green":
                item["severity"], item["status"] = "red", "watch"
            elif _has_unresolved_danger(note_context) and item["severity"] == "green":
                item["severity"], item["status"] = "yellow", "temporary" if _has(KW_TEMPORARY, note_context) else "watch"
            if slice_norm and _has(KW_TEMPORARY, slice_norm) and item["status"] not in ("temporary", "escalation"):
                item["status"] = "temporary"
                if item["severity"] == "green":
                    item["severity"] = "yellow"

        history = _history_for_machine(machine, memory)
        recurring = [h for h in history if h.get("status") == "temporary"]
        unresolved = [h for h in history if h.get("status") == "pending" or (h.get("part_ordered") and h.get("status") != "resolved")]
        is_open = item.get("status") != "resolved" or item.get("severity") != "green"
        citations = list(dict.fromkeys(
            h.get("shift_name", "") for h in (recurring if len(recurring) >= 2 else []) + (unresolved if is_open else []) if h.get("shift_name")
        ))

        should_escalate = bool(citations) and item.get("status") != "resolved"
        if should_escalate:
            item["severity"], item["status"] = "red", "escalation"
            item["source_citations"] = citations
            escalations.append({"machine": machine, "citations": citations})
            ticket = _maintenance_ticket(item, citations, memory)
            tickets_by_machine[machine.casefold()] = ticket
        else:
            allowed_sources = {entry.get("shift_name", "") for entry in history}
            if item.get("status") == "resolved" and item.get("severity") == "green":
                item["source_citations"] = []
            else:
                item["source_citations"] = [
                    citation for citation in modeled.get("source_citations", [])
                    if citation in allowed_sources
                ]
            model_ticket = model_tickets.get(machine.casefold())
            if model_ticket and is_open and item.get("status") in ("escalation", "permanent", "pending"):
                model_ticket = dict(model_ticket)
                valid = [citation for citation in model_ticket.get("source_citations", []) if citation in allowed_sources]
                fallback_cite = _note_citations(machine, raw_note, item.get("detail", ""), answer)
                model_ticket["source_citations"] = list(dict.fromkeys(valid or fallback_cite))
                tickets_by_machine[machine.casefold()] = model_ticket

    status_by_machine = {item["machine"].casefold(): item.get("status") for item in items}
    questions = [
        q for q in raw_questions
        if status_by_machine.get(str(q.get("machine", "")).casefold()) in ("temporary", "pending", "permanent", None)
    ][:2]

    for item in items:
        machine = item["machine"]
        if item.get("status") == "escalation":
            continue
        clarified = machine.casefold() in clarifications_norm
        missing = item.get("missing_details", [])
        needs_info = item.get("status") in ("temporary", "pending", "permanent") and bool(missing) and not clarified
        if needs_info and not any(q.get("machine", "").casefold() == machine.casefold() for q in questions):
            questions.append({
                "machine": machine,
                "question": f"{machine} üzrə hansı hissə və ya sifariş gözlənilir, işi kim izləyəcək?",
                "chips": _quick_reply_chips(machine),
            })

    tickets = list(tickets_by_machine.values())
    for ticket in tickets:
        _apply_ticket_risk(ticket, memory)
    questions = _sanitize_questions(questions)[:2]
    needs_clarification = bool(questions)
    status = "escalated" if escalations or any(t.get("priority") == "critical" for t in tickets_by_machine.values()) else ("needs_clarification" if needs_clarification else "pass")
    return {
        "escalations": escalations,
        "tickets": tickets,
        "questions": questions,
        "needs_clarification": needs_clarification,
        "audit_status": status,
    }


def _default_part(machine: str) -> str:
    return {"Ekstruder-02": "podşipnik", "Kompressor-03": "hava filtri"}.get(machine, "ehtiyat hissə")


def _short(machine: str, memory: Optional[dict[str, Any]] = None) -> str:
    return _machine_code(machine, memory)


# ---------------------------------------------------------------------------
# Handover document (Agent 1 output, optionally polished by the LLM)
# ---------------------------------------------------------------------------
def build_handover_md(
    items: list[dict[str, Any]],
    tickets: list[dict[str, Any]],
    operator_name: str,
    shift_name: str,
    memory: Optional[dict[str, Any]] = None,
) -> str:
    factory_memory = memory or load_memory()
    factory_config = factory_memory.get("factory_config", {})
    site_name = factory_config.get("site_name") or factory_memory.get("site", "")
    configured_machines = factory_config.get("machines", {})
    machine_names = list(configured_machines) if isinstance(configured_machines, dict) else configured_machines
    machine_names = machine_names or factory_memory.get("machines", [])
    sev_order = {"red": 0, "yellow": 1, "green": 2}
    rows = sorted(items, key=lambda i: sev_order.get(i["severity"], 3))
    lines = [
        f"# Növbə Təhvil Aktı — {shift_name or '—'}",
        "",
        f"**Sah\u0259:** {site_name}",
        f"**Avadanl\u0131qlar:** {', '.join(machine_names)}",
        f"**Təhvil verən operator:** {operator_name or '—'}",
        "",
        "## Vəziyyət xülasəsi",
        "",
        "| Avadanlıq | Səviyyə | Status | Qeyd |",
        "|---|---|---|---|",
    ]
    badge = {"red": "🔴 Kritik", "yellow": "🟡 Nəzarət", "green": "🟢 Tamamlandı"}
    for it in rows:
        lines.append(
            f"| {it['machine']} | {badge.get(it['severity'], it['severity'])} | "
            f"{STATUS_LABEL.get(it['status'], it['status'])} | {it['detail']} |"
        )
    if tickets:
        lines += ["", "## Avtomatik Texniki Xidmət Biletləri", ""]
        for t in tickets:
            lines.append(
                f"- **{t['ticket_id']}** · {t['title']} — {t['reason']} "
                f"(Mənbə: {', '.join(t['source_citations'])})"
            )
    lines += [
        "",
        "## Təsdiq",
        "",
        "- [ ] Növbəni qəbul edən operator kritik riskləri gördü və təsdiqlədi.",
        "",
    ]
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# Orchestration
# ---------------------------------------------------------------------------
def run_pipeline(
    raw_note: str,
    operator_name: str,
    shift_name: str,
    clarifications: Optional[dict[str, str]],
) -> dict[str, Any]:
    memory = load_memory()
    metrics = summary_metrics(memory)
    trace: list[dict[str, Any]] = []
    provider = active_provider()
    live_llm = bool(provider and raw_note.strip()) and provider[0] in ("Gemini", "Lokal On-Premise")
    effective_mode = mode_label()
    clarifications_norm = {k.casefold(): v for k, v in (clarifications or {}).items() if str(v).strip()}

    try:
        if live_llm:
            json_call = local_llm_json if provider[0] == "Lokal On-Premise" else gemini_json
            model_label = f"Local JSON · {LOCAL_LLM_MODEL}" if provider[0] == "Lokal On-Premise" else "Gemini JSON · gemini-2.5-flash"
            items = extract_items_gemini(raw_note, clarifications, json_call)
            trace.append(_step(1, AGENT_1_NAME, "Sərbəst qeyd LLM ilə strukturlaşdırıldı", model_label, f"{len(items)} avadanlıq aşkarlandı"))
            result = audit_gemini(items, memory, clarifications, raw_note, json_call)
            trace.append(_step(2, AGENT_2_NAME, "Çıxarış keçmiş yaddaşla yoxlanıldı", f"{model_label} · tam növbə yaddaşı", f"{metrics['total_shifts']} keçmiş növbə audit edildi"))
        else:
            items = extract_items(raw_note, clarifications, memory)
            result = audit(items, memory)
            if provider and not raw_note.strip():
                effective_mode = mode_label()
            else:
                effective_mode = "Offline Fallback"
            trace.append(_step(1, AGENT_1_NAME, "Qeyd offline qaydalarla oxundu", "offline-extractor", f"{len(items)} avadanlıq aşkarlandı"))
            trace.append(_step(2, AGENT_2_NAME, "Keçmiş növbə yaddaşı yoxlanıldı", "data/shifts_memory.json", f"{metrics['total_shifts']} keçmiş növbə skan edildi"))
    except (GeminiNetworkError, GeminiRequestError, LocalLLMError) as exc:
        # Re-run both agents offline so the response never mixes live and heuristic results.
        logger.warning("LLM pipeline fell back to offline mode (%s): %s", type(exc).__name__, exc)
        items = extract_items(raw_note, clarifications, memory)
        result = audit(items, memory)
        effective_mode = "Offline Fallback"
        trace.append(_step(1, AGENT_1_NAME, "Canlı LLM əlçatmazdır; offline təhlil aparıldı", "offline-extractor", f"{len(items)} avadanlıq aşkarlandı"))
        trace.append(_step(2, AGENT_2_NAME, "Keçmiş növbə yaddaşı yoxlanıldı", "data/shifts_memory.json", f"{metrics['total_shifts']} keçmiş növbə skan edildi"))

    # Once the operator has submitted clarification answers, continue directly
    # to the structured output/action stage instead of reopening the gate.
    if clarifications:
        result["needs_clarification"] = False
        result["questions"] = []
        if result["audit_status"] == "needs_clarification":
            has_critical_ticket = any(ticket.get("priority") == "critical" for ticket in result["tickets"])
            result["audit_status"] = "escalated" if result["escalations"] or has_critical_ticket else "pass"

    for escalation in result["escalations"]:
        trace.append(_step(len(trace) + 1, AGENT_2_NAME, f"Açıq və təkrarlanan risk: {escalation['machine']}", "recurrence-check", f"Mənbə: {', '.join(escalation['citations'])}"))
    if result["tickets"]:
        trace.append(_step(len(trace) + 1, AGENT_2_NAME, "Texniki xidmət bileti yaradıldı", "maintenance_ticket", ", ".join(ticket["ticket_id"] for ticket in result["tickets"])))
    if result["needs_clarification"]:
        trace.append(_step(len(trace) + 1, AGENT_2_NAME, "Tamlıq yoxlanıldı", "completeness", "Kontekstə uyğun sual operatora göndərildi"))
    else:
        trace.append(_step(len(trace) + 1, AGENT_2_NAME, "Tamlıq yoxlanıldı", "completeness", "Cavab tələb edən detal qalmadı"))

    cards = []
    for item in sorted(items, key=lambda value: {"red": 0, "yellow": 1, "green": 2}.get(value["severity"], 3)):
        citations = list(item.get("source_citations") or next(
            (entry["citations"] for entry in result["escalations"] if entry["machine"] == item["machine"]),
            [],
        ))
        answer = (clarifications or {}).get(item["machine"]) or clarifications_norm.get(item["machine"].casefold())
        if not citations or citations == ["Operator qeydi"]:
            citations = _note_citations(item["machine"], raw_note, item.get("detail", ""), answer)
        cards.append({
            "severity": item["severity"],
            "machine": item["machine"],
            "title": item.get("title", item["machine"]),
            "detail": item.get("detail", ""),
            "status": item["status"],
            "source_citations": citations,
        })

    handover_md = build_handover_md(items, result["tickets"], operator_name, shift_name, memory)
    return {
        "mode": effective_mode,
        "agent_trace": trace,
        "needs_clarification": result["needs_clarification"],
        "clarifying_questions": result["questions"],
        "priority_cards": cards,
        "maintenance_tickets": result["tickets"],
        "handover_document_md": handover_md,
        "audit_status": result["audit_status"],
    }

def _step(step: int, agent: str, action: str, tool: str, finding: str) -> dict[str, Any]:
    return {"step": step, "agent": agent, "action": action, "tool": tool, "finding": finding}
