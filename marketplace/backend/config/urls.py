"""Root URL configuration."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.contrib.sitemaps.views import sitemap
from django.urls import include, path
from django.views.decorators.cache import cache_control, cache_page
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from . import health, seo_views
from .sitemaps import SITEMAP_SECTIONS

# One URL per section so each can carry its own template (the product section
# adds <image:image> entries). Responses are cached for an hour and marked
# publicly cacheable so the CDN in front of the public site absorbs crawls.
_cached_sitemap = cache_control(public=True, max_age=seo_views.SITEMAP_CACHE_SECONDS)(
    cache_page(seo_views.SITEMAP_CACHE_SECONDS, key_prefix="sitemap")(sitemap)
)

_SECTION_TEMPLATES = {"produits": "seo/sitemap_products.xml"}

sitemap_urlpatterns = [
    path("sitemap.xml", seo_views.sitemap_index, name="sitemap-index"),
    *(
        path(
            f"sitemap-{section}.xml",
            _cached_sitemap,
            {
                "sitemaps": {section: sitemap_class},
                **(
                    {"template_name": _SECTION_TEMPLATES[section]}
                    if section in _SECTION_TEMPLATES
                    else {}
                ),
            },
            name=f"sitemap-{section}",
        )
        for section, sitemap_class in SITEMAP_SECTIONS.items()
    ),
]

urlpatterns = [
    path(settings.DJANGO_ADMIN_URL, admin.site.urls),
    # Health check
    path("api/health/", health.health_check, name="health"),
    # SEO. These answer on this API host; the public site serves them through a
    # Vercel rewrite, which is why every URL inside is built on FRONTEND_URL.
    *sitemap_urlpatterns,
    path("robots.txt", seo_views.robots_txt, name="robots"),
    # API v1
    path("api/v1/", include("apps.accounts.urls", namespace="accounts")),
    path("api/v1/", include("apps.shops.urls", namespace="shops")),
    path("api/v1/", include("apps.categories.urls", namespace="categories")),
    # contacts/reports register products/<slug>/<action>/ patterns — they must
    # precede products so the SEO detail route does not shadow them.
    path("api/v1/", include("apps.contacts.urls", namespace="contacts")),
    path("api/v1/", include("apps.reports.urls", namespace="reports")),
    path("api/v1/", include("apps.products.urls", namespace="products")),
    path("api/v1/", include("apps.analytics.urls", namespace="analytics")),
    path("api/v1/", include("apps.seo.urls", namespace="seo")),
]

# OpenAPI / Swagger (hidden in production unless SHOW_API_DOCS=True)
if settings.SHOW_API_DOCS:
    urlpatterns += [
        path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
        path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    ]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
