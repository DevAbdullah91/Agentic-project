from typing import Literal
from pydantic import BaseModel, Field


RegionCode = Literal["global", "pakistan", "usa", "uk", "uae", "india", "eu"]


class UserProfileRequest(BaseModel):
    """User's current academic/career profile for 3-4 year AI-era analysis."""

    current_status: Literal["student", "working", "career_switcher", "freelancer"] = Field(
        ...,
        description="Whether the user is currently studying, working, freelancing, or switching careers.",
    )
    current_role_or_field: str = Field(
        ...,
        min_length=2,
        max_length=120,
        description="Current job title or field of study (e.g., 'Junior Frontend Developer', 'BBA Student').",
    )
    degree_pursuing_or_completed: str | None = Field(
        default=None,
        max_length=120,
        description="Degree they are pursuing or hold (e.g., 'BS Computer Science', 'B.Com').",
    )
    current_skills: list[str] = Field(
        ...,
        min_length=1,
        max_length=20,
        description="List of the user's current technical or domain skills.",
    )
    horizon_years: int = Field(
        default=4,
        ge=1,
        le=10,
        description="Forecast horizon in years (1 to 10 years).",
    )
    region: RegionCode = Field(
        default="global",
        description="Target job market region for localized search and salary/demand outlook.",
    )
    goal: str | None = Field(
        default=None,
        max_length=250,
        description="Optional personal goal or concern (e.g., 'maximize salary', 'avoid AI replacement').",
    )


class TaskAutomationBreakdown(BaseModel):
    """Breakdown of which tasks AI automates vs. which remain human-led."""

    tasks_ai_will_automate: list[str] = Field(
        ...,
        description="Specific tasks in this role/field likely to be automated by AI.",
    )
    tasks_staying_human: list[str] = Field(
        ...,
        description="Tasks requiring human judgment, accountability, or physical/interpersonal presence.",
    )


class PivotOption(BaseModel):
    """Recommended adjacent or pivot role for better 3-4 year resilience."""

    role_title: str
    why_it_fits: str
    demand_outlook: Literal["high_growth", "steady_growth", "emerging"]
    skills_to_add: list[str]


class CourseRecommendation(BaseModel):
    """Grounded course or learning resource found via live web search."""

    title: str
    platform: str
    url: str
    level: Literal["beginner", "intermediate", "advanced"]
    why_recommended: str


class NewsArticle(BaseModel):
    """Live news or industry article related to the user's role/degree and AI trends."""

    title: str
    source: str
    url: str
    snippet: str
    published_date: str | None = None


class RoadmapPhase(BaseModel):
    """3-week execution block inside the 12-week learning & portfolio plan."""

    weeks: str = Field(..., description="e.g., 'Weeks 1–3', 'Weeks 4–6', 'Weeks 7–9', 'Weeks 10–12'")
    title: str
    focus_skills: list[str]
    deliverable: str = Field(..., description="Concrete project or milestone to complete in this phase.")
    hours_per_week: int = Field(default=6, ge=1, le=40)


class MarketRiskAnalysis(BaseModel):
    """Stage 2 output from the Market & Risk Analyst reasoning agent."""

    ai_disruption_risk_score: int = Field(..., ge=0, le=100)
    risk_level: Literal["low", "moderate", "high", "critical"]
    task_breakdown: TaskAutomationBreakdown
    future_scope_outlook: str = Field(
        ...,
        description="Detailed 3-4 year scope analysis for their degree/role.",
    )


class StrategyAndRoadmap(BaseModel):
    """Stage 3 output from the Career Strategist reasoning agent."""

    summary: str = Field(..., description="Direct, honest 2-3 sentence executive summary.")
    worth_it_verdict: Literal["worth_it_double_down", "worth_it_with_upskilling", "consider_pivoting"]
    verdict_explanation: str
    pivot_options: list[PivotOption] = Field(default_factory=list)
    recommended_courses: list[CourseRecommendation] = Field(default_factory=list)
    execution_roadmap: list[RoadmapPhase] = Field(default_factory=list)


class CareerAnalysisReport(BaseModel):
    """Final structured output assembled deterministically from all pipeline stages."""

    summary: str = Field(..., description="Direct, honest 2-3 sentence executive summary.")
    ai_disruption_risk_score: int = Field(
        ...,
        ge=0,
        le=100,
        description="0 = very low AI replacement risk, 100 = very high AI replacement risk.",
    )
    risk_level: Literal["low", "moderate", "high", "critical"]
    task_breakdown: TaskAutomationBreakdown
    future_scope_outlook: str = Field(
        ...,
        description="Detailed 3-4 year scope analysis for their degree/role.",
    )
    worth_it_verdict: Literal["worth_it_double_down", "worth_it_with_upskilling", "consider_pivoting"]
    verdict_explanation: str
    pivot_options: list[PivotOption] = Field(default_factory=list)
    recommended_courses: list[CourseRecommendation] = Field(default_factory=list)
    execution_roadmap: list[RoadmapPhase] = Field(default_factory=list)
    related_articles: list[NewsArticle] = Field(default_factory=list)
    sources_used: list[str] = Field(
        default_factory=list,
        description="Verified URLs from live search used to ground this report.",
    )
    active_integrations: list[str] = Field(
        default_factory=list,
        description="Real-world data sources used during this run (e.g. Serper, GitHub, Jina, O*NET, Adzuna, YouTube).",
    )


class FollowUpTurn(BaseModel):
    """A single Q&A message in the follow-up conversation."""

    role: Literal["user", "assistant"]
    content: str


class FollowUpRequest(BaseModel):
    """Grounded follow-up question about a previously generated CareerAnalysisReport."""

    profile: UserProfileRequest
    report: CareerAnalysisReport
    question: str = Field(..., min_length=2, max_length=500)
    history: list[FollowUpTurn] = Field(default_factory=list, max_length=10)


class FollowUpResponse(BaseModel):
    """Concise answer grounded in the user's generated report."""

    answer: str
