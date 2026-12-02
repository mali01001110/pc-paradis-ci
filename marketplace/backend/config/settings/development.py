"""Development settings."""
from .base import *  # noqa: F401,F403
from .base import env

DEBUG = True

ALLOWED_HOSTS = ["*"]

# Supabase connection for local development (DB host only).
# Override these via .env or environment to point at a Supabase project.
SUPABASE_URL = env("SUPABASE_URL", default="")
SUPABASE_ANON_KEY = env("SUPABASE_ANON_KEY", default="")
SUPABASE_SERVICE_ROLE_KEY = env("SUPABASE_SERVICE_ROLE_KEY", default="")

# Use Redis when it is running locally; otherwise fall back to an in-process
# cache so the API (category cache, throttles) works without Redis in dev.
# Production keeps Redis mandatory (see production.py).
def _redis_reachable(url: str) -> bool:
    try:
        import redis

        redis.Redis.from_url(url, socket_connect_timeout=0.5, socket_timeout=0.5).ping()
        return True
    except Exception:  # noqa: BLE001 - any failure means "not available"
        return False


if not _redis_reachable(CACHES["default"]["LOCATION"]):  # noqa: F405
    import warnings

    warnings.warn("Redis unreachable: development is using LocMemCache.", stacklevel=1)
    CACHES = {  # noqa: F811
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "pcparadis-dev-cache",
        }
    }

# Dev-friendly in-memory / local services already defined in base.
# Static and media served locally during development.

# Development-only CORS
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]
