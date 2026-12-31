import asyncio
from typing import Any
import httpx

from app.config import get_settings


async def fetch_onet_tasks(role: str) -> dict[str, Any]:
    """Fetch official O*NET occupation tasks & technology skills (if credentials configured)."""
    settings = get_settings()
    if not settings.onet_username or not settings.onet_password:
        return {"enabled": False, "tasks": [], "tech_skills": []}

    auth = (settings.onet_username, settings.onet_password)
    headers = {"Accept": "application/json"}
    try:
        async with httpx.AsyncClient(timeout=10.0, auth=auth, headers=headers) as client:
            search_res = await client.get(
                "https://services.onetcenter.org/ws/online/search",
                params={"keyword": role, "end": 1},
            )
            search_res.raise_for_status()
            occupations = search_res.json().get("occupation", [])
            if not occupations:
                return {"enabled": True, "tasks": [], "tech_skills": []}

            code = occupations[0]["code"]
            title = occupations[0].get("title", role)
            tasks_res, tech_res = await asyncio.gather(
                client.get(f"https://services.onetcenter.org/ws/online/occupations/{code}/summary/tasks"),
                client.get(f"https://services.onetcenter.org/ws/online/occupations/{code}/summary/technology_skills"),
            )
            tasks = [
                t.get("statement", "")
                for t in tasks_res.json().get("task", [])[:8]
                if t.get("statement")
            ] if tasks_res.status_code == 200 else []

            tech_skills: list[str] = []
            if tech_res.status_code == 200:
                for cat in tech_res.json().get("category", [])[:5]:
                    for ex in cat.get("example", [])[:3]:
                        name = ex.get("name")
                        if name:
                            tech_skills.append(name)

            return {
                "enabled": True,
                "occupation": title,
                "code": code,
                "tasks": tasks,
                "tech_skills": tech_skills[:10],
            }
    except Exception:
        return {"enabled": True, "tasks": [], "tech_skills": []}


_ADZUNA_REGION_MAP: dict[str, str] = {
    "usa": "us",
    "uk": "gb",
    "india": "in",
    "eu": "de",
}


async def fetch_adzuna_market(role: str, region: str = "global") -> dict[str, Any]:
    """Fetch live job openings & salary range from Adzuna API (if keys configured)."""
    settings = get_settings()
    if not settings.adzuna_app_id or not settings.adzuna_app_key:
        return {"enabled": False, "openings_count": None, "avg_salary": None, "sample_titles": []}

    country = _ADZUNA_REGION_MAP.get(region.lower(), settings.adzuna_country or "us")
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(
                f"https://api.adzuna.com/v1/api/jobs/{country}/search/1",
                params={
                    "app_id": settings.adzuna_app_id,
                    "app_key": settings.adzuna_app_key,
                    "what": role,
                    "results_per_page": 5,
                    "content-type": "application/json",
                },
            )
            res.raise_for_status()
            data = res.json()

        results = data.get("results", [])
        salaries = [
            (r.get("salary_min", 0) + r.get("salary_max", 0)) / 2
            for r in results
            if r.get("salary_min") and r.get("salary_max")
        ]
        avg_salary = round(sum(salaries) / len(salaries)) if salaries else None
        return {
            "enabled": True,
            "country": country.upper(),
            "openings_count": data.get("count"),
            "avg_salary": avg_salary,
            "sample_titles": [r.get("title", "") for r in results[:4] if r.get("title")],
        }
    except Exception:
        return {"enabled": True, "openings_count": None, "avg_salary": None, "sample_titles": []}


async def fetch_youtube_courses(query: str) -> list[dict[str, str]]:
    """Fetch top free video courses/playlists via YouTube Data API v3 (if key configured)."""
    settings = get_settings()
    if not settings.youtube_api_key:
        return []

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(
                "https://www.googleapis.com/youtube/v3/search",
                params={
                    "part": "snippet",
                    "q": f"{query} full course",
                    "type": "video",
                    "videoDuration": "long",
                    "maxResults": 4,
                    "key": settings.youtube_api_key,
                },
            )
            res.raise_for_status()
            items = res.json().get("items", [])

        courses = []
        for item in items:
            vid = item.get("id", {}).get("videoId")
            snippet = item.get("snippet", {})
            if vid:
                courses.append(
                    {
                        "title": snippet.get("title", "YouTube Course"),
                        "channel": snippet.get("channelTitle", "YouTube"),
                        "url": f"https://www.youtube.com/watch?v={vid}",
                        "snippet": snippet.get("description", "")[:250],
                    }
                )
        return courses
    except Exception:
        return []


async def fetch_github_repos(query: str) -> list[dict[str, Any]]:
    """Fetch top open-source learning/roadmap/portfolio repositories from GitHub REST API."""
    settings = get_settings()
    headers = {"Accept": "application/vnd.github+json"}
    if settings.github_token:
        headers["Authorization"] = f"Bearer {settings.github_token}"

    try:
        async with httpx.AsyncClient(timeout=10.0, headers=headers) as client:
            res = await client.get(
                "https://api.github.com/search/repositories",
                params={"q": f"{query} roadmap OR awesome OR course", "sort": "stars", "order": "desc", "per_page": 4},
            )
            res.raise_for_status()
            items = res.json().get("items", [])

        return [
            {
                "name": repo.get("full_name", ""),
                "url": repo.get("html_url", ""),
                "stars": repo.get("stargazers_count", 0),
                "description": (repo.get("description") or "")[:220],
            }
            for repo in items
            if repo.get("html_url")
        ]
    except Exception:
        return []


async def fetch_jina_course_preview(url: str) -> str:
    """Use Jina Reader (https://r.jina.ai/<url>) to extract clean syllabus/pricing text."""
    settings = get_settings()
    if not settings.jina_reader_enabled or not url.startswith(("http://", "https://")):
        return ""

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            res = await client.get(
                f"https://r.jina.ai/{url}",
                headers={"Accept": "text/plain"},
            )
            if res.status_code != 200:
                return ""
            return res.text[:900].strip()
    except Exception:
        return ""
