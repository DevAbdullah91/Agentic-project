import asyncio
import json
import re
import time
from collections.abc import AsyncIterator
from typing import Any, TypeVar
from urllib.parse import urlparse
from agents import (
    Agent,
    AsyncOpenAI,
    OpenAIChatCompletionsModel,
    Runner,
    set_tracing_disabled,
)
from pydantic import BaseModel

from app.config import get_settings
from app.schemas import (
    CareerAnalysisReport,
    FollowUpRequest,
    MarketRiskAnalysis,
    NewsArticle,
    StrategyAndRoadmap,
    UserProfileRequest,
)
from app.tools.market_sources import (
    fetch_adzuna_market,
    fetch_github_repos,
    fetch_jina_course_preview,
    fetch_onet_tasks,
    fetch_youtube_courses,
)
from app.tools.web_search import run_news_search, run_web_search, verify_urls

set_tracing_disabled(disabled=True)

TModel = TypeVar("TModel", bound=BaseModel)

_MARKET_SCHEMA = json.dumps(MarketRiskAnalysis.model_json_schema(), indent=2)
_STRATEGY_SCHEMA = json.dumps(StrategyAndRoadmap.model_json_schema(), indent=2)

MARKET_ANALYST_INSTRUCTIONS = f"""You are the Market & AI Risk Analyst.
You do NOT call any tools or other agents. You reason strictly over the user profile and the pre-fetched web research, O*NET occupational tasks, and live hiring metrics provided.

Your job:
1. Estimate `ai_disruption_risk_score` (0-100) and `risk_level` (`low`, `moderate`, `high`, `critical`) based on concrete task exposure over the next 3-4 years.
2. Break down `tasks_ai_will_automate` vs `tasks_staying_human` specifically for their role/degree (incorporating O*NET tasks if provided).
3. Write a realistic, evidence-grounded `future_scope_outlook` for their 3-4 year horizon (incorporating live hiring/salary signals if provided).

Return ONLY a single valid JSON object matching this schema (no markdown fences, no extra text):
{_MARKET_SCHEMA}
"""

STRATEGIST_INSTRUCTIONS = f"""You are the Career Strategist & Learning Roadmap Planner.
You do NOT call any tools or other agents. You reason strictly over the user profile, the Market & AI Risk Analysis, and the pre-fetched course/GitHub/YouTube/Jina syllabus results provided.

Your job:
1. Deliver an honest `worth_it_verdict` (`worth_it_double_down`, `worth_it_with_upskilling`, or `consider_pivoting`) and `verdict_explanation`.
2. Recommend 2-3 realistic `pivot_options` (adjacent or upgraded roles) that leverage their existing skills/degree.
3. Select 3-5 `recommended_courses` from the provided web search, YouTube, or GitHub results.
   STRICT GROUNDING RULE: Every `url` in `recommended_courses` MUST appear verbatim in the provided search/YouTube/GitHub results. Never invent or modify a URL.
4. Build a concrete 4-phase `execution_roadmap` covering 12 weeks (`Weeks 1–3`, `Weeks 4–6`, `Weeks 7–9`, `Weeks 10–12`), each with `focus_skills`, a tangible `deliverable` (project/portfolio proof), and realistic `hours_per_week`.
5. Write a concise 2-3 sentence `summary`.

Return ONLY a single valid JSON object matching this schema (no markdown fences, no extra text):
{_STRATEGY_SCHEMA}
"""


def _extract_json_payload(raw_text: str) -> str:
    """Strip markdown fences or surrounding prose and extract the JSON object."""
    text = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, flags=re.DOTALL)
    if fence_match:
        return fence_match.group(1).strip()

    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        return text[start : end + 1]
    return text


def _build_model() -> OpenAIChatCompletionsModel:
    settings = get_settings()
    if not settings.nine_router_api_key:
        raise ValueError("NINE_ROUTER_API_KEY is not configured in .env")

    client = AsyncOpenAI(
        api_key=settings.nine_router_api_key,
        base_url=settings.nine_router_base_url,
    )
    return OpenAIChatCompletionsModel(
        model=settings.nine_router_model,
        openai_client=client,
    )


async def _run_reasoning_agent(
    name: str,
    instructions: str,
    prompt: str,
    schema_cls: type[TModel],
) -> TModel:
    """Execute a pure reasoning agent (no tools, no handoffs) with 1 JSON-repair retry."""
    agent = Agent(
        name=name,
        instructions=instructions,
        model=_build_model(),
    )

    last_error: Exception | None = None
    for attempt in range(2):
        run_input = (
            prompt
            if attempt == 0
            else f"{prompt}\n\nIMPORTANT: Fix previous JSON parse error ({last_error}). Return ONLY raw JSON."
        )
        result = await Runner.run(agent, input=run_input, max_turns=2)
        raw_output = str(result.final_output or "")
        try:
            return schema_cls.model_validate_json(_extract_json_payload(raw_output))
        except Exception as exc:
            last_error = exc

    raise ValueError(f"{name} failed to return valid {schema_cls.__name__}: {last_error}")


def _build_search_queries(profile: UserProfileRequest) -> dict[str, str]:
    """Deterministically construct focused queries from the user profile."""
    field = profile.current_role_or_field
    degree = profile.degree_pursuing_or_completed or field
    skills = ", ".join(profile.current_skills[:4])
    target_year = 2026 + profile.horizon_years
    region_hint = "" if profile.region == "global" else f" {profile.region}"

    return {
        "market": f"{degree} {field} AI automation job market outlook {target_year}{region_hint}",
        "pivots": f"best career pivot roles for {field} with {skills} in AI era{region_hint}",
        "courses": f"best online courses {field} {skills} AI skills site:coursera.org OR site:deeplearning.ai OR site:edx.org OR site:freecodecamp.org OR site:roadmap.sh",
        "news": f"{field} AI jobs automation future{region_hint}",
        "learning_topic": f"{field} {skills} AI",
    }


def _format_results(label: str, items: list[dict[str, str]]) -> str:
    if not items:
        return ""
    lines = [f"## {label}"]
    for i, item in enumerate(items, start=1):
        lines.append(f"{i}. {item['title']}\n   URL: {item['url']}\n   Snippet: {item['snippet']}")
    return "\n".join(lines) + "\n"


async def stream_career_pipeline(
    profile: UserProfileRequest,
) -> AsyncIterator[dict[str, Any]]:
    """Deterministic 4-stage pipeline with real-world labor & course APIs."""
    started_at = time.monotonic()
    settings = get_settings()

    # Validate config upfront before running searches
    _build_model()

    # Stage 1: Deterministic parallel fetch (Search + O*NET + Adzuna + YouTube + GitHub)
    queries = _build_search_queries(profile)
    yield {
        "type": "step",
        "step": "search",
        "label": "Fetching live web trends, O*NET tasks, Adzuna demand, YouTube & GitHub...",
        "elapsed": round(time.monotonic() - started_at, 1),
    }

    (
        market_res,
        pivot_res,
        course_res,
        news_res,
        onet_data,
        adzuna_data,
        yt_courses,
        gh_repos,
    ) = await asyncio.gather(
        run_web_search(queries["market"], max_results=5, region=profile.region),
        run_web_search(queries["pivots"], max_results=5, region=profile.region),
        run_web_search(queries["courses"], max_results=6, region="global"),
        run_news_search(queries["news"], max_results=5, region=profile.region),
        fetch_onet_tasks(profile.current_role_or_field),
        fetch_adzuna_market(profile.current_role_or_field, region=profile.region),
        fetch_youtube_courses(queries["learning_topic"]),
        fetch_github_repos(queries["learning_topic"]),
    )

    # Jina Reader syllabus preview on top 2 course URLs (free, no key needed)
    top_course_urls = [c["url"] for c in course_res[:2] if c.get("url")]
    jina_previews = await asyncio.gather(*[fetch_jina_course_preview(u) for u in top_course_urls])
    jina_blocks = [
        f"URL: {u}\nSyllabus/Page Preview:\n{txt}"
        for u, txt in zip(top_course_urls, jina_previews)
        if txt
    ]

    active_integrations: list[str] = [settings.search_provider.capitalize()]
    if onet_data.get("tasks"):
        active_integrations.append("O*NET")
    if adzuna_data.get("openings_count") is not None:
        active_integrations.append("Adzuna")
    if yt_courses:
        active_integrations.append("YouTube")
    if gh_repos:
        active_integrations.append("GitHub")
    if jina_blocks:
        active_integrations.append("Jina Reader")

    all_urls = (
        [item["url"] for group in (market_res, pivot_res, course_res) for item in group if item.get("url")]
        + [yt["url"] for yt in yt_courses if yt.get("url")]
        + [gh["url"] for gh in gh_repos if gh.get("url")]
    )
    allowed_url_set = set(all_urls)

    yield {
        "type": "step",
        "step": "search_done",
        "label": f"Collected {len(allowed_url_set)} live URLs via {', '.join(active_integrations)}.",
        "elapsed": round(time.monotonic() - started_at, 1),
    }

    # Stage 2: Reasoning Agent 1 — Market & Risk Analyst
    yield {
        "type": "step",
        "step": "market_analyst",
        "label": "Market & Risk Analyst evaluating AI task exposure & 3–4 year scope...",
        "elapsed": round(time.monotonic() - started_at, 1),
    }

    extra_labor_context = ""
    if onet_data.get("tasks"):
        extra_labor_context += f"## Official O*NET Occupation Data\n{json.dumps(onet_data, indent=2)}\n\n"
    if adzuna_data.get("openings_count") is not None:
        extra_labor_context += f"## Live Adzuna Job Market Data\n{json.dumps(adzuna_data, indent=2)}\n\n"

    market_prompt = (
        f"User Profile:\n{json.dumps(profile.model_dump(), indent=2)}\n\n"
        f"{extra_labor_context}"
        f"{_format_results('Market & AI Automation Research', market_res)}"
        f"{_format_results('Adjacent Role Trends', pivot_res)}"
    )
    market_analysis = await _run_reasoning_agent(
        name="MarketRiskAnalyst",
        instructions=MARKET_ANALYST_INSTRUCTIONS,
        prompt=market_prompt,
        schema_cls=MarketRiskAnalysis,
    )

    # Stage 3: Reasoning Agent 2 — Career Strategist
    yield {
        "type": "step",
        "step": "strategist",
        "label": "Career Strategist designing pivot paths & grounded course roadmap...",
        "elapsed": round(time.monotonic() - started_at, 1),
    }

    yt_formatted = [
        {"title": f"{y['title']} ({y['channel']})", "url": y["url"], "snippet": y["snippet"]}
        for y in yt_courses
    ]
    gh_formatted = [
        {"title": f"{g['name']} ({g['stars']}★)", "url": g["url"], "snippet": g["description"]}
        for g in gh_repos
    ]
    jina_section = (
        "## Jina Reader Course Syllabus Previews\n" + "\n---\n".join(jina_blocks) + "\n\n"
        if jina_blocks
        else ""
    )

    strategist_prompt = (
        f"User Profile:\n{json.dumps(profile.model_dump(), indent=2)}\n\n"
        f"Market & Risk Analysis:\n{market_analysis.model_dump_json(indent=2)}\n\n"
        f"{_format_results('Pivot Role Research', pivot_res)}"
        f"{_format_results('Live Course Search Results (USE ONLY THESE URLS)', course_res)}"
        f"{_format_results('YouTube Free Courses (USE ONLY THESE URLS)', yt_formatted)}"
        f"{_format_results('GitHub Open-Source Roadmaps & Projects (USE ONLY THESE URLS)', gh_formatted)}"
        f"{jina_section}"
    )
    strategy = await _run_reasoning_agent(
        name="CareerStrategist",
        instructions=STRATEGIST_INSTRUCTIONS,
        prompt=strategist_prompt,
        schema_cls=StrategyAndRoadmap,
    )

    # Stage 4: Deterministic grounding & HTTP URL verification
    yield {
        "type": "step",
        "step": "verify",
        "label": "Running URL Health Guard (HTTP 200 check) & assembling final report...",
        "elapsed": round(time.monotonic() - started_at, 1),
    }

    grounded_courses = [c for c in strategy.recommended_courses if c.url in allowed_url_set]
    candidate_articles = [
        item
        for item in (news_res + market_res + pivot_res)
        if item.get("url") and item.get("title")
    ]
    seen_article_urls: set[str] = set()
    unique_articles: list[dict[str, str]] = []
    for item in candidate_articles:
        u = item["url"]
        if u not in seen_article_urls:
            seen_article_urls.add(u)
            unique_articles.append(item)
        if len(unique_articles) >= 6:
            break

    alive_urls = await verify_urls(
        [c.url for c in grounded_courses] + [a["url"] for a in unique_articles]
    )
    verified_courses = [c for c in grounded_courses if c.url in alive_urls]
    verified_articles = [
        NewsArticle(
            title=a["title"],
            source=a.get("source") or urlparse(a["url"]).netloc.replace("www.", "") or "Web",
            url=a["url"],
            snippet=a.get("snippet", ""),
            published_date=a.get("date") or None,
        )
        for a in unique_articles
        if a["url"] in alive_urls
    ]

    sources_used = list(
        dict.fromkeys([c.url for c in verified_courses] + [a.url for a in verified_articles[:3]])
    )

    report = CareerAnalysisReport(
        summary=strategy.summary,
        ai_disruption_risk_score=market_analysis.ai_disruption_risk_score,
        risk_level=market_analysis.risk_level,
        task_breakdown=market_analysis.task_breakdown,
        future_scope_outlook=market_analysis.future_scope_outlook,
        worth_it_verdict=strategy.worth_it_verdict,
        verdict_explanation=strategy.verdict_explanation,
        pivot_options=strategy.pivot_options,
        recommended_courses=verified_courses,
        execution_roadmap=strategy.execution_roadmap,
        related_articles=verified_articles,
        sources_used=sources_used,
        active_integrations=active_integrations,
    )

    yield {
        "type": "result",
        "elapsed": round(time.monotonic() - started_at, 1),
        "data": report.model_dump(),
    }


async def run_career_pipeline(profile: UserProfileRequest) -> CareerAnalysisReport:
    """Non-streaming wrapper around the 4-stage pipeline."""
    async for event in stream_career_pipeline(profile):
        if event.get("type") == "result":
            return CareerAnalysisReport.model_validate(event["data"])
    raise ValueError("Career pipeline finished without producing a result.")


FOLLOWUP_INSTRUCTIONS = """You are a concise, practical Career Advisor answering follow-up questions grounded strictly in the user's profile and their generated CareerAnalysisReport.
- Reference their specific skills, 12-week roadmap phases, pivot options, and recommended courses.
- Keep answers direct, actionable, and under 150 words unless they ask for a detailed breakdown.
- Never invent course URLs not present in the report.
"""


async def answer_followup_question(payload: FollowUpRequest) -> str:
    """Pure reasoning agent for grounded follow-up Q&A on a generated report."""
    agent = Agent(
        name="FollowUpAdvisor",
        instructions=FOLLOWUP_INSTRUCTIONS,
        model=_build_model(),
    )
    history_text = "\n".join(
        f"{turn.role.upper()}: {turn.content}" for turn in payload.history[-6:]
    )
    prompt = (
        f"User Profile:\n{payload.profile.model_dump_json(indent=2)}\n\n"
        f"Generated Career Report:\n{payload.report.model_dump_json(indent=2)}\n\n"
        + (f"Recent Q&A:\n{history_text}\n\n" if history_text else "")
        + f"New Question: {payload.question}"
    )
    result = await Runner.run(agent, input=prompt, max_turns=2)
    return str(result.final_output or "").strip()
