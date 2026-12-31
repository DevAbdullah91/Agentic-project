import asyncio
from typing import Literal
import httpx
from agents import function_tool

from app.config import get_settings


async def _search_tavily(query: str, api_key: str, max_results: int = 5) -> list[dict[str, str]]:
    """Query Tavily Search API and return normalized result items."""
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(
            "https://api.tavily.com/search",
            json={
                "api_key": api_key,
                "query": query,
                "search_depth": "basic",
                "max_results": max_results,
                "include_answer": False,
            },
        )
        response.raise_for_status()
        data = response.json()

    return [
        {
            "title": item.get("title", ""),
            "url": item.get("url", ""),
            "snippet": item.get("content", "")[:500],
        }
        for item in data.get("results", [])
    ]


_SERPER_GL_MAP: dict[str, str | None] = {
    "global": None,
    "pakistan": "pk",
    "usa": "us",
    "uk": "gb",
    "uae": "ae",
    "india": "in",
    "eu": "de",
}


async def _search_serper(
    query: str, api_key: str, max_results: int = 5, gl: str | None = None
) -> list[dict[str, str]]:
    """Query Serper.dev Google Search API and return normalized result items."""
    payload: dict[str, object] = {"q": query, "num": max_results}
    if gl:
        payload["gl"] = gl

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(
            "https://google.serper.dev/search",
            headers={"X-API-KEY": api_key, "Content-Type": "application/json"},
            json=payload,
        )
        response.raise_for_status()
        data = response.json()

    return [
        {
            "title": item.get("title", ""),
            "url": item.get("link", ""),
            "snippet": item.get("snippet", "")[:500],
        }
        for item in data.get("organic", [])[:max_results]
    ]


async def run_web_search(
    query: str, max_results: int = 5, region: str = "global"
) -> list[dict[str, str]]:
    """Execute a live web search using the configured search provider."""
    settings = get_settings()
    provider = settings.search_provider.lower().strip()
    gl = _SERPER_GL_MAP.get(region.lower())

    if provider == "tavily":
        if not settings.tavily_api_key:
            raise ValueError("TAVILY_API_KEY is not configured in .env")
        return await _search_tavily(query, settings.tavily_api_key, max_results=max_results)

    if provider == "serper":
        if not settings.serper_api_key:
            raise ValueError("SERPER_API_KEY is not configured in .env")
        return await _search_serper(query, settings.serper_api_key, max_results=max_results, gl=gl)

    raise ValueError(f"Unsupported SEARCH_PROVIDER '{settings.search_provider}'. Use 'tavily' or 'serper'.")


async def run_news_search(
    query: str, max_results: int = 5, region: str = "global"
) -> list[dict[str, str]]:
    """Fetch recent news articles using Serper /news or Tavily news search."""
    settings = get_settings()
    provider = settings.search_provider.lower().strip()
    gl = _SERPER_GL_MAP.get(region.lower())

    if provider == "serper" and settings.serper_api_key:
        try:
            payload: dict[str, object] = {"q": query, "num": max_results}
            if gl:
                payload["gl"] = gl
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.post(
                    "https://google.serper.dev/news",
                    headers={"X-API-KEY": settings.serper_api_key, "Content-Type": "application/json"},
                    json=payload,
                )
                response.raise_for_status()
                data = response.json()
            return [
                {
                    "title": item.get("title", ""),
                    "url": item.get("link", ""),
                    "source": item.get("source", ""),
                    "date": item.get("date", ""),
                    "snippet": item.get("snippet", "")[:500],
                }
                for item in data.get("news", [])[:max_results]
                if item.get("link")
            ]
        except Exception:
            return []

    if provider == "tavily" and settings.tavily_api_key:
        try:
            results = await _search_tavily(f"{query} news", settings.tavily_api_key, max_results=max_results)
            return [
                {
                    "title": r["title"],
                    "url": r["url"],
                    "source": "",
                    "date": "",
                    "snippet": r["snippet"],
                }
                for r in results
            ]
        except Exception:
            return []

    return []


async def _check_url_alive(client: httpx.AsyncClient, url: str) -> str | None:
    """Return the URL if reachable (not 404/410/DNS failure), else None."""
    try:
        res = await client.head(url, follow_redirects=True)
        # Some course platforms (e.g. Coursera/Cloudflare) return 403/405 to HEAD bots even when valid.
        if res.status_code in (404, 410):
            return None
        if res.status_code >= 500:
            return None
        return url
    except Exception:
        return None


async def verify_urls(urls: list[str]) -> set[str]:
    """Deterministically verify a batch of URLs in parallel, dropping dead/404 links."""
    unique_urls = [u for u in dict.fromkeys(urls) if u.startswith(("http://", "https://"))]
    if not unique_urls:
        return set()

    async with httpx.AsyncClient(
        timeout=5.0,
        headers={"User-Agent": "Mozilla/5.0 (compatible; RomerCareerBot/1.0)"},
    ) as client:
        checks = await asyncio.gather(*[_check_url_alive(client, u) for u in unique_urls])
    return {u for u in checks if u is not None}


@function_tool
async def search_career_web(
    query: str,
    focus: Literal["ai_automation_trends", "future_job_scope", "courses_and_platforms"],
) -> str:
    """Search the live web for AI job automation trends, 3-4 year career scope, or real online courses."""
    try:
        results = await run_web_search(query, max_results=5)
    except Exception as exc:
        return f"Search error ({focus}): {exc}"

    if not results:
        return f"No web results found for '{query}' ({focus})."

    lines = [f"Search results ({focus}) for: {query}"]
    for idx, item in enumerate(results, start=1):
        lines.append(f"{idx}. {item['title']}\n   URL: {item['url']}\n   Summary: {item['snippet']}")
    return "\n".join(lines)
