"""Tests for Google Sign-In (authorization-code flow, popup mode)."""
from unittest import mock

import pytest
from django.core import mail
from django.urls import reverse
from rest_framework import status

from apps.accounts import google_oauth
from apps.accounts.models import Seller, SellerStatus

URL = "accounts:google-login"
XHR = {"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"}

IDENTITY = google_oauth.GoogleIdentity(
    sub="google-sub-123", email="ama@example.ci", first_name="Ama", last_name="Kouassi"
)


@pytest.fixture(autouse=True)
def google_settings(settings):
    settings.GOOGLE_OAUTH_CLIENT_ID = "test-client-id.apps.googleusercontent.com"
    settings.GOOGLE_OAUTH_CLIENT_SECRET = "test-secret"
    return settings


@pytest.fixture
def google_identity():
    with mock.patch.object(google_oauth, "authenticate_code", return_value=IDENTITY) as patched:
        yield patched


def post(api_client, data, **extra):
    return api_client.post(reverse(URL), data, format="json", **{**XHR, **extra})


@pytest.mark.django_db
def test_new_google_user_with_terms_creates_active_seller(api_client, google_identity):
    resp = post(api_client, {"code": "auth-code", "terms_accepted": True})

    assert resp.status_code == status.HTTP_200_OK
    assert resp.data["mfa_required"] is False
    assert resp.data["created"] is True
    assert "access" in resp.data and "refresh" in resp.data
    seller = Seller.objects.get(email=IDENTITY.email)
    assert seller.google_sub == IDENTITY.sub
    assert seller.status == SellerStatus.ACTIVE
    assert seller.terms_accepted is True
    assert seller.first_name == "Ama"
    assert not seller.has_usable_password()
    google_identity.assert_called_once_with("auth-code")


@pytest.mark.django_db
def test_new_google_user_without_terms_is_refused(api_client, google_identity):
    resp = post(api_client, {"code": "auth-code"})

    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    assert resp.data["code"] == "terms_required"
    assert not Seller.objects.filter(email=IDENTITY.email).exists()


@pytest.mark.django_db
def test_existing_email_account_is_linked(api_client, seller_factory, google_identity):
    seller = seller_factory(email=IDENTITY.email)

    resp = post(api_client, {"code": "auth-code"})

    assert resp.status_code == status.HTTP_200_OK
    assert resp.data["created"] is False
    seller.refresh_from_db()
    assert seller.google_sub == IDENTITY.sub
    assert seller.has_usable_password()  # password login keeps working
    assert Seller.objects.count() == 1


@pytest.mark.django_db
def test_linked_account_found_by_sub_even_if_email_differs(api_client, seller_factory, google_identity):
    seller = seller_factory(email="old-address@example.ci")
    Seller.objects.filter(pk=seller.pk).update(google_sub=IDENTITY.sub)

    resp = post(api_client, {"code": "auth-code"})

    assert resp.status_code == status.HTTP_200_OK
    assert Seller.objects.count() == 1


@pytest.mark.django_db
@pytest.mark.parametrize("seller_status", [SellerStatus.SUSPENDED, SellerStatus.BANNED])
def test_inactive_seller_cannot_sign_in_with_google(api_client, seller_factory, google_identity, seller_status):
    seller_factory(email=IDENTITY.email, status=seller_status)

    resp = post(api_client, {"code": "auth-code"})

    assert resp.status_code == status.HTTP_403_FORBIDDEN
    assert "access" not in resp.data


@pytest.mark.django_db
def test_mfa_enabled_seller_gets_challenge_not_tokens(api_client, seller_factory, google_identity):
    seller_factory(email=IDENTITY.email, mfa_enabled=True)

    resp = post(api_client, {"code": "auth-code"})

    assert resp.status_code == status.HTTP_200_OK
    assert resp.data["mfa_required"] is True
    assert resp.data["email"] == IDENTITY.email
    assert "access" not in resp.data
    assert len(mail.outbox) == 1


@pytest.mark.django_db
def test_rejected_google_code_returns_401(api_client):
    with mock.patch.object(
        google_oauth, "authenticate_code", side_effect=google_oauth.GoogleAuthError("Code Google invalide ou expiré.")
    ):
        resp = post(api_client, {"code": "bad", "terms_accepted": True})

    assert resp.status_code == status.HTTP_401_UNAUTHORIZED
    assert Seller.objects.count() == 0


@pytest.mark.django_db
def test_missing_xhr_header_is_refused(api_client, google_identity):
    resp = api_client.post(reverse(URL), {"code": "auth-code", "terms_accepted": True}, format="json")

    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    google_identity.assert_not_called()


@pytest.mark.django_db
def test_unconfigured_google_returns_503(api_client, google_settings, google_identity):
    google_settings.GOOGLE_OAUTH_CLIENT_SECRET = ""

    resp = post(api_client, {"code": "auth-code"})

    assert resp.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    google_identity.assert_not_called()


@pytest.mark.django_db
def test_missing_code_is_validation_error(api_client, google_identity):
    resp = post(api_client, {"terms_accepted": True})

    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    google_identity.assert_not_called()


# --- google_oauth module -------------------------------------------------


def test_exchange_code_posts_secret_with_postmessage_redirect():
    fake = mock.Mock(status_code=200)
    fake.json.return_value = {"id_token": "jwt", "access_token": "a"}
    with mock.patch.object(google_oauth.requests, "post", return_value=fake) as post_mock:
        assert google_oauth.exchange_code("the-code") == "jwt"

    sent = post_mock.call_args.kwargs["data"]
    assert sent["code"] == "the-code"
    assert sent["client_secret"] == "test-secret"
    assert sent["redirect_uri"] == "postmessage"
    assert sent["grant_type"] == "authorization_code"
    assert post_mock.call_args.args[0] == google_oauth.GOOGLE_TOKEN_URI


def test_exchange_code_failure_raises():
    fake = mock.Mock(status_code=400)
    fake.json.return_value = {"error": "invalid_grant"}
    with mock.patch.object(google_oauth.requests, "post", return_value=fake):
        with pytest.raises(google_oauth.GoogleAuthError):
            google_oauth.exchange_code("expired")


def test_exchange_code_network_error_raises():
    with mock.patch.object(
        google_oauth.requests, "post", side_effect=google_oauth.requests.ConnectionError()
    ):
        with pytest.raises(google_oauth.GoogleAuthError):
            google_oauth.exchange_code("code")


def test_verify_id_token_checks_audience_and_returns_identity():
    claims = {
        "sub": "123",
        "email": "Ama@Example.ci",
        "email_verified": True,
        "given_name": "Ama",
        "family_name": "K",
    }
    with mock.patch.object(google_oauth.google_id_token, "verify_oauth2_token", return_value=claims) as verify:
        identity = google_oauth.verify_id_token("jwt")

    assert verify.call_args.kwargs["audience"] == "test-client-id.apps.googleusercontent.com"
    assert verify.call_args.kwargs["clock_skew_in_seconds"] == google_oauth.CLOCK_SKEW_SECONDS
    assert identity == google_oauth.GoogleIdentity(sub="123", email="ama@example.ci", first_name="Ama", last_name="K")


def test_verify_id_token_rejects_unverified_email():
    claims = {"sub": "123", "email": "ama@example.ci", "email_verified": False}
    with mock.patch.object(google_oauth.google_id_token, "verify_oauth2_token", return_value=claims):
        with pytest.raises(google_oauth.GoogleAuthError):
            google_oauth.verify_id_token("jwt")


def test_verify_id_token_rejects_bad_signature():
    with mock.patch.object(
        google_oauth.google_id_token, "verify_oauth2_token", side_effect=ValueError("Wrong audience")
    ):
        with pytest.raises(google_oauth.GoogleAuthError):
            google_oauth.verify_id_token("jwt")


def _signed_google_token(iat_offset_seconds):
    """A real RS256 ID token signed by a throwaway key, plus its public cert."""
    import datetime
    import time

    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.x509.oid import NameOID
    from google.auth import crypt, jwt

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pem = key.private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()
    )
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "test")])
    now_dt = datetime.datetime.now(datetime.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(1)
        .not_valid_before(now_dt - datetime.timedelta(days=1))
        .not_valid_after(now_dt + datetime.timedelta(days=1))
        .sign(key, hashes.SHA256())
    )
    now = int(time.time()) + iat_offset_seconds
    payload = {
        "iss": "https://accounts.google.com",
        "aud": "test-client-id.apps.googleusercontent.com",
        "sub": "42",
        "email": "ama@example.ci",
        "email_verified": True,
        "iat": now,
        "exp": now + 3600,
    }
    token = jwt.encode(crypt.RSASigner.from_string(pem, key_id="k1"), payload)
    return token, {"k1": cert.public_bytes(serialization.Encoding.PEM)}


def test_verify_id_token_tolerates_server_clock_behind_google():
    """Regression: a server clock a few seconds behind Google must not reject fresh tokens."""
    token, certs = _signed_google_token(iat_offset_seconds=5)
    with mock.patch("google.oauth2.id_token._fetch_certs", return_value=certs):
        identity = google_oauth.verify_id_token(token)
    assert identity.sub == "42"


def test_verify_id_token_still_rejects_far_future_token():
    token, certs = _signed_google_token(iat_offset_seconds=600)
    with mock.patch("google.oauth2.id_token._fetch_certs", return_value=certs):
        with pytest.raises(google_oauth.GoogleAuthError):
            google_oauth.verify_id_token(token)
