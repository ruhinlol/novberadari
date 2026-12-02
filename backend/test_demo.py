"""End-to-end regression checks for the NövbəRadarı demo API.

Run from the repository root with backend/.venv/Scripts/python -m unittest backend.test_demo.
The suite resets the shared demo memory to its checked-in seed before and after
running so a confirmed test shift never remains in the demo data.
"""
from __future__ import annotations

from datetime import date
import json
import socket
import subprocess
import sys
import shutil
import tempfile
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
ROOT_DIR = BACKEND_DIR.parent
DATA_DIR = ROOT_DIR / "data"
SEED_PATH = DATA_DIR / "shifts_memory.seed.json"
JSON_PATH = DATA_DIR / "shifts_memory.json"
MD_PATH = DATA_DIR / "shifts_memory.md"
sys.path.insert(0, str(BACKEND_DIR))

from memory import _render_md  # noqa: E402


class ApiResponse:
    def __init__(self, status_code: int, body: bytes):
        self.status_code = status_code
        self.text = body.decode("utf-8", errors="replace")

    def json(self) -> dict:
        return json.loads(self.text)


class ApiClient:
    def __init__(self, base_url: str):
        self.base_url = base_url

    def request(self, method: str, path: str, payload: dict | None = None) -> ApiResponse:
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        request = urllib.request.Request(
            self.base_url + path, data=data, method=method,
            headers={"Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return ApiResponse(response.status, response.read())
        except urllib.error.HTTPError as error:
            return ApiResponse(error.code, error.read())

    def get(self, path: str) -> ApiResponse:
        return self.request("GET", path)

    def post(self, path: str, json: dict) -> ApiResponse:
        return self.request("POST", path, json)


class DemoEndToEndTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.temp_dir = Path(tempfile.mkdtemp(prefix="novberadari-test-memory-"))
        shutil.copyfile(SEED_PATH, cls.temp_dir / "shifts_memory.seed.json")
        shutil.copyfile(DATA_DIR / "presets.json", cls.temp_dir / "presets.json")
        cls.seed = json.loads((cls.temp_dir / "shifts_memory.seed.json").read_text(encoding="utf-8"))
        sock = socket.socket()
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
        sock.close()
        child_env = dict(__import__("os").environ)
        child_env["NOBVERADARI_DATA_DIR"] = str(cls.temp_dir)
        # Keep the contract regression suite deterministic and cost-free; the
        # separate live HTTP scenario verifies the configured Gemini path.
        child_env["GEMINI_API_KEY"] = ""
        child_env["LOCAL_LLM_URL"] = ""
        cls.server = subprocess.Popen(
            [str(BACKEND_DIR / ".venv" / "Scripts" / "python.exe"), "-m", "uvicorn",
             "main:app", "--app-dir", str(BACKEND_DIR), "--host", "127.0.0.1", "--port", str(port)],
            cwd=BACKEND_DIR,
            env=child_env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        cls.client = ApiClient(f"http://127.0.0.1:{port}")
        for _ in range(50):
            if cls.server.poll() is not None:
                raise RuntimeError("uvicorn test server exited before startup")
            try:
                if cls.client.get("/api/health").status_code == 200:
                    break
            except Exception:
                time.sleep(0.1)
        else:
            cls.server.terminate()
            raise RuntimeError("uvicorn test server did not become ready")
        cls.preset = next(
            preset for preset in cls.client.get("/api/presets").json()["presets"]
            if preset["id"] == "main_demo"
        )

    def setUp(self) -> None:
        self.restore_clean_memory()

    @classmethod
    def tearDownClass(cls) -> None:
        try:
            cls.restore_clean_memory()
        finally:
            cls.server.terminate()
            cls.server.wait(timeout=5)
            shutil.rmtree(cls.temp_dir, ignore_errors=True)

    @classmethod
    def restore_clean_memory(cls) -> None:
        (cls.temp_dir / "shifts_memory.json").write_text(
            json.dumps(cls.seed, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        (cls.temp_dir / "shifts_memory.md").write_text(_render_md(cls.seed), encoding="utf-8")

    def analyze(self, preset: dict, **extra: object) -> dict:
        response = self.client.post(
            "/api/analyze",
            json={
                "raw_note": preset["raw_note"],
                "operator_name": preset["operator_name"],
                "shift_name": preset["shift_name"],
                **extra,
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_health_presets_and_baseline_history(self) -> None:
        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json().get("status"), "ok")

        response = self.client.get("/api/presets")
        self.assertEqual(response.status_code, 200)
        presets = response.json()["presets"]
        self.assertGreaterEqual(len(presets), 2)
        for preset in presets:
            for field in ("label", "description", "operator_name", "shift_name", "raw_note"):
                self.assertTrue(preset[field].strip(), f"{preset['id']} missing {field}")
                self.assertTrue(any(ch in preset[field] for ch in "əöüğşıçƏÖÜĞŞİÇ"), field)

        history = self.client.get("/api/history")
        self.assertEqual(history.status_code, 200)
        self.assertEqual([s["shift_id"] for s in history.json()["shifts"]], [101, 102, 103])
        self.assertEqual(history.json()["site"], self.seed["factory_config"]["site_name"])
        self.assertEqual(history.json()["machines"], list(self.seed["factory_config"]["machines"]))

    def test_transcribe_accepts_json_and_rejects_empty_audio(self) -> None:
        response = self.client.post("/api/transcribe", json={"audio_base64": "", "mime_type": "audio/webm"})
        self.assertEqual(response.status_code, 400)
        self.assertIn("boşdur", response.json()["detail"])

    def test_main_demo_escalates_and_requests_clarification(self) -> None:
        result = self.analyze(self.preset)
        agents = {step["agent"] for step in result["agent_trace"]}
        self.assertTrue(any("Təhvil" in agent for agent in agents), agents)
        self.assertTrue(any("Readonly Audit" in agent for agent in agents), agents)
        extruder = next(c for c in result["priority_cards"] if c["machine"] == "Ekstruder-02")
        self.assertEqual((extruder["severity"], extruder["status"]), ("red", "escalation"))
        self.assertEqual(extruder["source_citations"], ["Növbə #101", "Növbə #102"])
        ticket = next(t for t in result["maintenance_tickets"] if t["ticket_id"] == "MT-EKS02")
        self.assertEqual(ticket["source_citations"], ["Növbə #101", "Növbə #102"])
        self.assertEqual(ticket["estimated_stop_hours"], 4)
        self.assertEqual(ticket["estimated_downtime_risk_azn"], 4000)
        self.assertTrue(result["needs_clarification"])
        self.assertTrue(any(q["machine"] == "Kəsici Blok-01" for q in result["clarifying_questions"]), result["clarifying_questions"])

    def test_clarification_pass_completes_and_audits(self) -> None:
        result = self.analyze(
            self.preset,
            clarifications={"Kəsici Blok-01": "Bıçaq dəyişdi, sifariş verildi"},
        )
        self.assertFalse(result["needs_clarification"])
        self.assertEqual(result["clarifying_questions"], [])
        self.assertEqual(result["audit_status"], "escalated")
        doc = result["handover_document_md"]
        for fragment in ("Vəziyyət xülasəsi", "Ekstruder-02", "Kəsici Blok-01", "Kompressor-03", "Təsdiq", "MT-EKS02"):
            self.assertIn(fragment, doc)

    def test_clean_shift_has_no_critical_escalation_and_passes_audit(self) -> None:
        clean = next(p for p in self.client.get("/api/presets").json()["presets"] if p["id"] == "clean_shift")
        result = self.analyze(clean)
        self.assertFalse(result["needs_clarification"])
        self.assertEqual(result["audit_status"], "pass")
        self.assertFalse(any(c["severity"] == "red" or c["status"] == "escalation" for c in result["priority_cards"]))
        self.assertEqual(result["maintenance_tickets"], [])

    def test_empty_short_and_unrecognized_notes_are_handled(self) -> None:
        for note in ("", "Salam", "Naməlum nasosda problem var"):
            with self.subTest(note=note):
                response = self.client.post("/api/analyze", json={"raw_note": note, "operator_name": "Test", "shift_name": "Növbə #104"})
                self.assertEqual(response.status_code, 200, response.text)
                self.assertIn("agent_trace", response.json())

    def test_decimal_and_unlisted_equipment_are_preserved_offline(self) -> None:
        note = (
            "Kompressor-03-ün filtri hələ gəlməyib, təzyiq 6.2 bar-a düşüb, "
            "axşama qədər çatmasa xətt dayana bilər. Soyutma xəttində su nasosu "
            "səs edir, müvəqqəti klapanı sıxdıq amma ustaya demək lazımdır."
        )
        result = self.analyze({
            "raw_note": note,
            "operator_name": "Test operator",
            "shift_name": "Növbə #104",
        })
        by_machine = {card["machine"]: card for card in result["priority_cards"]}
        self.assertEqual(set(by_machine), {"Kompressor-03", "Soyutma xətti", "Su nasosu"})
        self.assertEqual(by_machine["Kompressor-03"]["severity"], "red")
        self.assertIn("6.2 bar", by_machine["Kompressor-03"]["detail"])
        self.assertEqual(by_machine["Su nasosu"]["severity"], "yellow")
        pump_question = next(q for q in result["clarifying_questions"] if q["machine"] == "Su nasosu")
        self.assertEqual(pump_question["chips"], [
            "Hissə sifariş olunub",
            "Ustaya məlumat verilib",
            "Müvəqqəti tənzimləmə, hissə lazım deyil",
        ])

        clarified = self.analyze({
            "raw_note": note,
            "operator_name": "Test operator",
            "shift_name": "Növbə #104",
        }, clarifications={"Su nasosu": "Ustaya məlumat verilib"})
        self.assertFalse(clarified["needs_clarification"])
        self.assertEqual(clarified["clarifying_questions"], [])

    def test_confirm_appends_104_then_restores_seed(self) -> None:
        result = self.analyze(self.preset, clarifications={"Kəsici Blok-01": "Bıçaq dəyişdi, sifariş verildi"})
        response = self.client.post("/api/confirm", json={
            "shift_name": "Növbə #104",
            "operator_name": "Test operator",
            "operator_out": self.preset["operator_name"],
            "priority_cards": result["priority_cards"],
            "maintenance_tickets": result["maintenance_tickets"],
            "handover_document_md": result["handover_document_md"],
        })
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["total_shifts"], 4)
        saved_shift = json.loads((self.temp_dir / "shifts_memory.json").read_text(encoding="utf-8"))["shifts"][-1]
        self.assertEqual(saved_shift["shift_id"], 104)
        self.assertEqual(saved_shift["date"], date.today().isoformat())
        self.assertTrue(all(card.get("source_citations") for card in result["priority_cards"]))
        self.assertIn("Növbə #104", (self.temp_dir / "shifts_memory.md").read_text(encoding="utf-8"))
        self.restore_clean_memory()
        self.assertEqual([s["shift_id"] for s in json.loads((self.temp_dir / "shifts_memory.json").read_text(encoding="utf-8"))["shifts"]], [101, 102, 103])
        self.assertEqual((self.temp_dir / "shifts_memory.md").read_text(encoding="utf-8"), _render_md(self.seed))

    def test_gemini_request_error_falls_back_to_offline(self) -> None:
        import os
        from unittest.mock import patch
        import agents
        import llm

        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "dummy-key", "LOCAL_LLM_URL": ""}),
            patch.object(agents, "gemini_json", side_effect=llm.GeminiRequestError("HTTP 400: bad schema")),
        ):
            result = agents.run_pipeline(
                self.preset["raw_note"],
                self.preset["operator_name"],
                self.preset["shift_name"],
                None,
            )
        self.assertEqual(result["mode"], "Offline Fallback")
        self.assertEqual(result["audit_status"], "escalated")
        self.assertTrue(any(c["machine"] == "Ekstruder-02" and c["status"] == "escalation" for c in result["priority_cards"]))


if __name__ == "__main__":
    unittest.main(verbosity=2)
