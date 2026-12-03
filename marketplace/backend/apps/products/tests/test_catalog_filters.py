"""Catalogue filters: multi-value brand/condition, location, recency, photos,
and the facets endpoint that feeds the filter panel (spec §34)."""
from datetime import timedelta

import pytest
from django.urls import reverse
from django.utils import timezone

from apps.categories.models import Brand, Category
from apps.categories.models import AttributeDefinition
from apps.products.models import Product, ProductAttributeValue, ProductImage

from .test_products import make_product, seeded  # noqa: F401 (fixture)


@pytest.fixture
def gpu_category(seeded):
    return Category.objects.get(slug="gpu")


@pytest.fixture
def brands(seeded):
    return {name: Brand.objects.get(name=name) for name in ("MSI", "ASUS", "Gigabyte")}


def _titles(resp):
    return sorted(p["title"] for p in resp.data["results"])


def _list(api_client, **params):
    return api_client.get(reverse("products:product-list"), params)


@pytest.mark.django_db
class TestMultiValueFilters:
    def test_brand_slug_accepts_several_brands(self, api_client, active_seller, gpu_category, brands):
        make_product(active_seller, gpu_category, brands["MSI"], title="A")
        make_product(active_seller, gpu_category, brands["ASUS"], title="B")
        make_product(active_seller, gpu_category, brands["Gigabyte"], title="C")
        resp = _list(api_client, brand_slug="msi,asus")
        assert _titles(resp) == ["A", "B"]

    def test_single_brand_slug_still_works(self, api_client, active_seller, gpu_category, brands):
        make_product(active_seller, gpu_category, brands["MSI"], title="A")
        make_product(active_seller, gpu_category, brands["ASUS"], title="B")
        assert _titles(_list(api_client, brand_slug="msi")) == ["A"]

    def test_condition_accepts_several_values(self, api_client, active_seller, gpu_category, brands):
        make_product(active_seller, gpu_category, brands["MSI"], title="A", condition="NEUF")
        make_product(active_seller, gpu_category, brands["MSI"], title="B", condition="OCCASION")
        make_product(active_seller, gpu_category, brands["MSI"], title="C", condition="UTILISE")
        assert _titles(_list(api_client, condition="NEUF,OCCASION")) == ["A", "B"]


@pytest.mark.django_db
class TestLocationFilters:
    def test_city_is_case_insensitive(self, api_client, active_seller, gpu_category, brands):
        make_product(active_seller, gpu_category, brands["MSI"], title="A", city="Abidjan")
        make_product(active_seller, gpu_category, brands["MSI"], title="B", city="Bouake")
        assert _titles(_list(api_client, city="abidjan")) == ["A"]

    def test_commune_matches_part_of_the_name(self, api_client, active_seller, gpu_category, brands):
        make_product(active_seller, gpu_category, brands["MSI"], title="A", commune="Yopougon")
        make_product(active_seller, gpu_category, brands["MSI"], title="B", commune="Cocody")
        assert _titles(_list(api_client, commune="yop")) == ["A"]


@pytest.mark.django_db
class TestRecencyAndPhotos:
    def test_posted_within_days(self, api_client, active_seller, gpu_category, brands):
        make_product(active_seller, gpu_category, brands["MSI"], title="Recent")
        old = make_product(active_seller, gpu_category, brands["MSI"], title="Old")
        Product.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=10))
        assert _titles(_list(api_client, posted_within="7")) == ["Recent"]
        assert _titles(_list(api_client, posted_within="30")) == ["Old", "Recent"]

    def test_posted_within_ignores_invalid_value(self, api_client, active_seller, gpu_category, brands):
        make_product(active_seller, gpu_category, brands["MSI"], title="A")
        resp = _list(api_client, posted_within="abc")
        assert resp.status_code == 200
        assert _titles(resp) == ["A"]

    def test_has_images(self, api_client, active_seller, gpu_category, brands):
        with_photo = make_product(active_seller, gpu_category, brands["MSI"], title="Photo")
        make_product(active_seller, gpu_category, brands["MSI"], title="NoPhoto")
        ProductImage.objects.create(product=with_photo, image="products/x.webp", is_primary=True)
        assert _titles(_list(api_client, has_images="true")) == ["Photo"]


@pytest.mark.django_db
class TestFacets:
    url = "/api/v1/products/facets/"

    def test_facets_count_available_products(self, api_client, active_seller, gpu_category, brands):
        make_product(active_seller, gpu_category, brands["MSI"], condition="NEUF", city="Abidjan")
        make_product(active_seller, gpu_category, brands["MSI"], condition="OCCASION", city="Abidjan")
        make_product(active_seller, gpu_category, brands["ASUS"], condition="NEUF", city="Bouake")
        make_product(active_seller, gpu_category, brands["ASUS"], status="SOLD")
        make_product(active_seller, gpu_category, brands["ASUS"], is_deleted=True)

        resp = api_client.get(self.url)
        assert resp.status_code == 200
        assert resp.data["brands"] == [
            {"slug": "asus", "name": "ASUS", "count": 1},
            {"slug": "msi", "name": "MSI", "count": 2},
        ]
        assert resp.data["cities"] == [
            {"name": "Abidjan", "count": 2},
            {"name": "Bouake", "count": 1},
        ]
        assert {"value": "NEUF", "count": 2} in resp.data["conditions"]

    def test_facets_scoped_to_category_and_its_children(
        self, api_client, active_seller, gpu_category, brands
    ):
        cpu = Category.objects.get(slug="cpu")
        make_product(active_seller, gpu_category, brands["MSI"])
        make_product(active_seller, cpu, brands["ASUS"])

        leaf = api_client.get(self.url, {"category": "gpu"})
        assert [b["slug"] for b in leaf.data["brands"]] == ["msi"]

        family = api_client.get(self.url, {"category": "composants-internes"})
        assert [b["slug"] for b in family.data["brands"]] == ["asus", "msi"]

    def test_facets_skip_products_without_brand(self, api_client, active_seller, gpu_category):
        make_product(active_seller, gpu_category, None)
        resp = api_client.get(self.url)
        assert resp.data["brands"] == []

    def test_facets_count_every_category(self, api_client, active_seller, gpu_category, brands):
        cpu = Category.objects.get(slug="cpu")
        make_product(active_seller, gpu_category, brands["MSI"])
        make_product(active_seller, gpu_category, brands["MSI"])
        make_product(active_seller, cpu, brands["ASUS"])
        # Not scoped by ?category: the category list shows all sub-categories.
        resp = api_client.get(self.url, {"category": "gpu"})
        assert resp.data["categories"] == {"gpu": 2, "cpu": 1}


@pytest.mark.django_db
class TestCategoryFilterOptions:
    """Per-category attribute facets (filter-options endpoint)."""

    def _filters(self, api_client, slug):
        resp = api_client.get(reverse("categories:filter-options", args=[slug]))
        return {f["key"]: f for f in resp.data["filters"]}

    def test_boolean_facet_offers_yes(self, api_client, seeded):
        assert self._filters(api_client, "gpu")["ray_tracing"]["values"] == [True]

    def test_text_facet_lists_observed_values(self, api_client, active_seller, brands):
        board = Category.objects.get(slug="carte-mere")
        chipset = AttributeDefinition.objects.get(category=board, key="chipset")
        for title, value in (("A", "B650"), ("B", "b650"), ("C", "X670E")):
            p = make_product(active_seller, board, brands["MSI"], title=title)
            ProductAttributeValue.objects.create(product=p, attribute=chipset, value=value)
        sold = make_product(active_seller, board, brands["MSI"], title="D", status="SOLD")
        ProductAttributeValue.objects.create(product=sold, attribute=chipset, value="Z790")

        assert self._filters(api_client, "carte-mere")["chipset"]["values"] == ["B650", "X670E"]

    def test_new_attribute_value_refreshes_cached_options(self, api_client, active_seller, brands):
        board = Category.objects.get(slug="carte-mere")
        chipset = AttributeDefinition.objects.get(category=board, key="chipset")
        assert self._filters(api_client, "carte-mere")["chipset"]["values"] == []
        p = make_product(active_seller, board, brands["MSI"])
        ProductAttributeValue.objects.create(product=p, attribute=chipset, value="B760")
        assert self._filters(api_client, "carte-mere")["chipset"]["values"] == ["B760"]

    def test_category_specific_filters_are_seeded(self, api_client, seeded):
        assert "series" in self._filters(api_client, "gpu")
        assert "case_type" in self._filters(api_client, "boitier")
        assert "force_feedback" in self._filters(api_client, "volants")
        assert "color" in self._filters(api_client, "souris")
