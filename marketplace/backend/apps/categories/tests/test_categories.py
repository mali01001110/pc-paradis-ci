"""Tests for the catalogue API (spec §11, §30, §53)."""
import pytest
from django.core.cache import cache
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status

from apps.categories.models import AttributeDefinition, Brand, Category


@pytest.fixture
def seeded_catalogue(db):
    call_command("seed_catalogue")
    return True


@pytest.mark.django_db
def test_seed_creates_categories(seeded_catalogue):
    assert Category.objects.filter(slug="composants-internes").exists()
    assert Category.objects.filter(slug="cpu").exists()
    assert Category.objects.filter(slug="stockage").exists()


@pytest.mark.django_db
def test_seed_catalogue_is_idempotent():
    call_command("seed_catalogue")
    initial_counts = (
        Category.objects.count(),
        Brand.objects.count(),
        AttributeDefinition.objects.count(),
    )

    call_command("seed_catalogue")

    assert (
        Category.objects.count(),
        Brand.objects.count(),
        AttributeDefinition.objects.count(),
    ) == initial_counts


@pytest.mark.django_db
def test_seed_storage_is_single_category(seeded_catalogue):
    """Storage must be ONE category — no SSD/NVMe/HDD split (spec §12)."""
    assert Category.objects.filter(slug="ssd").count() == 0
    assert Category.objects.filter(slug="nvme").count() == 0
    assert Category.objects.filter(slug="hdd").count() == 0
    assert Category.objects.filter(slug="stockage").count() == 1


@pytest.mark.django_db
def test_seed_creates_brands(seeded_catalogue):
    assert Brand.objects.filter(name="NVIDIA").exists()
    assert Brand.objects.filter(name="Corsair").exists()


@pytest.mark.django_db
def test_seed_creates_brands_from_every_category(seeded_catalogue):
    # One manufacturer from BRANDS_BY_CATEGORY per family of categories.
    for name in ("PNY", "Thermalright", "Keychron", "Fanatec", "Secretlab", "Ugreen"):
        assert Brand.objects.filter(name=name).exists(), name


@pytest.mark.django_db
def test_seed_skips_brand_whose_slug_is_taken():
    # A brand created in the admin with another spelling must not make the
    # seed (run at every backend start) fail on the unique slug.
    Brand.objects.create(name="Thermal-Right", slug="thermalright")
    call_command("seed_catalogue", "--brands")
    assert Brand.objects.filter(slug="thermalright").count() == 1
    assert not Brand.objects.filter(name="Thermalright").exists()


@pytest.mark.django_db
def test_seed_creates_attributes(seeded_catalogue):
    cpu = Category.objects.get(slug="cpu")
    assert AttributeDefinition.objects.filter(category=cpu, key="cores").exists()
    gpu = Category.objects.get(slug="gpu")
    assert AttributeDefinition.objects.filter(category=gpu, key="vram").exists()


@pytest.mark.django_db
def test_category_tree_api(api_client, seeded_catalogue):
    resp = api_client.get(reverse("categories:category-tree"))
    assert resp.status_code == status.HTTP_200_OK
    top = next(c for c in resp.data if c["slug"] == "composants-internes")
    assert any(child["slug"] == "cpu" for child in top["children"])
    accessoires = next(c for c in resp.data if c["slug"] == "accessoires")
    composants_externes = next(c for c in resp.data if c["slug"] == "composants-externes")
    assert any(child["slug"] == "chaises-gaming" for child in accessoires["children"])
    assert not any(child["slug"] == "chaises-gaming" for child in composants_externes["children"])


@pytest.mark.django_db
def test_category_tree_api_refreshes_cached_empty_result(api_client, seeded_catalogue):
    cache.set("category-tree", [], timeout=3600)

    resp = api_client.get(reverse("categories:category-tree"))

    assert resp.status_code == status.HTTP_200_OK
    assert any(category["slug"] == "composants-internes" for category in resp.data)


@pytest.mark.django_db
def test_category_attributes_api(api_client, seeded_catalogue):
    resp = api_client.get(reverse("categories:category-attributes", args=["gpu"]))
    assert resp.status_code == status.HTTP_200_OK
    keys = {a["key"] for a in resp.data}
    assert "vram" in keys
    assert "ray_tracing" in keys


@pytest.mark.django_db
def test_brands_api(api_client, seeded_catalogue):
    resp = api_client.get(reverse("categories:brand-list"))
    assert resp.status_code == status.HTTP_200_OK
    assert any(b["name"] == "ASUS" for b in resp.data)


@pytest.mark.django_db
def test_all_leaf_categories_have_attribute_schemas(seeded_catalogue):
    """Les 26 categories feuille ont au moins un schema d'attributs (§14-25)."""
    leaf_slugs = [
        "cpu", "gpu", "carte-mere", "ram", "stockage", "alimentation", "boitier",
        "ventilateurs", "watercooling", "refroidissement-cpu",
        "ecrans", "claviers", "souris", "casques", "manettes",
        "volants", "joysticks", "tapis-de-souris", "chaises-gaming",
        "microphones", "webcams",
        "cables", "cables-rgb", "adaptateurs", "accessoires-pc",
        "tables-gaming",
    ]
    for slug in leaf_slugs:
        cat = Category.objects.get(slug=slug)
        count = AttributeDefinition.objects.filter(category=cat).count()
        assert count >= 1, f"Category {slug} has {count} attributes — expected >= 1"


@pytest.mark.django_db
def test_new_attribute_categories_are_filterable(seeded_catalogue):
    """Les nouvelles categories ont des attributs filtrables (§30)."""
    filterable_attrs = AttributeDefinition.objects.filter(
        category__slug__in=["ventilateurs", "casques", "chaises-gaming", "cables"],
        filterable=True,
    )
    assert filterable_attrs.count() >= 3
