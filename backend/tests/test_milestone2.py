import unittest
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient

from app.main import analysis_cache, app, rate_limiter
from app.schemas import (
    CareerAnalysisReport,
    CourseRecommendation,
    PivotOption,
    TaskAutomationBreakdown,
)


def _sample_report() -> CareerAnalysisReport:
    return CareerAnalysisReport(
        summary="BS CS remains strong over 4 years if you pair fundamentals with AI systems skills.",
        ai_disruption_risk_score=32,
        risk_level="moderate",
        task_breakdown=TaskAutomationBreakdown(
            tasks_ai_will_automate=["Boilerplate CRUD coding", "Basic unit test scaffolding"],
            tasks_staying_human=["System architecture", "Ambiguous product trade-offs"],
        ),
        future_scope_outlook="High demand for engineers who can integrate, evaluate, and secure AI systems.",
        worth_it_verdict="worth_it_with_upskilling",
        verdict_explanation="Keep your CS degree, but shift focus from syntax memorization to systems & AI engineering.",
        pivot_options=[
            PivotOption(
                role_title="AI Systems Engineer",
                why_it_fits="Builds directly on Python and CS fundamentals.",
                demand_outlook="high_growth",
                skills_to_add=["FastAPI", "Evals", "Vector Databases"],
            )
        ],
        recommended_courses=[
            CourseRecommendation(
                title="AI Python for Beginners",
                platform="DeepLearning.AI",
                url="https://www.deeplearning.ai/short-courses/ai-python-for-beginners/",
                level="beginner",
                why_recommended="Bridges Python basics with practical LLM workflows.",
            )
        ],
        sources_used=["https://www.deeplearning.ai/short-courses/ai-python-for-beginners/"],
    )


class TestMilestone2(unittest.TestCase):
    def setUp(self) -> None:
        analysis_cache._store.clear()
        rate_limiter._hits.clear()
        self.client = TestClient(app)
        self.payload = {
            "current_status": "student",
            "current_role_or_field": "Computer Science",
            "degree_pursuing_or_completed": "BS CS",
            "current_skills": ["Python", "HTML"],
            "horizon_years": 4,
        }

    def test_health(self) -> None:
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "ok")

    def test_analyze_requires_nine_router_key(self) -> None:
        with patch("app.agent.pipeline.get_settings") as mock_settings:
            mock_settings.return_value.nine_router_api_key = ""
            res = self.client.post("/api/analyze", json=self.payload)
            self.assertEqual(res.status_code, 503)
            self.assertIn("NINE_ROUTER_API_KEY", res.json()["detail"])

    def test_analyze_success_and_cache(self) -> None:
        mock_report = _sample_report()
        with patch("app.main.run_career_pipeline", new=AsyncMock(return_value=mock_report)) as mock_fn:
            r1 = self.client.post("/api/analyze", json=self.payload)
            r2 = self.client.post("/api/analyze", json=self.payload)

            self.assertEqual(r1.status_code, 200)
            self.assertEqual(r2.status_code, 200)
            self.assertEqual(r1.json()["worth_it_verdict"], "worth_it_with_upskilling")
            # Second identical request must be served from cache
            self.assertEqual(mock_fn.await_count, 1)

    def test_rate_limiter_enforced_after_limit(self) -> None:
        mock_report = _sample_report()
        with patch("app.main.run_career_pipeline", new=AsyncMock(return_value=mock_report)):
            for i in range(10):
                payload = {**self.payload, "current_role_or_field": f"Role {i}"}
                res = self.client.post("/api/analyze", json=payload)
                self.assertEqual(res.status_code, 200)

            blocked = self.client.post(
                "/api/analyze",
                json={**self.payload, "current_role_or_field": "Role 11"},
            )
            self.assertEqual(blocked.status_code, 429)


if __name__ == "__main__":
    unittest.main()
