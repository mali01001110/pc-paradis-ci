"""The canonical public URL scheme (docs/seo/keyword-map.md §2).

Every public URL is built here so the sitemap, the canonical tags and the
redirect rules can never drift apart. Paths are French, lowercase, hyphenated
and carry no trailing slash.

Product URLs deliberately omit the category segment: the catalogue has already
been reparented twice (apps/categories/migrations/0002, 0003) and with the
category in the path every reparenting silently changes listing URLs.
"""
from django.conf import settings

HOME = "/"
CATEGORY_INDEX = "/categories"
CATALOGUE = "/annonces"
SELLERS = "/vendeurs"
SELL = "/vendre-sur-pc-paradis"

# Static informational pages. Values are the <h1>/nav label.
STATIC_PAGES = {
    "/a-propos": "À propos de PC Paradis",
    "/contact": "Contact",
    "/faq": "Questions fréquentes",
    "/securite-achat": "Acheter en sécurité sur PC Paradis",
    "/cgu": "Conditions générales d'utilisation",
    "/confidentialite": "Politique de confidentialité",
    "/mentions-legales": "Mentions légales",
}

# Crawlable but never indexable (keyword-map.md §9).
NOINDEX_PREFIXES = ("/auth", "/seller", "/admin")


def category(slug: str) -> str:
    return f"/categorie/{slug}"


def product(slug: str) -> str:
    return f"/produit/{slug}"


def shop(slug: str) -> str:
    return f"/boutique/{slug}"


def absolute(path: str) -> str:
    """Absolute URL on the public site, not on this API host."""
    return f"{settings.FRONTEND_URL}{path}" if path != HOME else f"{settings.FRONTEND_URL}/"


def normalise(path: str) -> str:
    """Strip the query string and any trailing slash, keeping ``/`` intact."""
    path = (path or "/").split("?", 1)[0].split("#", 1)[0]
    if not path.startswith("/"):
        path = f"/{path}"
    return path.rstrip("/") or "/"


def is_noindex(path: str) -> bool:
    return any(path == p or path.startswith(f"{p}/") for p in NOINDEX_PREFIXES)
