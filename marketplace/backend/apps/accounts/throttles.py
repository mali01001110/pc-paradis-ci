"""Cache-resilient throttling for authentication endpoints."""

import logging

from rest_framework.throttling import ScopedRateThrottle

logger = logging.getLogger(__name__)


class ResilientScopedRateThrottle(ScopedRateThrottle):
    """ScopedRateThrottle that fails open when the cache backend is unreachable.

    DRF's cache-backed ``CacheThrottle.allow_request()`` calls ``cache.get()``
    and ``cache.set()``. When the cache (e.g. Redis) is unreachable these raise
    an unhandled exception before the view runs, producing HTTP 500.

    This throttle catches cache-backend errors and returns ``True`` (allow) so
    registration keeps working during an outage.

    Security trade-off: rate limiting is effectively disabled for the register
    scope while the cache is unavailable. Abuse is bounded by the outage
    duration; registration itself is never blocked by a cache outage.
    """

    def allow_request(self, request, view):
        try:
            return super().allow_request(request, view)
        except Exception as exc:  # noqa: BLE001 - fail open on any cache error
            logger.warning("Register throttle cache unavailable: %s", exc)
            return True

    def throttle_success(self):
        try:
            return super().throttle_success()
        except Exception as exc:  # noqa: BLE001 - fail open on any cache error
            logger.warning("Register throttle cache write unavailable: %s", exc)
            return True
