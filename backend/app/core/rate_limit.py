"""In-memory sliding-window rate limiter for sensitive vault & upload endpoints."""

from collections import defaultdict, deque
from threading import Lock
import time

from app.core.exceptions import RateLimitExceededError


class SlidingWindowRateLimiter:
    """Thread-safe in-memory rate limiter keyed by scope and subject."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, *, key: str, max_requests: int, window_seconds: int) -> None:
        """Record a request or raise RateLimitExceededError if limit exceeded."""
        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= max_requests:
                raise RateLimitExceededError(
                    message=(
                        f"Rate limit exceeded ({max_requests} requests per "
                        f"{window_seconds} seconds). Please wait before retrying."
                    )
                )

            bucket.append(now)

    def reset(self) -> None:
        """Clear all tracked rate-limit buckets (used in tests)."""
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()
