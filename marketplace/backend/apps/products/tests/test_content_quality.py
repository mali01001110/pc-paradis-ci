"""Image alt text, upload file names and the description-quality warning.

These back the Phase 3 on-page work: images carry text of their own, uploads get
a readable name, and thin descriptions are surfaced to the seller and to
moderators — surfaced only. Nothing here writes copy on a seller's behalf.
"""
import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.urls import reverse
from PIL import Image

from apps.categories.models import Brand, Category
from apps.products.models import (
    THIN_DESCRIPTION_WORDS,
    Product,
    ProductImage,
    ProductStatus,
)
from apps.shops.models import Shop


@pytest.fixture
def seeded(db):
    call_command("seed_catalogue")


def _listing(seller, **kwargs):
    defaults = {
        "seller": seller,
        "category": Category.objects.get(slug="gpu"),
        "brand": Brand.objects.get(name="MSI"),
        "title": "RTX 4070 Ventus",
        "price": 450000,
        "status": ProductStatus.AVAILABLE,
    }
    defaults.update(kwargs)
    return Product.objects.create(**defaults)


def _upload(name="IMG_20240113_092233.jpg"):
    buffer = io.BytesIO()
    Image.new("RGB", (20, 20), (120, 60, 200)).save(buffer, format="JPEG")
    buffer.seek(0)
    return SimpleUploadedFile(name, buffer.read(), content_type="image/jpeg")


# --------------------------------------------------------------------------- #
# Alt text
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_alt_text_is_generated_from_the_listing(seeded, active_seller):
    product = _listing(active_seller, model="Ventus 2X 12G OC")
    image = ProductImage.objects.create(product=product, image=_upload())
    assert image.alt_text == "RTX 4070 Ventus - Ventus 2X 12G OC"


@pytest.mark.django_db
def test_alt_text_falls_back_to_the_brand_when_there_is_no_model(seeded, active_seller):
    product = _listing(active_seller, model="")
    image = ProductImage.objects.create(product=product, image=_upload())
    assert image.alt_text == "RTX 4070 Ventus - MSI"


@pytest.mark.django_db
def test_alt_text_does_not_repeat_what_the_title_already_says(seeded, active_seller):
    product = _listing(active_seller, title="MSI RTX 4070 Ventus", model="MSI")
    image = ProductImage.objects.create(product=product, image=_upload())
    assert image.alt_text == "MSI RTX 4070 Ventus"


@pytest.mark.django_db
def test_a_seller_written_alt_text_is_kept(seeded, active_seller):
    product = _listing(active_seller)
    image = ProductImage.objects.create(
        product=product, image=_upload(), alt_text="Vue de face, boîte incluse"
    )
    image.refresh_from_db()
    assert image.alt_text == "Vue de face, boîte incluse"


@pytest.mark.django_db
def test_alt_text_is_exposed_by_the_api(seeded, active_seller, api_client):
    product = _listing(active_seller, slug="rtx-4070-ventus")
    ProductImage.objects.create(product=product, image=_upload(), is_primary=True)
    response = api_client.get(f"/api/v1/products/{product.slug}/")
    assert response.status_code == 200
    assert response.json()["images"][0]["alt_text"] == "RTX 4070 Ventus - MSI"


# --------------------------------------------------------------------------- #
# Upload file names
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_uploads_are_renamed_after_the_listing(seeded, active_seller):
    """A phone's IMG_2024... tells a reader (and an image search) nothing."""
    product = _listing(active_seller, slug="msi-rtx-4070-ventus")
    image = ProductImage.objects.create(product=product, image=_upload())
    assert "msi-rtx-4070-ventus" in image.image.name
    assert "IMG_20240113" not in image.image.name
    assert image.image.name.endswith(".jpg")


@pytest.mark.django_db
def test_two_photos_of_one_listing_do_not_collide(seeded, active_seller):
    product = _listing(active_seller, slug="msi-rtx-4070-ventus")
    first = ProductImage.objects.create(product=product, image=_upload("a.jpg"))
    second = ProductImage.objects.create(product=product, image=_upload("b.jpg"))
    assert first.image.name != second.image.name


# --------------------------------------------------------------------------- #
# Description quality
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_a_short_description_is_flagged(seeded, active_seller):
    product = _listing(active_seller, description="Carte graphique en bon état.")
    assert product.has_thin_description()
    assert product.description_word_count() == 5


@pytest.mark.django_db
def test_a_full_description_is_not_flagged(seeded, active_seller):
    product = _listing(active_seller, description=" ".join(["mot"] * THIN_DESCRIPTION_WORDS))
    assert not product.has_thin_description()


@pytest.mark.django_db
def test_the_seller_list_carries_the_warning(seeded, active_seller, auth_client):
    _listing(active_seller, description="Trop court.")
    response = auth_client.get(reverse("products:my-products"))
    assert response.status_code == 200
    quality = response.json()["results"][0]["description_quality"]
    assert quality == {"words": 2, "is_thin": True, "minimum_words": THIN_DESCRIPTION_WORDS}


@pytest.mark.django_db
def test_the_public_catalogue_does_not_advertise_thin_listings(seeded, active_seller, api_client):
    """Buyers have no business seeing which listings the seller under-wrote."""
    _listing(active_seller, description="Trop court.")
    response = api_client.get(reverse("products:product-list"))
    assert "description_quality" not in response.json()["results"][0]


@pytest.mark.django_db
def test_the_report_command_lists_thin_and_duplicated_descriptions(seeded, active_seller, capsys):
    _listing(active_seller, slug="courte", description="Trop court.")
    shared = "Exactement la même description recopiée sur deux annonces."
    _listing(active_seller, slug="copie-a", description=shared)
    _listing(active_seller, slug="copie-b", description=shared)

    call_command("report_thin_listings")
    out = capsys.readouterr().out

    assert "/produit/courte" in out
    assert "/produit/copie-a" in out
    assert "/produit/copie-b" in out


# --------------------------------------------------------------------------- #
# Shop link
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_the_listing_exposes_the_real_shop_slug(seeded, active_seller, api_client):
    """The frontend used to guess it from the name, which breaks on accents."""
    Shop.objects.create(seller=active_seller, name="Électro Pro", city="Abidjan")
    product = _listing(active_seller, slug="rtx-4070")
    body = api_client.get(f"/api/v1/products/{product.slug}/").json()
    assert body["shop_slug"] == "electro-pro"
    assert body["shop_name"] == "Électro Pro"


@pytest.mark.django_db
def test_no_shop_slug_when_the_seller_has_no_shop(seeded, active_seller, api_client):
    product = _listing(active_seller, slug="rtx-4070")
    body = api_client.get(f"/api/v1/products/{product.slug}/").json()
    assert body["shop_slug"] is None


@pytest.mark.django_db
def test_no_shop_slug_when_the_shop_is_closed(seeded, active_seller, api_client):
    Shop.objects.create(seller=active_seller, name="Fermee", is_active=False)
    product = _listing(active_seller, slug="rtx-4070")
    assert api_client.get(f"/api/v1/products/{product.slug}/").json()["shop_slug"] is None


# --------------------------------------------------------------------------- #
# Category editorial copy
# --------------------------------------------------------------------------- #


@pytest.mark.django_db
def test_category_intro_and_guide_reach_the_frontend(seeded, api_client):
    category = Category.objects.get(slug="gpu")
    category.description = "Cartes graphiques NVIDIA et AMD en Côte d'Ivoire."
    category.guide = "Vérifiez la compatibilité avec votre alimentation."
    category.save()

    tree = api_client.get(reverse("categories:category-tree")).json()
    leaf = next(
        child
        for family in tree
        for child in family["children"]
        if child["slug"] == "gpu"
    )
    assert leaf["description"] == "Cartes graphiques NVIDIA et AMD en Côte d'Ivoire."
    assert leaf["guide"] == "Vérifiez la compatibilité avec votre alimentation."


@pytest.mark.django_db
def test_categories_ship_without_editorial_copy(seeded, api_client):
    """Seeding writes no copy: an unwritten intro stays empty, not generated."""
    tree = api_client.get(reverse("categories:category-tree")).json()
    leaf = next(c for f in tree for c in f["children"] if c["slug"] == "gpu")
    assert leaf["description"] == ""
    assert leaf["guide"] == ""
