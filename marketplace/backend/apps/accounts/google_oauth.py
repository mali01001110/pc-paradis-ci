"""Google Sign-In (OAuth 2.0 authorization-code flow, popup mode).

The frontend obtains a one-time authorization code from Google Identity
Services (``initCodeClient``, ``ux_mode="popup"``) and posts it to the API.
The backend exchanges that code with Google using the client secret (which
never leaves the server), then verifies the returned ID token's signature,
issuer, audience and expiry before trusting any identity claim.

Codes, tokens and the client secret are never logged.
"""
import logging
from dataclasses import dataclass

import requests
from django.conf import settings
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

logger = logging.getLogger(__name__)

GOOGLE_TOKEN_URI = "https://oauth2.googleapis.com/token"
# Popup-mode codes from Google Identity Services are bound to this pseudo redirect URI.
POPUP_REDIRECT_URI = "postmessage"
REQUEST_TIMEOUT_SECONDS = 10
# Tolerated clock difference with Google when checking the ID token's iat/exp.
CLOCK_SKEW_SECONDS = 60


class GoogleAuthError(Exception):
    """Raised when the Google code cannot be exchanged or the identity is untrusted."""


@dataclass(frozen=True)
class GoogleIdentity:
    sub: str
    email: str
    first_name: str
    last_name: str


def is_configured() -> bool:
    return bool(settings.GOOGLE_OAUTH_CLIENT_ID and settings.GOOGLE_OAUTH_CLIENT_SECRET)


def exchange_code(code: str) -> str:
    """Exchange an authorization code for Google's ID token (JWT string)."""
    try:
        resp = requests.post(
            GOOGLE_TOKEN_URI,
            data={
                "code": code,
                "client_id": settings.GOOGLE_OAUTH_CLIENT_ID,
                "client_secret": settings.GOOGLE_OAUTH_CLIENT_SECRET,
                "redirect_uri": POPUP_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
    except requests.RequestException as exc:
        logger.warning("Google token endpoint unreachable: %s", type(exc).__name__)
        raise GoogleAuthError("Google injoignable.") from exc

    if resp.status_code != 200:
        # Log only Google's error code, never the request body (contains the secret).
        error = ""
        try:
            error = resp.json().get("error", "")
        except ValueError:
            pass
        logger.warning("Google code exchange failed: status=%s error=%s", resp.status_code, error)
        raise GoogleAuthError("Code Google invalide ou expiré.")

    raw_id_token = resp.json().get("id_token")
    if not raw_id_token:
        raise GoogleAuthError("Réponse Google sans id_token.")
    return raw_id_token


def verify_id_token(raw_id_token: str) -> GoogleIdentity:
    """Verify signature/iss/aud/exp and return the trusted identity claims."""
    try:
        claims = google_id_token.verify_oauth2_token(
            raw_id_token,
            google_requests.Request(),
            audience=settings.GOOGLE_OAUTH_CLIENT_ID,
            # google-auth allows 0s by default: a server clock even 1s behind
            # Google rejects fresh tokens as "Token used too early".
            clock_skew_in_seconds=CLOCK_SKEW_SECONDS,
        )
    except ValueError as exc:
        # The message holds timestamps or the (public) audience, never the token.
        logger.warning("Google ID token rejected: %s: %s", type(exc).__name__, exc)
        raise GoogleAuthError("Jeton Google invalide.") from exc

    if not claims.get("email") or not claims.get("email_verified"):
        raise GoogleAuthError("L'adresse email Google n'est pas vérifiée.")

    return GoogleIdentity(
        sub=str(claims["sub"]),
        email=claims["email"].lower(),
        first_name=(claims.get("given_name") or "")[:150],
        last_name=(claims.get("family_name") or "")[:150],
    )


def authenticate_code(code: str) -> GoogleIdentity:
    return verify_id_token(exchange_code(code))
