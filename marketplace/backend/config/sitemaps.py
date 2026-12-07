"""Sitemaps for the public site.

Two rules govern this module.

1. Every ``<loc>`` must be absolute on ``settings.FRONTEND_URL``. Django builds
   sitemap URLs from the *request* host, which here is the API host — a
   different origin from the crawlable site. ``FrontendSitemap`` overrides the
   domain so the sitemap is valid rather than pointing at URLs this host cannot
   serve.
2. A URL only belongs in the sitemap if it is indexable. That means published,
   non-deleted listings, and categories and shops that actually have some
   (docs/seo/keyword-map.md §9) — never a URL that would answer with an empty
   page or a soft 404.
"""
from urllib.parse import urlsplit

from django.conf import settings
from django.contrib.sitemaps import Sitemap
from django.db.models import Q

from apps.categories.models import Category
from apps.products.models import Product, ProductStatus
from apps.seo import paths
from apps.shops.models import Shop

#: A listing the public API would serve (mirrors PublicProductListView).
PUBLISHED = Q(status=ProductStatus.AVAILABLE, is_deleted=False)


class FrontendSitemap(Sitemap):
    """Emits absolute URLs on the public frontend instead of the request host."""

    def get_domain(self, site=None):
        return urlsplit(settings.FRONTEND_URL).netloc

    def get_protocol(self, protocol=None):
        return urlsplit(settings.FRONTEND_URL).scheme or "https"


class StaticViewSitemap(FrontendSitemap):
    """Hand-written pages. Never includes /auth/* — robots.txt disallows it."""

    changefreq = "weekly"

    def items(self):
        return [
            (paths.HOME, 1.0),
            (paths.CATEGORY_INDEX, 0.8),
            (paths.CATALOGUE, 0.8),
            (paths.SELLERS, 0.6),
            (paths.SELL, 0.8),
            *((path, 0.4) for path in paths.STATIC_PAGES),
        ]

    def location(self, item):
        return item[0]

    def priority(self, item):
        return item[1]


class ProductSitemap(FrontendSitemap):
    changefreq = "daily"
    priority = 0.9
    # Split into pages well below the 50 000 URL limit of the protocol.
    limit = 10000

    def items(self):
        return (
            Product.objects.filter(PUBLISHED)
            .select_related("category")
            .prefetch_related("images")
            .order_by("-updated_at")
        )

    def location(self, obj):
        return paths.product(obj.slug)

    def lastmod(self, obj):
        return obj.updated_at

    def _urls(self, page, protocol, domain):
        """Attach image URLs for the <image:image> entries of the template."""
        urls = super()._urls(page, protocol, domain)
        for url_info in urls:
            url_info["images"] = _absolute_image_urls(url_info["item"])
        return urls


class CategorySitemap(FrontendSitemap):
    """Categories holding at least one published listing, plus their families.

    An empty category is noindex, so listing it here would contradict the page
    itself. With an empty catalogue this sitemap is legitimately empty.
    """

    changefreq = "daily"
    priority = 0.7

    def items(self):
        leaf_ids = set(
            Product.objects.filter(PUBLISHED).values_list("category_id", flat=True)
        )
        if not leaf_ids:
            return Category.objects.none()
        family_ids = {
            parent_id
            for parent_id in Category.objects.filter(id__in=leaf_ids).values_list(
                "parent_id", flat=True
            )
            if parent_id
        }
        return Category.objects.filter(id__in=leaf_ids | family_ids).order_by("slug")

    def location(self, obj):
        return paths.category(obj.slug)

    def lastmod(self, obj):
        return obj.updated_at


class ShopSitemap(FrontendSitemap):
    """Active shops with at least one published listing (empty ones are noindex)."""

    changefreq = "weekly"
    priority = 0.6

    def items(self):
        return (
            Shop.objects.filter(
                is_active=True,
                seller__products__status=ProductStatus.AVAILABLE,
                seller__products__is_deleted=False,
            )
            .distinct()
            .order_by("slug")
        )

    def location(self, obj):
        return paths.shop(obj.slug)

    def lastmod(self, obj):
        return obj.updated_at


def _absolute_image_urls(product):
    """Absolute image URLs for a listing.

    In production images live on Cloudflare R2 and ``.url`` is already absolute.
    The local FileSystemStorage returns ``/media/...``, which is served by this
    API host rather than the public site, so those are skipped instead of being
    stitched onto the wrong origin.
    """
    urls = []
    for image in product.images.all():
        try:
            url = image.image.url
        except ValueError:  # no file associated
            continue
        if url.startswith(("http://", "https://")):
            urls.append(url)
    return urls


#: Registered in config/urls.py, one URL per section.
SITEMAP_SECTIONS = {
    "pages": StaticViewSitemap,
    "categories": CategorySitemap,
    "produits": ProductSitemap,
    "boutiques": ShopSitemap,
}
