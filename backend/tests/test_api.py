"""API and scoring unit/integration tests for TeamForge backend (unittest + pytest compatible)."""

import json
from pathlib import Path
import sys
import unittest
from unittest.mock import MagicMock, patch
import urllib.error

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import Settings  # noqa: E402
from app.main import create_app, get_store  # noqa: E402
from app.roadmap import generate_project_roadmap  # noqa: E402


class TeamForgeApiTests(unittest.TestCase):
    """Covers health, seed counts, auth, 50/25/25 matching, join, and roadmap fallback."""

    def setUp(self) -> None:
        self.app = create_app()
        self.store = get_store(Settings())
        self.store.reset_seed()
        self.client = TestClient(self.app)

    def test_health_and_seed_counts(self) -> None:
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "ok")
        self.assertIn(data["storage_mode"], {"local_seeded", "supabase"})
        self.assertIn(data["llm_mode"], {"template_fallback", "gemini_live"})
        self.assertEqual(data["profiles_count"], 18)
        self.assertEqual(data["projects_count"], 6)

        profiles_resp = self.client.get("/api/profiles")
        self.assertEqual(profiles_resp.status_code, 200)
        profiles = profiles_resp.json()
        self.assertEqual(len(profiles), 18)
        roles = {p["primary_role"] for p in profiles}
        self.assertEqual(roles, {"Frontend", "Backend", "UI/UX", "AI/ML", "Mobile", "DevOps"})
        self.assertTrue(all(p.get("city") and p.get("state") and p.get("work_mode") and p.get("commitment") for p in profiles))

        projects_resp = self.client.get("/api/projects")
        self.assertEqual(projects_resp.status_code, 200)
        self.assertEqual(len(projects_resp.json()), 6)

    def test_demo_auth_and_invalid_bearer_rejection(self) -> None:
        resp = self.client.post("/api/auth/demo", json={"student_id": "stu-priya-nair"})
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertTrue(body["token"])
        self.assertEqual(body["student"]["id"], "stu-priya-nair")

        # Invalid Bearer token should be rejected with 401
        bad_resp = self.client.post(
            "/api/projects",
            headers={"Authorization": "Bearer invalid.jwt.token"},
            json={
                "title": "Blocked Project",
                "description": "Should fail auth verification before creation.",
                "track": "EdTech",
                "needed_roles": ["UI/UX"],
            },
        )
        self.assertEqual(bad_resp.status_code, 401)

    def test_create_profile_and_project(self) -> None:
        prof_resp = self.client.post(
            "/api/profiles",
            json={
                "name": "Diya Sawant",
                "college": "COEP Technological University",
                "department": "Computer Engineering",
                "year": "2nd Year",
                "primary_role": "AI/ML",
                "skills": ["PyTorch", "Python", "ML"],
                "availability_hours": 18,
                "availability_slots": ["Weekends"],
                "goal_type": "48h Hackathon",
                "preferred_tracks": ["EdTech"],
            },
        )
        self.assertEqual(prof_resp.status_code, 201)
        created_profile = prof_resp.json()
        self.assertEqual(created_profile["name"], "Diya Sawant")
        self.assertEqual(created_profile["roles"], ["AI/ML"])

        # Multi-role builder profile (Frontend + Backend + AI/ML)
        multi_resp = self.client.post(
            "/api/profiles",
            json={
                "name": "Aarav Multi",
                "college": "MIT college",
                "department": "Computer Science & Engineering",
                "year": "3rd Year",
                "roles": ["Frontend", "Backend", "AI/ML"],
                "skills": ["React", "FastAPI", "Python", "PyTorch"],
                "availability_hours": 24,
                "availability_slots": ["Weekday Evenings", "Weekends"],
                "goal_type": "48h Hackathon",
                "preferred_tracks": ["Campus Sustainability"],
            },
        )
        self.assertEqual(multi_resp.status_code, 201)
        multi_profile = multi_resp.json()
        self.assertEqual(multi_profile["roles"], ["Frontend", "Backend", "AI/ML"])
        self.assertEqual(multi_profile["primary_role"], "Frontend")

        # Confirm multi-role builder covers AI/ML gap on proj-ecotrack
        matches_resp = self.client.get("/api/projects/proj-ecotrack/matches")
        self.assertEqual(matches_resp.status_code, 200)
        by_id = {m["student"]["id"]: m for m in matches_resp.json()["matches"]}
        self.assertIn("AI/ML", by_id[multi_profile["id"]]["filled_roles"])
        self.assertGreaterEqual(by_id[multi_profile["id"]]["skill_gap_score"], 35)

        proj_resp = self.client.post(
            "/api/projects",
            json={
                "title": "Campus Transit Live",
                "description": "Real-time hostel shuttle ETA tracker with crowd reporting.",
                "track": "Campus Sustainability",
                "goal_type": "48h Hackathon",
                "owner_id": created_profile["id"],
                "needed_roles": ["Frontend", "UI/UX"],
                "required_skills": ["React", "Figma"],
            },
        )
        self.assertEqual(proj_resp.status_code, 201)
        created_project = proj_resp.json()
        self.assertEqual(created_project["owner_id"], created_profile["id"])
        self.assertIn("AI/ML", created_project["covered_roles"])
        self.assertEqual(created_project["needed_roles"], ["Frontend", "UI/UX"])

    def test_matcher_50_25_25_contrast_complementary_vs_duplicate(self) -> None:
        resp = self.client.get("/api/projects/proj-ecotrack/matches")
        self.assertEqual(resp.status_code, 200)
        payload = resp.json()
        self.assertEqual(payload["project_id"], "proj-ecotrack")
        self.assertEqual(payload["missing_roles"], ["UI/UX", "AI/ML"])

        by_id = {m["student"]["id"]: m for m in payload["matches"]}

        # Complementary UI/UX builder (Priya Nair) should score >= 75 and RECOMMENDED
        priya = by_id["stu-priya-nair"]
        self.assertGreaterEqual(priya["skill_gap_score"], 40)
        self.assertGreaterEqual(priya["total_pct"], 75)
        self.assertEqual(priya["status_tag"], "RECOMMENDED")
        self.assertIn("UI/UX", priya["filled_roles"])

        # Complementary AI/ML builder (Meera Deshmukh) should also be RECOMMENDED
        meera = by_id["stu-meera-deshmukh"]
        self.assertGreaterEqual(meera["skill_gap_score"], 40)
        self.assertGreaterEqual(meera["total_pct"], 75)
        self.assertEqual(meera["status_tag"], "RECOMMENDED")
        self.assertIn("AI/ML", meera["filled_roles"])

        # Duplicate React/Tailwind Frontend builder (Rohan Kulkarni) must score 0/50 and < 55
        rohan = by_id["stu-rohan-kulkarni"]
        self.assertEqual(rohan["skill_gap_score"], 0)
        self.assertLess(rohan["total_pct"], 55)
        self.assertEqual(rohan["status_tag"], "DUPLICATE STACK")
        self.assertEqual(rohan["filled_roles"], [])

        # Sum check: total_pct == skill_gap_score + availability_score + goal_score
        for match in payload["matches"]:
            self.assertEqual(
                match["total_pct"],
                match["skill_gap_score"] + match["availability_score"] + match["goal_score"],
            )

    def test_join_project_updates_roles_and_matches(self) -> None:
        join_resp = self.client.post(
            "/api/projects/proj-ecotrack/join",
            json={"student_id": "stu-priya-nair"},
        )
        self.assertEqual(join_resp.status_code, 200)
        updated = join_resp.json()
        self.assertIn("stu-priya-nair", updated["squad_member_ids"])
        self.assertIn("UI/UX", updated["covered_roles"])
        self.assertNotIn("UI/UX", updated["needed_roles"])

        # Re-running matches should exclude Priya and treat other UI/UX candidates as covered
        matches_resp = self.client.get("/api/projects/proj-ecotrack/matches")
        self.assertEqual(matches_resp.status_code, 200)
        matches_data = matches_resp.json()
        self.assertEqual(matches_data["missing_roles"], ["AI/ML"])
        match_ids = {m["student"]["id"] for m in matches_data["matches"]}
        self.assertNotIn("stu-priya-nair", match_ids)

    def test_roadmap_generation_fallback_and_gemini_mock(self) -> None:
        # 1. Default template fallback when GEMINI_API_KEY is absent
        resp = self.client.post(
            "/api/roadmap/generate",
            json={
                "project_id": "proj-ecotrack",
                "squad_member_ids": ["stu-aarav-sharma", "stu-priya-nair", "stu-meera-deshmukh"],
            },
        )
        self.assertEqual(resp.status_code, 200)
        roadmap = resp.json()
        self.assertEqual(roadmap["source"], "template_fallback")
        self.assertEqual(len(roadmap["days"]), 3)
        assigned_owners = {
            task["owner_name"]
            for day in roadmap["days"]
            for task in day["tasks"]
        }
        self.assertEqual(assigned_owners, {"Aarav Sharma", "Priya Nair", "Meera Deshmukh"})
        self.assertIn("Day 01", roadmap["markdown_plan"])

        # 2. Graceful fallback when GEMINI_API_KEY is set but Gemini request fails
        project = self.store.get_project("proj-ecotrack")
        members = [self.store.get_profile("stu-aarav-sharma"), self.store.get_profile("stu-priya-nair")]
        cfg = Settings(gemini_api_key="dummy-test-key")
        with patch("app.roadmap.urllib.request.urlopen", side_effect=urllib.error.URLError("timeout")):
            fallback_rm = generate_project_roadmap(project, [m for m in members if m], cfg)
        self.assertEqual(fallback_rm.source, "template_fallback")
        self.assertEqual(len(fallback_rm.days), 3)

        # 3. Valid Gemini JSON response is parsed and marked source="gemini_ai"
        mock_gemini_json = {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "text": json.dumps(
                                    {
                                        "architecture_summary": "FastAPI gateway serving EcoTrack vision inference and React squad dashboard.",
                                        "tech_stack": ["React", "FastAPI", "PyTorch", "Supabase"],
                                        "days": [
                                            {
                                                "day": 1,
                                                "label": "Day 01 // Setup & Schema",
                                                "milestone": "Repo & auth online",
                                                "tasks": [
                                                    {
                                                        "title": "Stand up FastAPI routes",
                                                        "owner_name": "Aarav Sharma",
                                                        "owner_role": "Backend",
                                                        "deliverable": "Working /health & /projects endpoints",
                                                        "estimated_hours": 4,
                                                    }
                                                ],
                                            },
                                            {
                                                "day": 2,
                                                "label": "Day 02 // UX & Vision",
                                                "milestone": "Core flow wired",
                                                "tasks": [
                                                    {
                                                        "title": "Design waste-triage UI",
                                                        "owner_name": "Priya Nair",
                                                        "owner_role": "UI/UX",
                                                        "deliverable": "Interactive Figma + Tailwind screens",
                                                        "estimated_hours": 5,
                                                    }
                                                ],
                                            },
                                            {
                                                "day": 3,
                                                "label": "Day 03 // Polish & Pitch",
                                                "milestone": "Live judge demo",
                                                "tasks": [
                                                    {
                                                        "title": "Verify end-to-end demo",
                                                        "owner_name": "Aarav Sharma",
                                                        "owner_role": "Backend",
                                                        "deliverable": "Zero-error deployment smoke check",
                                                        "estimated_hours": 3,
                                                    }
                                                ],
                                            },
                                        ],
                                    }
                                )
                            }
                        ]
                    }
                }
            ]
        }
        mock_resp = MagicMock()
        mock_resp.read.return_value = json.dumps(mock_gemini_json).encode("utf-8")
        mock_resp.__enter__.return_value = mock_resp
        with patch("app.roadmap.urllib.request.urlopen", return_value=mock_resp):
            live_rm = generate_project_roadmap(project, [m for m in members if m], cfg)
        self.assertEqual(live_rm.source, "gemini_ai")
        self.assertEqual(len(live_rm.days), 3)

    def test_cors_headers_for_vite_and_vercel(self) -> None:
        for origin in ("http://localhost:5173", "https://teamforge-app.vercel.app"):
            resp = self.client.options(
                "/health",
                headers={
                    "Origin": origin,
                    "Access-Control-Request-Method": "GET",
                },
            )
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.headers.get("access-control-allow-origin"), origin)


if __name__ == "__main__":
    unittest.main()
