import json
from collections.abc import AsyncIterator
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.agent.pipeline import (
    answer_followup_question,
    run_career_pipeline,
    stream_career_pipeline,
)
from app.cache import TTLCache
from app.config import get_settings
from app.rate_limit import InMemoryRateLimiter
from app.schemas import (
    CareerAnalysisReport,
    FollowUpRequest,
    FollowUpResponse,
    UserProfileRequest,
)

settings = get_settings()
analysis_cache = TTLCache(ttl_seconds=3600, max_entries=200)
rate_limiter = InMemoryRateLimiter(max_requests=10, window_seconds=900)

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="AI-era career, degree, and future-scope analyzer powered by FastAPI, Pydantic, and a deterministic multi-agent reasoning pipeline.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check() -> dict[str, str | bool]:
    """Health check & keep-alive endpoint (exempt from rate limiting)."""
    return {
        "status": "ok",
        "environment": settings.app_env,
        "nine_router_configured": bool(settings.nine_router_api_key),
        "nine_router_base_url": settings.nine_router_base_url,
        "search_provider": settings.search_provider,
        "search_configured": bool(
            settings.tavily_api_key if settings.search_provider == "tavily" else settings.serper_api_key
        ),
    }


@app.post("/api/analyze/validate", response_model=UserProfileRequest)
async def validate_profile_input(profile: UserProfileRequest) -> UserProfileRequest:
    """Validates user profile payload against the Pydantic schema."""
    return profile


@app.get("/api/analyze/output-schema")
async def get_output_schema() -> dict:
    """Returns the JSON schema populated by the AI pipeline."""
    return CareerAnalysisReport.model_json_schema()


@app.post("/api/analyze", response_model=CareerAnalysisReport)
async def analyze_career(request: Request, profile: UserProfileRequest) -> CareerAnalysisReport:
    """Run the 4-stage deterministic + multi-agent reasoning pipeline."""
    cache_key = TTLCache.make_key(profile.model_dump())
    cached = analysis_cache.get(cache_key)
    if cached is not None:
        return cached

    rate_limiter.check(request)

    try:
        report = await run_career_pipeline(profile)
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Agent pipeline failed: {exc}") from exc

    analysis_cache.set(cache_key, report)
    return report


@app.post("/api/analyze/stream")
async def analyze_career_stream(request: Request, profile: UserProfileRequest) -> StreamingResponse:
    """Stream real-time pipeline stages & reasoning steps via Server-Sent Events (SSE)."""
    cache_key = TTLCache.make_key(profile.model_dump())
    cached = analysis_cache.get(cache_key)

    if cached is None:
        rate_limiter.check(request)

    async def event_generator() -> AsyncIterator[str]:
        if cached is not None:
            cached_step = {
                "type": "step",
                "step": "cache",
                "label": "Retrieved verified outlook from cache.",
                "elapsed": 0.1,
            }
            yield f"data: {json.dumps(cached_step)}\n\n"
            yield f"data: {json.dumps({'type': 'result', 'elapsed': 0.1, 'data': cached.model_dump()})}\n\n"
            return

        try:
            async for event in stream_career_pipeline(profile):
                if event.get("type") == "result":
                    report_obj = CareerAnalysisReport.model_validate(event["data"])
                    analysis_cache.set(cache_key, report_obj)
                yield f"data: {json.dumps(event)}\n\n"
        except Exception:
            yield f"data: {json.dumps({'type': 'error', 'detail': 'Analysis could not be completed. Please try again.'})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/analyze/followup", response_model=FollowUpResponse)
async def analyze_followup(request: Request, payload: FollowUpRequest) -> FollowUpResponse:
    """Answer a follow-up question grounded in the user's generated report."""
    rate_limiter.check(request)
    try:
        answer = await answer_followup_question(payload)
        return FollowUpResponse(answer=answer)
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Follow-up failed: {exc}") from exc
