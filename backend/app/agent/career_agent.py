import json
import re
import time
from collections.abc import AsyncIterator
from typing import Any
from agents import (
    Agent,
    AsyncOpenAI,
    OpenAIChatCompletionsModel,
    Runner,
    set_tracing_disabled,
)

from app.config import get_settings
from app.schemas import CareerAnalysisReport, UserProfileRequest
from app.tools.web_search import search_career_web

# Disable OpenAI platform tracing when routing through 9Router / non-OpenAI providers.
set_tracing_disabled(disabled=True)

_SCHEMA_JSON = json.dumps(CareerAnalysisReport.model_json_schema(), indent=2)

SYSTEM_INSTRUCTIONS = f"""You are an objective, evidence-driven Career & Future-Trends Analyst.
Your job is to analyze a user's current role or degree, their skills, and their 3-4 year horizon,
and give them an honest, actionable assessment grounded in live web search results.

Workflow you MUST follow:
1. Call `search_career_web` at least twice before answering:
   - Search 1 (`ai_automation_trends` or `future_job_scope`): Check how AI is impacting their specific field/degree over the next 3-4 years (2027-2030).
   - Search 2 (`courses_and_platforms`): Find real, reputable courses or learning paths (e.g., Coursera, edX, freeCodeCamp, DeepLearning.AI, Google, AWS, roadmap.sh) for the skills they should add or pivot to.
2. Be realistic and specific—avoid generic hype:
   - Clearly separate tasks AI will automate from tasks that remain human-led.
   - Give an honest `worth_it_verdict` (`worth_it_double_down`, `worth_it_with_upskilling`, or `consider_pivoting`).
   - If pivoting or upskilling is needed, suggest concrete `pivot_options` with demand outlook and skills to add.
3. STRICT GROUNDING RULE FOR LINKS:
   - Every `url` in `recommended_courses` and `sources_used` MUST come verbatim from the URLs returned by `search_career_web`.
   - NEVER invent, guess, or modify a URL. If a search didn't return a course URL, run another `search_career_web` call with `courses_and_platforms` focus.
4. OUTPUT FORMAT:
   - Return ONLY a single valid JSON object matching the exact JSON Schema below.
   - Do NOT include markdown code fences (```json), explanations, or any text outside the JSON object.

JSON Schema:
{_SCHEMA_JSON}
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


def _format_tool_call_label(raw_item: Any) -> str:
    """Build a human-readable progress label from a streamed tool_call_item."""
    args_raw = getattr(raw_item, "arguments", None)
    if isinstance(args_raw, str):
        try:
            args = json.loads(args_raw)
            query = args.get("query", "")
            focus = args.get("focus", "web")
            if query:
                return f'Searching live web ({focus}): "{query}"'
        except Exception:
            pass
    name = getattr(raw_item, "name", "search_career_web")
    return f"Running tool: {name}..."


def build_career_agent() -> Agent[None]:
    """Create the OpenAI Agents SDK Agent configured for 9Router."""
    settings = get_settings()
    if not settings.nine_router_api_key:
        raise ValueError("NINE_ROUTER_API_KEY is not configured in .env")

    client = AsyncOpenAI(
        api_key=settings.nine_router_api_key,
        base_url=settings.nine_router_base_url,
    )
    model = OpenAIChatCompletionsModel(
        model=settings.nine_router_model,
        openai_client=client,
    )

    return Agent(
        name="CareerOutlookAgent",
        instructions=SYSTEM_INSTRUCTIONS,
        model=model,
        tools=[search_career_web],
    )


async def analyze_user_profile(profile: UserProfileRequest) -> CareerAnalysisReport:
    """Run the CareerOutlookAgent on a validated UserProfileRequest with resilient JSON parsing."""
    agent = build_career_agent()
    prompt = (
        "Analyze the following user profile and return ONLY the valid JSON CareerAnalysisReport:\n"
        f"{json.dumps(profile.model_dump(), indent=2)}"
    )

    last_error: Exception | None = None
    for attempt in range(2):
        run_input = prompt if attempt == 0 else (
            f"{prompt}\n\nIMPORTANT: Your previous response could not be parsed as valid JSON "
            f"({last_error}). Return ONLY raw JSON matching the schema."
        )
        result = await Runner.run(agent, input=run_input, max_turns=8)
        raw_output = str(result.final_output or "")
        try:
            cleaned_json = _extract_json_payload(raw_output)
            return CareerAnalysisReport.model_validate_json(cleaned_json)
        except Exception as exc:
            last_error = exc

    raise ValueError(f"Failed to parse structured CareerAnalysisReport from model output: {last_error}")


async def stream_analyze_user_profile(
    profile: UserProfileRequest,
) -> AsyncIterator[dict[str, Any]]:
    """Stream step-by-step agent progress events followed by the validated CareerAnalysisReport."""
    started_at = time.monotonic()
    agent = build_career_agent()
    prompt = (
        "Analyze the following user profile and return ONLY the valid JSON CareerAnalysisReport:\n"
        f"{json.dumps(profile.model_dump(), indent=2)}"
    )

    yield {
        "type": "step",
        "step": "init",
        "label": "Initializing CareerOutlookAgent & connecting to 9Router...",
        "elapsed": round(time.monotonic() - started_at, 1),
    }

    streamed = Runner.run_streamed(agent, input=prompt, max_turns=8)
    synthesizing_sent = False

    async for event in streamed.stream_events():
        if event.type == "run_item_stream_event":
            if event.item.type == "tool_call_item":
                yield {
                    "type": "step",
                    "step": "tool_call",
                    "label": _format_tool_call_label(event.item.raw_item),
                    "elapsed": round(time.monotonic() - started_at, 1),
                }
            elif event.item.type == "tool_call_output_item":
                yield {
                    "type": "step",
                    "step": "tool_output",
                    "label": "Reading search results & grounding course URLs...",
                    "elapsed": round(time.monotonic() - started_at, 1),
                }
            elif event.item.type == "message_output_item" and not synthesizing_sent:
                synthesizing_sent = True
                yield {
                    "type": "step",
                    "step": "synthesizing",
                    "label": "Structuring 3–4 year outlook, pivot paths & risk score...",
                    "elapsed": round(time.monotonic() - started_at, 1),
                }

    raw_output = str(streamed.final_output or "")
    try:
        cleaned_json = _extract_json_payload(raw_output)
        report = CareerAnalysisReport.model_validate_json(cleaned_json)
    except Exception:
        yield {
            "type": "step",
            "step": "repair",
            "label": "Validating & repairing structured output schema...",
            "elapsed": round(time.monotonic() - started_at, 1),
        }
        report = await analyze_user_profile(profile)

    yield {
        "type": "result",
        "elapsed": round(time.monotonic() - started_at, 1),
        "data": report.model_dump(),
    }
