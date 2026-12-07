"""robots.txt and the sitemap index.

Both are served on the public site through a Vercel rewrite, so every URL they
contain is built from ``settings.FRONTEND_URL`` rather than the request host.
"""
from django.http import HttpResponse
from django.shortcuts import render
from django.views.decorators.cache import cache_control, cache_page

from apps.seo import paths

from .sitemaps import SITEMAP_SECTIONS

SITEMAP_CACHE_SECONDS = 3600


@cache_control(public=True, max_age=SITEMAP_CACHE_SECONDS)
def robots_txt(request):
    """Rules for this API host, which must never be indexed.

    The public site has its own static robots.txt (served by Vercel from
    ``frontend/public/robots.txt``). This one answers on the API origin only,
    where there is nothing to crawl — leaving it open would offer crawlers a
    duplicate origin for the same content.
    """
    lines = [
        "# API host — not the public site. See the Sitemap line below.",
        "User-agent: *",
        "Disallow: /",
        "",
        f"Sitemap: {paths.absolute('/sitemap.xml')}",
    ]
    return HttpResponse("\n".join(lines) + "\n", content_type="text/plain")


@cache_control(public=True, max_age=SITEMAP_CACHE_SECONDS)
@cache_page(SITEMAP_CACHE_SECONDS, key_prefix="sitemap-index")
def sitemap_index(request):
    """Index of the child sitemaps, skipping the ones that have no URLs.

    An empty section is omitted rather than advertised: Search Console reports a
    sitemap with zero URLs as an error, and with an empty catalogue the product,
    category and shop sections are legitimately empty.
    """
    children = []
    for section, sitemap_class in SITEMAP_SECTIONS.items():
        sitemap = sitemap_class()
        paginator = sitemap.paginator
        if paginator.count == 0:
            continue
        lastmod = sitemap.get_latest_lastmod()
        for page in paginator.page_range:
            location = paths.absolute(f"/sitemap-{section}.xml")
            if page > 1:
                location = f"{location}?p={page}"
            children.append({"location": location, "lastmod": lastmod})

    return render(
        request,
        "seo/sitemap_index.xml",
        {"sitemaps": children},
        content_type="application/xml",
    )
