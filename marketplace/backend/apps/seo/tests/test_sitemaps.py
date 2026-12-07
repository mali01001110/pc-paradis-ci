"""Sitemap and robots.txt behaviour.

The regression these guard against: the sitemap used to be built from the
request host (the API origin), so every <loc> pointed at a URL that host cannot
serve, and the product section listed soft-deleted listings the public API
404s. Assertions here are on whole URLs, not substrings — substring assertions
are exactly why the broken version passed CI.
"""
import re

import pytest
from django.core.management import call_command

from apps.categories.models import Brand, Category
from apps.products.models import Product, ProductStatus
from apps.shops.models import Shop

SITE = "https://www.pc-paradis.store"


@pytest.fixture(autouse=True)
def public_site(settings):
    """Assert against the real production origin, not the dev default."""
    settings.FRONTEND_URL = SITE


@pytest.fixture
def seeded(db):
    call_command("seed_catalogue")


def _locs(content: bytes) -> list[str]:
    return re.findall(r"<loc>([^<]+)</loc>", content.decode())


def _listing(seller, slug="rtx-4070-neuve", category="gpu", **kwargs):
    defaults = {
        "seller": seller,
        "category": Category.objects.get(slug=category),
        "brand": Brand.objects.get(name="MSI"),
        "title": "RTX 4070 neuve",
        "slug": slug,
        "price": 450000,
        "status": ProductStatus.AVAILABLE,
    }
    defaults.update(kwargs)
    return Product.objects.create(**defaults)


@pytest.mark.django_db
def test_every_loc_is_on_the_public_site(seeded, active_seller, api_client):
    _listing(active_seller)
    for url in ("/sitemap.xml", "/sitemap-pages.xml", "/sitemap-produits.xml", "/sitemap-categories.xml"):
        locs = _locs(api_client.get(url).content)
        assert locs, f"{url} produced no URLs"
        assert all(loc.startswith(f"{SITE}/") for loc in locs), (url, locs)


@pytest.mark.django_db
def test_product_section_uses_the_french_product_path(seeded, active_seller, api_client):
    _listing(active_seller)
    assert _locs(api_client.get("/sitemap-produits.xml").content) == [
        f"{SITE}/produit/rtx-4070-neuve"
    ]


@pytest.mark.django_db
def test_product_section_excludes_soft_deleted_listings(seeded, active_seller, api_client):
    _listing(active_seller, slug="vivante")
    _listing(active_seller, slug="supprimee", is_deleted=True)
    locs = _locs(api_client.get("/sitemap-produits.xml").content)
    assert locs == [f"{SITE}/produit/vivante"]


@pytest.mark.django_db
@pytest.mark.parametrize("status", [ProductStatus.HIDDEN, ProductStatus.PENDING_REVIEW, ProductStatus.REJECTED])
def test_product_section_excludes_unpublished_listings(seeded, active_seller, api_client, status):
    _listing(active_seller, slug="cachee", status=status)
    assert _locs(api_client.get("/sitemap-produits.xml").content) == []


@pytest.mark.django_db
def test_category_section_only_lists_categories_with_listings(seeded, active_seller, api_client):
    _listing(active_seller, category="gpu")
    locs = _locs(api_client.get("/sitemap-categories.xml").content)
    # The leaf and its family, and nothing else out of the 33 seeded categories.
    assert sorted(locs) == sorted(
        [f"{SITE}/categorie/gpu", f"{SITE}/categorie/composants-internes"]
    )


@pytest.mark.django_db
def test_category_section_is_empty_without_listings(seeded, api_client):
    assert _locs(api_client.get("/sitemap-categories.xml").content) == []


@pytest.mark.django_db
def test_shop_section_skips_shops_with_nothing_published(seeded, active_seller, seller_factory, api_client):
    Shop.objects.create(seller=active_seller, name="Boutique Active", slug="boutique-active")
    empty = seller_factory(email="empty@example.com", status="ACTIVE")
    Shop.objects.create(seller=empty, name="Boutique Vide", slug="boutique-vide")
    _listing(active_seller)

    assert _locs(api_client.get("/sitemap-boutiques.xml").content) == [
        f"{SITE}/boutique/boutique-active"
    ]


@pytest.mark.django_db
def test_pages_section_never_advertises_auth_routes(seeded, api_client):
    locs = _locs(api_client.get("/sitemap-pages.xml").content)
    assert not any("/auth" in loc for loc in locs)
    assert f"{SITE}/" in locs
    assert f"{SITE}/vendre-sur-pc-paradis" in locs


@pytest.mark.django_db
def test_index_skips_empty_sections(seeded, api_client):
    """With no listings only the hand-written pages section has URLs."""
    locs = _locs(api_client.get("/sitemap.xml").content)
    assert locs == [f"{SITE}/sitemap-pages.xml"]


@pytest.mark.django_db
def test_index_lists_populated_sections(seeded, active_seller, api_client):
    Shop.objects.create(seller=active_seller, name="Boutique", slug="boutique")
    _listing(active_seller)
    locs = _locs(api_client.get("/sitemap.xml").content)
    assert sorted(locs) == sorted(
        [
            f"{SITE}/sitemap-pages.xml",
            f"{SITE}/sitemap-categories.xml",
            f"{SITE}/sitemap-produits.xml",
            f"{SITE}/sitemap-boutiques.xml",
        ]
    )


@pytest.mark.django_db
def test_product_section_declares_the_image_namespace(seeded, active_seller, api_client):
    _listing(active_seller)
    body = api_client.get("/sitemap-produits.xml").content
    assert b"http://www.google.com/schemas/sitemap-image/1.1" in body


@pytest.mark.django_db
def test_robots_closes_the_api_host_and_points_at_the_public_sitemap(api_client):
    body = api_client.get("/robots.txt").content.decode()
    assert "User-agent: *" in body
    assert "Disallow: /" in body
    assert "Allow: /" not in body
    assert f"Sitemap: {SITE}/sitemap.xml" in body
