"""Security-focused tests: permissions, unauthorized access, rate limiting (§53)."""
from unittest.mock import patch

import pytest
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status

from apps.accounts.tests.test_registration import post_registration


@pytest.mark.django_db
def test_logout_requires_authentication(api_client):
    resp = api_client.post(reverse("accounts:logout"), format="json")
    assert resp.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
def test_mfa_endpoints_require_authentication(api_client):
    resp = api_client.post(reverse("accounts:mfa-enable"), {"password": "x"}, format="json")
    assert resp.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
def test_register_is_rate_limited(api_client):
    # Default DRF anon throttle is generous (200/min); the register scope is 10/min.
    # Verify the register scope throttle applies after exceeding it.
    for _ in range(10):
        api_client.post(
            reverse("accounts:register"),
            {
                "email": f"u{_}@exemple.ci",
                "password": "S3cur3-Passw0rd!",
                "password2": "S3cur3-Passw0rd!",
                "terms_accepted": True,
            },
            format="json",
        )
    resp = api_client.post(
        reverse("accounts:register"),
        {
            "email": "overflow@exemple.ci",
            "password": "S3cur3-Passw0rd!",
            "password2": "S3cur3-Passw0rd!",
            "terms_accepted": True,
        },
        format="json",
    )
    assert resp.status_code == status.HTTP_429_TOO_MANY_REQUESTS


@pytest.mark.django_db
def test_register_returns_201_when_cache_unavailable(api_client):
    # Simulate an unreachable Redis: cache.get/set raise before the view runs.
    # The resilient throttle must fail open and never produce a 500.
    with patch.object(cache, "get", side_effect=ConnectionError("Redis down")), \
            patch.object(cache, "set", side_effect=ConnectionError("Redis down")):
        resp = post_registration(api_client, email="cache-down@exemple.ci")
    assert resp.status_code == status.HTTP_201_CREATED


@pytest.mark.django_db
def test_register_returns_201_when_cache_write_fails(api_client):
    # cache.get works but cache.set (recording the hit) raises: the request is
    # still allowed and recorded nowhere — fail open on the write path too.
    with patch.object(cache, "get", return_value=[]), \
            patch.object(cache, "set", side_effect=ConnectionError("Redis down")):
        resp = post_registration(api_client, email="cache-write-fail@exemple.ci")
    assert resp.status_code == status.HTTP_201_CREATED


@pytest.mark.django_db
def test_passwords_are_never_stored_in_plaintext(active_seller):
    assert "S3cur3-Passw0rd!" not in active_seller.password
    assert active_seller.password != "S3cur3-Passw0rd!"
