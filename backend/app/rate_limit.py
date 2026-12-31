import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request


class InMemoryRateLimiter:
    """Per-IP sliding-window rate limiter to protect free-tier AI & search quota."""

    def __init__(self, max_requests: int = 10, window_seconds: int = 900) -> None:
        self._max_requests = max_requests
        self._window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    @staticmethod
    def _client_ip(request: Request) -> str:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
        if request.client and request.client.host:
            return request.client.host
        return "unknown"

    def check(self, request: Request) -> None:
        now = time.monotonic()
        ip = self._client_ip(request)
        bucket = self._hits[ip]

        cutoff = now - self._window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()

        if len(bucket) >= self._max_requests:
            retry_after = max(1, int(self._window_seconds - (now - bucket[0])))
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit reached ({self._max_requests} analyses per {self._window_seconds // 60} min). Try again in {retry_after}s.",
                headers={"Retry-After": str(retry_after)},
            )

        bucket.append(now)
