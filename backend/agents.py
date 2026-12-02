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

from typing import Any, Optional

from memory import STATUS_LABEL, load_memory, summary_metrics
from llm import mode_label, polish_handover

# --- machine aliases → canonical id -----------------------------------------
MACHINES = {
    "Ekstruder-02": ["ekstruder-02", "ekstruder 02", "ekstruder02", "ekstruder"],
    "Kəsici Blok-01": ["kəsici blok-01", "kəsici blok 01", "kəsici blok", "kəsici", "kesici"],
    "Kompressor-03": ["kompressor-03", "kompressor 03", "kompressor03", "kompressor"],
}

# --- keyword banks (lowercase) ----------------------------------------------
KW_TEMPORARY = ["müvəqqəti", "yağla", "yağlad", "hələlik", "keçici", "hələ işləyir", "hələ də işləyir"]
KW_CRITICAL = ["vibrasiya", "qızdı", "qızma", "qızır", "nasazlıq", "səs verdi", "titrəyir", "titrəmə"]
KW_RESOLVED = ["həll etdik", "həll olundu", "normaldır", "problemsiz", "qaydasındadır", "sabit", "düzəltdik tam", "bağlandı"]
KW_WATCH = ["nəzarət", "kütləşmə", "kütləşib", "bir az", "izlə", "yoxlanılsın", "diqqət"]
KW_PART = ["podşipnik", "filtr", "bıçaq", "ehtiyat hissə", "hissə"]
KW_ORDER = ["sifariş", "order", "sifarişi verildi", "sifariş olundu"]


def _norm(text: str) -> str:
    return text.lower().replace("i̇", "i")


def _sentences(text: str) -> list[str]:
    raw = text.replace("\n", ". ")
    parts: list[str] = []
    buf = ""
    for ch in raw:
        buf += ch
        if ch in ".!?;":
            if buf.strip():
                parts.append(buf.strip())
            buf = ""
    if buf.strip():
        parts.append(buf.strip())
    return parts


def _machine_sentences(machine_aliases: list[str], sentences: list[str]) -> list[str]:
    hits = []
    for s in sentences:
        sl = _norm(s)
        if any(alias in sl for alias in machine_aliases):
            hits.append(s)
    return hits


def _has(bank: list[str], text_l: str) -> bool:
    return any(k in text_l for k in bank)


# ---------------------------------------------------------------------------
# Agent 1 — Təhvil Hazırlayıcı
# ---------------------------------------------------------------------------
def extract_items(raw_note: str, clarifications: Optional[dict[str, str]]) -> list[dict[str, Any]]:
    sentences = _sentences(raw_note)
    clarifications = clarifications or {}
    items: list[dict[str, Any]] = []

    for machine, aliases in MACHINES.items():
        mention = _machine_sentences(aliases, sentences)
        if not mention:
            continue
        blob = _norm(" ".join(mention))

        is_temp = _has(KW_TEMPORARY, blob)
        is_crit = _has(KW_CRITICAL, blob)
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
                    "ticket_id": f"MT-{_short(item['machine'])}",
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


def _default_part(machine: str) -> str:
    return {"Ekstruder-02": "podşipnik", "Kompressor-03": "hava filtri"}.get(machine, "ehtiyat hissə")


def _short(machine: str) -> str:
    codes = {"Ekstruder-02": "EKS02", "Kəsici Blok-01": "KSB01", "Kompressor-03": "KMP03"}
    return codes.get(machine, machine.replace("ə", "e").replace(" ", "").upper()[:5])


# ---------------------------------------------------------------------------
# Handover document (Agent 1 output, optionally polished by the LLM)
# ---------------------------------------------------------------------------
def build_handover_md(
    items: list[dict[str, Any]],
    tickets: list[dict[str, Any]],
    operator_name: str,
    shift_name: str,
) -> str:
    sev_order = {"red": 0, "yellow": 1, "green": 2}
    rows = sorted(items, key=lambda i: sev_order.get(i["severity"], 3))
    lines = [
        f"# Növbə Təhvil Aktı — {shift_name or '—'}",
        "",
        f"**Sahə:** AzPolimer İstehsalat — Xətt №2",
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

    # --- Agent 1 ---
    items = extract_items(raw_note, clarifications)
    n_red = sum(1 for i in items if i["severity"] == "red")
    n_yellow = sum(1 for i in items if i["severity"] == "yellow")
    n_green = sum(1 for i in items if i["severity"] == "green")
    trace.append(_step(1, "Təhvil Hazırlayıcı", "Xam qeyd oxundu", "raw_note",
                       f"{len(items)} avadanlıq aşkarlandı"))
    trace.append(_step(2, "Təhvil Hazırlayıcı", "Elementlər səviyyəyə görə qruplaşdırıldı",
                       "extractor",
                       f"{n_red} kritik · {n_yellow} nəzarət · {n_green} tamamlandı"))

    # --- Agent 2 (read-only) ---
    trace.append(_step(3, "Readonly Audit & Risk Radarı", "Keçmiş növbə yaddaşı yoxlanıldı",
                       "data/shifts_memory.json",
                       f"{metrics['total_shifts']} keçmiş növbə skan edildi"))
    result = audit(items, memory)

    for esc in result["escalations"]:
        trace.append(_step(len(trace) + 1, "Readonly Audit & Risk Radarı",
                           f"Təkrarlanan müvəqqəti düzəliş: {esc['machine']}",
                           "recurrence-check",
                           f"Mənbə: {', '.join(esc['citations'])} → KRİTİK ESKALASİYA"))
    if result["tickets"]:
        trace.append(_step(len(trace) + 1, "Readonly Audit & Risk Radarı",
                           "Texniki xidmət bileti yaradıldı", "maintenance_ticket",
                           ", ".join(t["ticket_id"] for t in result["tickets"])))
    if result["needs_clarification"]:
        miss = ", ".join(q["machine"] for q in result["questions"])
        trace.append(_step(len(trace) + 1, "Readonly Audit & Risk Radarı",
                           "Tamlıq yoxlanıldı — çatışmayan detal", "completeness",
                           f"{miss}: hissə/sifariş məlumatı yoxdur → aydınlaşdırıcı sual"))
    else:
        trace.append(_step(len(trace) + 1, "Readonly Audit & Risk Radarı",
                           "Tamlıq yoxlanıldı", "completeness",
                           "Çatışmayan kritik detal yoxdur"))

    # --- priority cards ---
    cards = []
    for it in sorted(items, key=lambda i: {"red": 0, "yellow": 1, "green": 2}.get(i["severity"], 3)):
        citations = next((e["citations"] for e in result["escalations"]
                          if e["machine"] == it["machine"]), [])
        cards.append({
            "severity": it["severity"],
            "machine": it["machine"],
            "title": it["title"],
            "detail": it["detail"],
            "status": it["status"],
            "source_citations": citations,
        })

    handover_md = build_handover_md(items, result["tickets"], operator_name, shift_name)
    polished = polish_handover(
        handover_md,
        context=f"Növbə {shift_name}, operator {operator_name}. "
                f"{n_red} kritik, {n_yellow} nəzarət, {n_green} tamamlandı.",
    )
    if polished:
        handover_md = polished
        trace.append(_step(len(trace) + 1, "Təhvil Hazırlayıcı",
                           "Sənəd LLM ilə səlisləşdirildi", mode_label(), "Mətn yeniləndi"))

    return {
        "mode": mode_label(),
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
