"""Tests for seller registration (spec §6)."""
import pytest
from django.core import mail
from django.urls import reverse
from rest_framework import status

from apps.accounts.models import Seller, SellerStatus


def register_body(**overrides):
    base = {
        "email": "vendeur@exemple.ci",
        "first_name": "Jean",
        "last_name": "Kouassi",
        "business_name": "TechStore",
        "phone": "+2250708091011",
        "whatsapp": "+2250708091011",
        "password": "S3cur3-Passw0rd!",
        "password2": "S3cur3-Passw0rd!",
        "terms_accepted": True,
    }
    base.update(overrides)
    return base


def post_registration(api_client, **overrides):
    payload = register_body(**overrides)
    return api_client.post(reverse("accounts:register"), payload, format="json")


@pytest.mark.django_db
def test_register_creates_active_seller_no_email(api_client):
    resp = post_registration(api_client)
    assert resp.status_code == status.HTTP_201_CREATED
    seller = Seller.objects.get(email="vendeur@exemple.ci")
    assert seller.status == SellerStatus.ACTIVE
    assert seller.terms_accepted is True
    assert len(mail.outbox) == 0


@pytest.mark.django_db
def test_register_requires_matching_passwords(api_client):
    resp = post_registration(api_client, password2="Different-Pass!")
    assert resp.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_register_requires_terms_acceptance(api_client):
    resp = post_registration(api_client, terms_accepted=False)
    assert resp.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_register_rejects_filled_honeypot(api_client):
    resp = post_registration(api_client, website="http://spam.tld")
    assert resp.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_register_rejects_duplicate_email(api_client, seller_factory):
    seller_factory(email="vendeur@exemple.ci")
    resp = post_registration(api_client, email="vendeur@exemple.ci")
    assert resp.status_code == status.HTTP_400_BAD_REQUEST
