"""Per-route metadata: titles, canonicals, robots and JSON-LD.

Two things these lock down beyond the obvious. Nothing may claim delivery or
payment (the platform does neither), and no payload may carry aggregateRating or
review (there is no review model, so any value would be fabricated).
"""
import json
import re

import pytest
from django.core.management import call_command

from apps.categories.models import Brand, Category
from apps.products.models import Condition, Product, ProductStatus
from apps.shops.models import Shop

SITE = "https://www.pc-paradis.store"
ENDPOINT = "/api/v1/seo/page/"
#: Amounts are grouped with a narrow no-break space (French convention), so
#: assertions match the digits and allow whatever whitespace sits between them.
AMOUNT = r"(?:\s| | )*"


@pytest.fixture(autouse=True)
def public_site(settings):
    settings.FRONTEND_URL = SITE


@pytest.fixture
def seeded(db):
    call_command("seed_catalogue")


def meta(api_client, path):
    response = api_client.get(ENDPOINT, {"path": path})
    assert response.status_code == 200, response.content
    return response.json()


def schema_types(payload):
    return {block["@type"] for block in payload["jsonld"]}


def find_schema(payload, type_name):
    return next(block for block in payload["jsonld"] if block["@type"] == type_name)


def _listing(seller, **kwargs):
    defaults = {
        "seller": seller,
        "category": Category.objects.get(slug="gpu"),
        "brand": Brand.objects.get(name="MSI"),
        "title": "MSI RTX 4070 Ventus",
        "slug": "msi-rtx-4070-ventus",
        "price": 450000,
        "city": "Abidjan",
        "status": ProductStatus.AVAILABLE,
    }
    defaults.update(kwargs)
    return Product.objects.create(**defaults)


# --------------------------------------------------------------------------- #
# Hubs
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_home_carries_organization_and_website_schema(seeded, api_client):
    payload = meta(api_client, "/")
    assert payload["canonical"] == f"{SITE}/"
    assert payload["robots"] == "index, follow"
    assert payload["og_locale"] == "fr_CI"
    assert payload["og_site_name"] == "PC Paradis"
    assert schema_types(payload) == {"Organization", "WebSite"}
    search = find_schema(payload, "WebSite")["potentialAction"]
    assert search["target"]["urlTemplate"] == f"{SITE}/annonces?q={{search_term_string}}"


@pytest.mark.django_db
def test_organization_omits_contact_details_we_do_not_have(seeded, api_client):
    """No platform phone, address or social profile exists in the codebase."""
    org = find_schema(meta(api_client, "/"), "Organization")
    assert "telephone" not in org
    assert "address" not in org
    assert "sameAs" not in org


@pytest.mark.django_db
def test_sell_landing_page_is_indexable_and_describes_the_real_offer(seeded, api_client):
    payload = meta(api_client, "/vendre-sur-pc-paradis")
    assert payload["robots"] == "index, follow"
    assert payload["canonical"] == f"{SITE}/vendre-sur-pc-paradis"
    assert "sans commission" in payload["description"]


@pytest.mark.django_db
def test_every_non_home_page_has_breadcrumbs(seeded, api_client):
    for path in ("/categories", "/annonces", "/vendeurs", "/vendre-sur-pc-paradis"):
        assert "BreadcrumbList" in schema_types(meta(api_client, path)), path


# --------------------------------------------------------------------------- #
# Categories
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_category_with_listings_reports_the_real_count_and_floor_price(seeded, active_seller, api_client):
    _listing(active_seller, slug="a", price=450000)
    _listing(active_seller, slug="b", price=325000)
    payload = meta(api_client, "/categorie/gpu")

    assert payload["robots"] == "index, follow"
    assert payload["canonical"] == f"{SITE}/categorie/gpu"
    assert "2 annonces" in payload["description"]
    assert re.search(f"325{AMOUNT}000 FCFA", payload["description"])
    assert payload["h1"] == "Cartes graphiques à Abidjan"


@pytest.mark.django_db
def test_empty_category_is_noindex(seeded, api_client):
    payload = meta(api_client, "/categorie/gpu")
    assert payload["status"] == 200
    assert payload["robots"] == "noindex, follow"


@pytest.mark.django_db
def test_family_category_counts_listings_of_its_leaves(seeded, active_seller, api_client):
    _listing(active_seller)
    payload = meta(api_client, "/categorie/composants-internes")
    assert payload["robots"] == "index, follow"
    assert "1 annonces" in payload["description"]


@pytest.mark.django_db
def test_category_links_to_its_listings(seeded, active_seller, api_client):
    _listing(active_seller)
    hrefs = [link["href"] for link in meta(api_client, "/categorie/gpu")["links"]]
    assert "/produit/msi-rtx-4070-ventus" in hrefs


@pytest.mark.django_db
def test_unknown_category_is_a_404(seeded, api_client):
    assert meta(api_client, "/categorie/imprimantes")["status"] == 404


# --------------------------------------------------------------------------- #
# Listings
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_listing_metadata_and_product_schema(seeded, active_seller, api_client):
    Shop.objects.create(seller=active_seller, name="TechStore", slug="techstore")
    _listing(active_seller)
    payload = meta(api_client, "/produit/msi-rtx-4070-ventus")

    assert payload["status"] == 200
    assert payload["og_type"] == "product"
    assert payload["canonical"] == f"{SITE}/produit/msi-rtx-4070-ventus"
    assert payload["h1"] == "MSI RTX 4070 Ventus"
    assert re.search(f"450{AMOUNT}000 FCFA", payload["title"])

    product = find_schema(payload, "Product")
    assert product["brand"] == {"@type": "Brand", "name": "MSI"}
    assert product["offers"]["priceCurrency"] == "XOF"
    assert product["offers"]["price"] == "450000"
    assert product["offers"]["url"] == f"{SITE}/produit/msi-rtx-4070-ventus"
    assert product["offers"]["seller"] == {"@type": "Organization", "name": "TechStore"}


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("condition", "expected"),
    [
        (Condition.NEW, "https://schema.org/NewCondition"),
        (Condition.USED, "https://schema.org/UsedCondition"),
        (Condition.REFURBISHED, "https://schema.org/RefurbishedCondition"),
        (Condition.WELL_USED, "https://schema.org/UsedCondition"),
    ],
)
def test_condition_maps_to_schema_org(seeded, active_seller, api_client, condition, expected):
    """RECONDITIONNE used to collapse to UsedCondition, losing the distinction."""
    _listing(active_seller, condition=condition)
    payload = meta(api_client, "/produit/msi-rtx-4070-ventus")
    assert find_schema(payload, "Product")["offers"]["itemCondition"] == expected


@pytest.mark.django_db
def test_listing_schema_never_fabricates_ratings(seeded, active_seller, api_client):
    _listing(active_seller)
    product = find_schema(meta(api_client, "/produit/msi-rtx-4070-ventus"), "Product")
    assert "aggregateRating" not in product
    assert "review" not in product


@pytest.mark.django_db
def test_listing_breadcrumb_walks_family_then_leaf(seeded, active_seller, api_client):
    _listing(active_seller)
    crumbs = find_schema(
        meta(api_client, "/produit/msi-rtx-4070-ventus"), "BreadcrumbList"
    )["itemListElement"]
    assert [c["item"] for c in crumbs] == [
        f"{SITE}/",
        f"{SITE}/categories",
        f"{SITE}/categorie/composants-internes",
        f"{SITE}/categorie/gpu",
        f"{SITE}/produit/msi-rtx-4070-ventus",
    ]


@pytest.mark.django_db
@pytest.mark.parametrize(
    "kwargs",
    [
        {"is_deleted": True},
        {"status": ProductStatus.HIDDEN},
        {"status": ProductStatus.PENDING_REVIEW},
    ],
)
def test_unpublished_listing_is_a_404(seeded, active_seller, api_client, kwargs):
    _listing(active_seller, **kwargs)
    assert meta(api_client, "/produit/msi-rtx-4070-ventus")["status"] == 404


@pytest.mark.django_db
def test_listing_metadata_does_not_increment_views(seeded, active_seller, api_client):
    """Crawlers hit this endpoint; PublicProductDetailView counts views, this must not."""
    product = _listing(active_seller)
    meta(api_client, "/produit/msi-rtx-4070-ventus")
    product.refresh_from_db()
    assert product.views_count == 0


# --------------------------------------------------------------------------- #
# Shops
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_shop_with_listings_is_indexable(seeded, active_seller, api_client):
    Shop.objects.create(seller=active_seller, name="TechStore", slug="techstore", city="Abidjan")
    _listing(active_seller)
    payload = meta(api_client, "/boutique/techstore")

    assert payload["robots"] == "index, follow"
    assert payload["h1"] == "TechStore"
    store = find_schema(payload, "Store")
    assert store["address"]["addressLocality"] == "Abidjan"
    assert store["address"]["addressCountry"] == "CI"


@pytest.mark.django_db
def test_shop_without_listings_is_noindex(seeded, active_seller, api_client):
    Shop.objects.create(seller=active_seller, name="Vide", slug="vide")
    assert meta(api_client, "/boutique/vide")["robots"] == "noindex, follow"


@pytest.mark.django_db
def test_inactive_shop_is_a_404(seeded, active_seller, api_client):
    Shop.objects.create(seller=active_seller, name="Fermee", slug="fermee", is_active=False)
    assert meta(api_client, "/boutique/fermee")["status"] == 404


# --------------------------------------------------------------------------- #
# Private and unknown paths
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
@pytest.mark.parametrize(
    "path",
    ["/auth/login", "/auth/register", "/seller", "/seller/products", "/admin/products"],
)
def test_private_surfaces_are_never_indexed(seeded, api_client, path):
    payload = meta(api_client, path)
    assert payload["robots"] == "noindex, nofollow"
    assert payload["canonical"] == ""


@pytest.mark.django_db
def test_unknown_path_is_a_404_with_a_way_out(seeded, api_client):
    payload = meta(api_client, "/ceci-nexiste-pas")
    assert payload["status"] == 404
    assert payload["robots"] == "noindex, follow"
    assert "/annonces" in [link["href"] for link in payload["links"]]


@pytest.mark.django_db
def test_trailing_slash_and_query_resolve_to_the_same_page(seeded, api_client):
    plain = meta(api_client, "/annonces")
    assert meta(api_client, "/annonces/")["canonical"] == plain["canonical"]
    assert meta(api_client, "/annonces?page=2")["canonical"] == plain["canonical"]


@pytest.mark.django_db
def test_no_page_promises_delivery_or_payment(seeded, active_seller, api_client):
    """The platform neither delivers nor takes payment (keyword-map.md §1.1)."""
    Shop.objects.create(seller=active_seller, name="TechStore", slug="techstore")
    _listing(active_seller)
    banned = ("livraison", "livr", "paiement", "orange money", "wave", "mtn", "moov", "payer")
    for path in (
        "/",
        "/categories",
        "/annonces",
        "/vendeurs",
        "/vendre-sur-pc-paradis",
        "/categorie/gpu",
        "/produit/msi-rtx-4070-ventus",
        "/boutique/techstore",
    ):
        payload = meta(api_client, path)
        haystack = " ".join(
            [payload["title"], payload["description"], *payload["paragraphs"], json.dumps(payload["jsonld"])]
        ).lower()
        for word in banned:
            assert word not in haystack, (path, word)


@pytest.mark.django_db
def test_category_editorial_copy_reaches_the_no_js_block(seeded, active_seller, api_client):
    """Intro and buying guide are written in the admin, not generated."""
    _listing(active_seller)
    category = Category.objects.get(slug="gpu")
    category.description = "Cartes graphiques NVIDIA et AMD."
    category.guide = "Vérifiez la compatibilité avec votre alimentation."
    category.save()

    payload = meta(api_client, "/categorie/gpu")
    assert payload["paragraphs"] == [
        "Cartes graphiques NVIDIA et AMD.",
        "Vérifiez la compatibilité avec votre alimentation.",
    ]


@pytest.mark.django_db
def test_a_category_without_copy_renders_no_paragraphs(seeded, active_seller, api_client):
    _listing(active_seller)
    assert meta(api_client, "/categorie/gpu")["paragraphs"] == []
