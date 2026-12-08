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
    """Les 29 categories feuille ont au moins un schema d'attributs (§14-25)."""
    leaf_slugs = [
        "cpu", "gpu", "carte-mere", "ram", "stockage", "alimentation", "boitier",
        "ventilateurs", "watercooling", "refroidissement-a-air",
        "ecrans", "claviers", "souris", "casques", "manettes",
        "volants", "joysticks", "tapis-de-souris", "chaises-gaming",
        "microphones", "webcams",
        "cables", "cables-rgb", "adaptateurs", "accessoires-pc",
        "tables-gaming",
        "uc-gamer", "laptop-gamer", "console-portable",
    ]
    for slug in leaf_slugs:
        cat = Category.objects.get(slug=slug)
        count = AttributeDefinition.objects.filter(category=cat).count()
        assert count >= 1, f"Category {slug} has {count} attributes — expected >= 1"


PC_COMPLETS_CHILDREN = {
    "uc-gamer": "UC Gamer",
    "laptop-gamer": "Laptop Gamer",
    "console-portable": "Console Portable",
}


@pytest.mark.django_db
def test_seed_creates_pc_complets_family(seeded_catalogue):
    family = Category.objects.get(slug="pc-complets")
    assert family.name == "PC Complets"
    assert family.parent is None
    children = family.children.order_by("sort_order")
    assert [c.slug for c in children] == list(PC_COMPLETS_CHILDREN)
    assert {c.slug: c.name for c in children} == PC_COMPLETS_CHILDREN


@pytest.mark.django_db
def test_category_tree_api_lists_pc_complets(api_client, seeded_catalogue):
    resp = api_client.get(reverse("categories:category-tree"))
    family = next(c for c in resp.data if c["slug"] == "pc-complets")
    assert [child["slug"] for child in family["children"]] == list(PC_COMPLETS_CHILDREN)
    # Every leaf ships its form fields with the tree (used by the seller form).
    for child in family["children"]:
        assert len(child["attributes"]) >= 10, child["slug"]


@pytest.mark.django_db
@pytest.mark.parametrize(
    "slug, required, filterable",
    [
        (
            "uc-gamer",
            {"processor", "graphics_card", "ram_capacity", "storage_capacity"},
            {
                "cpu_series", "gpu_series", "gpu_vram", "ram_capacity", "ram_type",
                "storage_capacity", "storage_type", "cooling_type", "case_type",
                "os", "wifi", "rgb", "peripherals_included", "color",
            },
        ),
        (
            "laptop-gamer",
            {"processor", "graphics_card", "ram_capacity", "storage_capacity", "screen_size"},
            {
                "cpu_series", "gpu_series", "gpu_vram", "ram_capacity", "ram_type",
                "storage_capacity", "storage_type", "screen_size", "screen_resolution",
                "refresh_rate", "panel_type", "layout", "rgb", "os",
            },
        ),
        (
            "console-portable",
            {"console_model", "storage_capacity"},
            {
                "console_model", "storage_capacity", "panel_type", "os",
                "tv_output", "games_included", "accessories_included", "color",
            },
        ),
    ],
)
def test_pc_complets_attribute_schemas(seeded_catalogue, slug, required, filterable):
    defs = list(AttributeDefinition.objects.filter(category__slug=slug))
    assert {d.key for d in defs if d.required} == required
    assert {d.key for d in defs if d.filterable} == filterable
    for d in defs:
        if d.value_type in ("select", "multiselect"):
            assert d.options, f"{slug}.{d.key} has no options"


@pytest.mark.django_db
def test_pc_complets_keys_keep_one_value_type(seeded_catalogue):
    """attr_<key> filters resolve a key across every category
    (filter_products_by_attribute), so a key used by PC Complets must have
    the same value_type wherever else it is defined."""
    pc_keys = set(
        AttributeDefinition.objects.filter(category__parent__slug="pc-complets")
        .values_list("key", flat=True)
    )
    for key in pc_keys:
        types = set(AttributeDefinition.objects.filter(key=key).values_list("value_type", flat=True))
        assert len(types) == 1, f"{key} has value types {types}"


@pytest.mark.django_db
def test_seed_creates_pc_complets_brands(seeded_catalogue):
    for name in (
        "Clone", "CyberPowerPC", "Clevo",
        "Nintendo", "Sony", "Valve", "Ayaneo", "Anbernic", "Analogue", "SEGA",
    ):
        assert Brand.objects.filter(name=name).exists(), name


@pytest.mark.django_db
def test_new_attribute_categories_are_filterable(seeded_catalogue):
    """Les nouvelles categories ont des attributs filtrables (§30)."""
    filterable_attrs = AttributeDefinition.objects.filter(
        category__slug__in=["ventilateurs", "casques", "chaises-gaming", "cables"],
        filterable=True,
    )
    assert filterable_attrs.count() >= 3


@pytest.mark.django_db
def test_brand_creation_requires_staff(api_client, auth_client, seeded_catalogue):
    """Brands are a shared taxonomy driving the facets — not public to write."""
    url = reverse("categories:brand-list")
    payload = {"name": "Marque Pirate"}

    assert api_client.post(url, payload).status_code == 401
    assert auth_client.post(url, payload).status_code == 403
    assert not Brand.objects.filter(name="Marque Pirate").exists()


@pytest.mark.django_db
def test_staff_can_still_create_a_brand(seeded_catalogue, staff_seller):
    from rest_framework_simplejwt.tokens import RefreshToken
    from rest_framework.test import APIClient

    client = APIClient()
    client.credentials(
        HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(staff_seller).access_token}"
    )
    resp = client.post(
        reverse("categories:brand-list"),
        {"name": "Marque Officielle", "slug": "marque-officielle"},
    )
    assert resp.status_code == 201, resp.content
    assert Brand.objects.filter(name="Marque Officielle").exists()


@pytest.mark.django_db
def test_air_cooling_category_is_named_and_slugged_for_air(seeded_catalogue):
    category = Category.objects.get(slug="refroidissement-a-air")
    assert category.name == "Refroidissement à air"
    assert not Category.objects.filter(slug="refroidissement-cpu").exists()


@pytest.mark.django_db
def test_the_rename_migration_moves_an_existing_row(seeded_catalogue):
    """seed_catalogue never touches existing rows, so the migration must.

    Runs the migration's own functions against a row put back to the old slug
    and name, which is the state of every already-deployed database.
    """
    import importlib

    from django.apps import apps as django_apps

    migration = importlib.import_module(
        "apps.categories.migrations.0006_rename_refroidissement_cpu"
    )
    Category.objects.filter(slug=migration.NEW_SLUG).update(
        slug=migration.OLD_SLUG, name=migration.OLD_NAME
    )

    migration.forwards(django_apps, None)
    moved = Category.objects.get(slug=migration.NEW_SLUG)
    assert moved.name == migration.NEW_NAME

    migration.backwards(django_apps, None)
    restored = Category.objects.get(slug=migration.OLD_SLUG)
    assert restored.name == migration.OLD_NAME


@pytest.mark.django_db
def test_renaming_the_category_keeps_its_listings(seeded_catalogue, active_seller):
    """The slug is the URL; products point at the row, so nothing is orphaned."""
    import importlib

    from django.apps import apps as django_apps

    from apps.products.models import Product

    category = Category.objects.get(slug="refroidissement-a-air")
    product = Product.objects.create(
        seller=active_seller, category=category, title="Ventirad Noctua", price=45000
    )

    migration = importlib.import_module(
        "apps.categories.migrations.0006_rename_refroidissement_cpu"
    )
    migration.backwards(django_apps, None)
    migration.forwards(django_apps, None)

    product.refresh_from_db()
    assert product.category.slug == "refroidissement-a-air"
