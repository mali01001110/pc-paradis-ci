"""Per-route head tags, JSON-LD and no-JS content for the public site.

The frontend renderer (``frontend/api/render.ts``) asks this module what a path
should answer with, then injects the result into the built index.html before
React boots. Keeping the logic here rather than in the renderer means the
sitemap, the canonical tags and the rendered head cannot disagree.

Nothing in here is invented. Titles, descriptions and JSON-LD are built from
model fields only. The platform neither delivers nor takes payment, so no copy
mentions either, and there is no review model, so ``aggregateRating`` is never
emitted (docs/seo/keyword-map.md §1.1, §10).
"""
from dataclasses import dataclass, field
from decimal import Decimal

from django.conf import settings
from django.db.models import Count, Min, Q

from apps.categories.models import Category
from apps.products.models import Condition, Product, ProductStatus
from apps.products.serializers import to_fcfa
from apps.shops.models import Shop

from . import paths

SITE_NAME = "PC Paradis"
LOCALE = "fr_CI"
#: schema.org currency code for the West African CFA franc.
CURRENCY = "XOF"
DEFAULT_OG_IMAGE = "/og-default.png"

INDEX = "index, follow"
NOINDEX = "noindex, follow"

#: A listing the public API would serve (mirrors PublicProductListView).
PUBLISHED = Q(status=ProductStatus.AVAILABLE, is_deleted=False)

SCHEMA_CONDITIONS = {
    Condition.NEW: "https://schema.org/NewCondition",
    Condition.USED: "https://schema.org/UsedCondition",
    # The frontend used to collapse every non-NEUF listing to UsedCondition,
    # which lost the refurbished distinction the model actually stores.
    Condition.REFURBISHED: "https://schema.org/RefurbishedCondition",
    Condition.WELL_USED: "https://schema.org/UsedCondition",
}


@dataclass
class Meta:
    """What a path should answer with."""

    status: int = 200
    location: str | None = None
    title: str = ""
    description: str = ""
    canonical: str = ""
    robots: str = INDEX
    og_type: str = "website"
    og_image: str | None = None
    h1: str = ""
    #: Paragraphs rendered into the no-JS block, in order.
    paragraphs: list[str] = field(default_factory=list)
    #: ``(href, label)`` pairs rendered as real <a> elements.
    links: list[tuple[str, str]] = field(default_factory=list)
    jsonld: list[dict] = field(default_factory=list)

    def as_dict(self):
        return {
            "status": self.status,
            "location": self.location,
            "title": self.title,
            "description": self.description,
            "canonical": self.canonical,
            "robots": self.robots,
            "og_type": self.og_type,
            # Link previews fall back to the brand card rather than going
            # imageless under a summary_large_image declaration.
            "og_image": self.og_image or _absolute_asset(DEFAULT_OG_IMAGE),
            "og_site_name": SITE_NAME,
            "og_locale": LOCALE,
            "h1": self.h1,
            "paragraphs": self.paragraphs,
            "links": [{"href": href, "label": label} for href, label in self.links],
            "jsonld": self.jsonld,
        }


def for_path(path: str) -> Meta:
    """Resolve a public path. Never raises — an unknown path is a 404."""
    path = paths.normalise(path)

    # Private surfaces: no canonical, no content, never indexed.
    if paths.is_noindex(path):
        return Meta(title=SITE_NAME, robots="noindex, nofollow")

    if path == paths.HOME:
        return _home()
    if path == paths.CATEGORY_INDEX:
        return _category_index()
    if path == paths.CATALOGUE:
        return _catalogue()
    if path == paths.SELLERS:
        return _sellers()
    if path == paths.SELL:
        return _sell()
    if path in paths.STATIC_PAGES:
        return _static_page(path)

    for prefix, handler in (
        ("/categorie/", _category),
        ("/produit/", _product),
        ("/boutique/", _shop),
    ):
        if path.startswith(prefix):
            slug = path[len(prefix) :]
            return handler(slug) if slug and "/" not in slug else _not_found()

    return _not_found()


# --------------------------------------------------------------------------- #
# Hubs
# --------------------------------------------------------------------------- #


def _home() -> Meta:
    families = list(Category.objects.filter(parent__isnull=True).order_by("sort_order", "name"))
    return Meta(
        title=f"{SITE_NAME} — Marketplace informatique en Côte d'Ivoire",
        description=(
            "Achetez et vendez du matériel PC, gaming et informatique en Côte "
            "d'Ivoire. Annonces gratuites, sans commission, contact direct avec "
            "le vendeur."
        ),
        canonical=paths.absolute(paths.HOME),
        h1="Le hardware PC et gaming en Côte d'Ivoire",
        paragraphs=[
            "PC Paradis réunit les annonces de matériel PC, gaming et "
            "informatique de vendeurs en Côte d'Ivoire. Les prix sont en FCFA "
            "et vous contactez le vendeur directement par téléphone ou WhatsApp.",
        ],
        links=[(paths.category(c.slug), c.name) for c in families]
        + [(paths.CATALOGUE, "Toutes les annonces"), (paths.SELL, "Vendre sur PC Paradis")],
        jsonld=[_organization(), _website()],
    )


def _category_index() -> Meta:
    families = list(Category.objects.filter(parent__isnull=True).order_by("sort_order", "name"))
    return Meta(
        title=f"Matériel PC et gaming à Abidjan | {SITE_NAME}",
        description=(
            "Parcourez les catégories de matériel PC et gaming disponibles en "
            "Côte d'Ivoire : composants, périphériques, accessoires et PC complets."
        ),
        canonical=paths.absolute(paths.CATEGORY_INDEX),
        h1="Toutes les catégories",
        links=[(paths.category(c.slug), c.name) for c in families],
        jsonld=[_breadcrumbs([("Accueil", paths.HOME), ("Catégories", paths.CATEGORY_INDEX)])],
    )


def _catalogue() -> Meta:
    total = Product.objects.filter(PUBLISHED).count()
    description = (
        f"{total} annonces de matériel PC, gaming et informatique en Côte "
        "d'Ivoire. Filtrez par catégorie, marque, état, prix et ville."
        if total
        else (
            "Les annonces de matériel PC, gaming et informatique en Côte "
            "d'Ivoire. Filtrez par catégorie, marque, état, prix et ville."
        )
    )
    return Meta(
        title=f"Annonces matériel informatique à Abidjan | {SITE_NAME}",
        description=description,
        canonical=paths.absolute(paths.CATALOGUE),
        robots=INDEX if total else NOINDEX,
        h1="Toutes les annonces",
        links=[(paths.CATEGORY_INDEX, "Parcourir par catégorie")],
        jsonld=[_breadcrumbs([("Accueil", paths.HOME), ("Annonces", paths.CATALOGUE)])],
    )


def _sellers() -> Meta:
    shops = Shop.objects.filter(is_active=True).count()
    return Meta(
        title=f"Vendeurs de matériel PC à Abidjan | {SITE_NAME}",
        description=(
            "Découvrez les boutiques de matériel PC et gaming en Côte d'Ivoire "
            "et contactez les vendeurs directement."
        ),
        canonical=paths.absolute(paths.SELLERS),
        robots=INDEX if shops else NOINDEX,
        h1="Les vendeurs",
        links=[(paths.SELL, "Ouvrir ma boutique")],
        jsonld=[_breadcrumbs([("Accueil", paths.HOME), ("Vendeurs", paths.SELLERS)])],
    )


def _sell() -> Meta:
    return Meta(
        title=f"Vendre son matériel PC à Abidjan — {SITE_NAME}",
        description=(
            "Publiez vos annonces de matériel PC et gaming gratuitement, sans "
            "commission. Vous gardez 100 % du prix de vente et traitez "
            "directement avec l'acheteur."
        ),
        canonical=paths.absolute(paths.SELL),
        h1="Vendez votre matériel, gardez 100 % du prix",
        paragraphs=[
            "La publication d'annonces sur PC Paradis est gratuite et sans "
            "commission : vous gardez l'intégralité du prix de vente.",
            "Votre espace vendeur vous donne une boutique à votre nom qui "
            "regroupe vos annonces, et le suivi des vues et des contacts reçus "
            "pour chacune d'elles.",
            "Les acheteurs vous appellent ou vous écrivent sur WhatsApp. Vous "
            "fixez le prix et concluez directement avec eux.",
        ],
        links=[(paths.SELLERS, "Voir les boutiques"), (paths.CATALOGUE, "Voir les annonces")],
        jsonld=[_breadcrumbs([("Accueil", paths.HOME), ("Vendre", paths.SELL)])],
    )


def _static_page(path: str) -> Meta:
    label = paths.STATIC_PAGES[path]
    return Meta(
        title=f"{label} | {SITE_NAME}",
        description="",
        canonical=paths.absolute(path),
        h1=label,
        jsonld=[_breadcrumbs([("Accueil", paths.HOME), (label, path)])],
    )


# --------------------------------------------------------------------------- #
# Catalogue
# --------------------------------------------------------------------------- #


def _category(slug: str) -> Meta:
    try:
        category = Category.objects.select_related("parent").get(slug=slug)
    except Category.DoesNotExist:
        return _not_found()

    listings = Product.objects.filter(
        PUBLISHED & (Q(category=category) | Q(category__parent=category))
    )
    stats = listings.aggregate(total=Count("id"), cheapest=Min("price"))
    total = stats["total"] or 0

    trail = [("Accueil", paths.HOME), ("Catégories", paths.CATEGORY_INDEX)]
    if category.parent:
        trail.append((category.parent.name, paths.category(category.parent.slug)))
    trail.append((category.name, paths.category(slug)))

    if total:
        from_price = _fcfa(stats["cheapest"])
        description = (
            f"{total} annonces de {category.name.lower()} en Côte d'Ivoire, "
            f"neuf et occasion, à partir de {from_price} FCFA. Contactez le "
            "vendeur par téléphone ou WhatsApp."
        )
    else:
        description = (
            f"{category.name} en Côte d'Ivoire sur PC Paradis. Aucune annonce "
            "publiée pour le moment."
        )

    children = Category.objects.filter(parent=category).order_by("sort_order", "name")
    return Meta(
        title=f"{category.name} à Abidjan — Prix en FCFA | {SITE_NAME}",
        description=description,
        canonical=paths.absolute(paths.category(slug)),
        # An empty category has nothing to rank and would be a thin page.
        robots=INDEX if total else NOINDEX,
        h1=f"{category.name} à Abidjan",
        # The intro and the buying guide, both written in the Django admin and
        # both optional. Nothing is generated when they are empty.
        paragraphs=[text for text in (category.description, category.guide) if text],
        links=[(paths.category(c.slug), c.name) for c in children]
        + [(paths.product(p.slug), p.title) for p in listings.order_by("-created_at")[:20]],
        jsonld=[_breadcrumbs(trail)],
    )


def _product(slug: str) -> Meta:
    product = (
        Product.objects.filter(PUBLISHED, slug=slug)
        .select_related("brand", "category", "category__parent", "seller", "seller__shop")
        .prefetch_related("images", "attributes__attribute")
        .first()
    )
    if product is None:
        # A listing that was deleted or hidden rather than never existing is
        # still a 404 here: the renderer has no way to tell them apart and a
        # soft 200 on a dead listing is worse than an honest 404.
        return _not_found()

    price = to_fcfa(product.price, product.currency)
    shop = getattr(product.seller, "shop", None)
    condition_label = product.get_condition_display()
    specs = [
        f"{value.attribute.label} : {value.value}"
        for value in product.attributes.all()
        if value.value not in (None, "", [])
    ]

    trail = [("Accueil", paths.HOME), ("Catégories", paths.CATEGORY_INDEX)]
    if product.category.parent:
        trail.append(
            (product.category.parent.name, paths.category(product.category.parent.slug))
        )
    trail += [
        (product.category.name, paths.category(product.category.slug)),
        (product.title, paths.product(slug)),
    ]

    seller_clause = f" chez {shop.name}" if shop else ""
    description = (
        f"{product.title} ({condition_label}) à {price} FCFA{seller_clause} "
        f"à {product.city}. Contact direct par téléphone ou WhatsApp."
    )

    images = _image_urls(product)
    links = [
        (paths.category(product.category.slug), product.category.name),
        (paths.CATALOGUE, "Toutes les annonces"),
    ]
    if shop:
        links.insert(0, (paths.shop(shop.slug), shop.name))

    paragraphs = [f"{condition_label} — {price} FCFA — {product.city}"]
    if product.description:
        paragraphs.append(product.description)
    if specs:
        paragraphs.append(" · ".join(specs))

    return Meta(
        title=_trim_title(f"{product.title} — {_fcfa(price)} FCFA", f" | {SITE_NAME}"),
        description=description,
        canonical=paths.absolute(paths.product(slug)),
        og_type="product",
        og_image=images[0] if images else None,
        h1=product.title,
        paragraphs=paragraphs,
        links=links,
        jsonld=[_breadcrumbs(trail), _product_schema(product, price, images, shop)],
    )


def _shop(slug: str) -> Meta:
    shop = Shop.objects.filter(slug=slug, is_active=True).select_related("seller").first()
    if shop is None:
        return _not_found()

    listings = Product.objects.filter(PUBLISHED, seller=shop.seller)
    total = listings.count()
    description = shop.description or (
        f"{total} annonces de matériel PC et gaming à {shop.city}."
        if total
        else f"Boutique {shop.name} à {shop.city} sur PC Paradis."
    )

    return Meta(
        title=f"{shop.name} — Boutique sur {SITE_NAME}",
        description=description,
        canonical=paths.absolute(paths.shop(slug)),
        # A shop with nothing for sale is a thin page.
        robots=INDEX if total else NOINDEX,
        h1=shop.name,
        paragraphs=[shop.description] if shop.description else [],
        links=[(paths.product(p.slug), p.title) for p in listings.order_by("-created_at")[:20]]
        + [(paths.SELLERS, "Tous les vendeurs")],
        jsonld=[
            _breadcrumbs(
                [
                    ("Accueil", paths.HOME),
                    ("Vendeurs", paths.SELLERS),
                    (shop.name, paths.shop(slug)),
                ]
            ),
            _shop_schema(shop, total),
        ],
    )


def _not_found() -> Meta:
    families = list(Category.objects.filter(parent__isnull=True).order_by("sort_order", "name"))
    return Meta(
        status=404,
        title=f"Page introuvable | {SITE_NAME}",
        description="",
        robots="noindex, follow",
        h1="Cette page n'existe pas",
        paragraphs=["La page demandée est introuvable. Parcourez les catégories ci-dessous."],
        links=[(paths.CATALOGUE, "Toutes les annonces")]
        + [(paths.category(c.slug), c.name) for c in families],
    )


# --------------------------------------------------------------------------- #
# JSON-LD
# --------------------------------------------------------------------------- #


def _organization() -> dict:
    """Organization with only the fields we actually have.

    No ``telephone``, ``address`` or ``sameAs``: the codebase holds no platform
    phone number, no address and no social profile. Every phone number belongs
    to an individual seller. These are added once the business supplies them.
    """
    return {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": SITE_NAME,
        "url": paths.absolute(paths.HOME),
        "logo": _absolute_asset("/siteicon.png"),
    }


def _website() -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": SITE_NAME,
        "url": paths.absolute(paths.HOME),
        "inLanguage": "fr",
        "potentialAction": {
            "@type": "SearchAction",
            "target": {
                "@type": "EntryPoint",
                "urlTemplate": f"{paths.absolute(paths.CATALOGUE)}?q={{search_term_string}}",
            },
            "query-input": "required name=search_term_string",
        },
    }


def _breadcrumbs(trail) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": position,
                "name": name,
                "item": paths.absolute(path),
            }
            for position, (name, path) in enumerate(trail, start=1)
        ],
    }


def _product_schema(product, price, images, shop) -> dict:
    offer = {
        "@type": "Offer",
        "price": str(price),
        "priceCurrency": CURRENCY,
        "availability": "https://schema.org/InStock",
        "itemCondition": SCHEMA_CONDITIONS.get(
            product.condition, "https://schema.org/UsedCondition"
        ),
        "url": paths.absolute(paths.product(product.slug)),
    }
    if shop:
        offer["seller"] = {"@type": "Organization", "name": shop.name}

    schema = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.title,
        "url": paths.absolute(paths.product(product.slug)),
        "category": product.category.name,
        "offers": offer,
    }
    if product.description:
        schema["description"] = product.description
    if images:
        schema["image"] = images
    if product.brand:
        schema["brand"] = {"@type": "Brand", "name": product.brand.name}
    if product.model:
        schema["model"] = product.model
    # No aggregateRating or review: the backend has no review model, so there is
    # nothing real to put there.
    return schema


def _shop_schema(shop, total) -> dict:
    schema = {
        "@context": "https://schema.org",
        "@type": "Store",
        "name": shop.name,
        "url": paths.absolute(paths.shop(shop.slug)),
        "address": {"@type": "PostalAddress", "addressLocality": shop.city, "addressCountry": "CI"},
    }
    if shop.description:
        schema["description"] = shop.description
    if shop.phone:
        schema["telephone"] = shop.phone
    if total:
        schema["makesOffer"] = {"@type": "Offer", "priceCurrency": CURRENCY}
    return schema


# --------------------------------------------------------------------------- #
# Helpers
# --------------------------------------------------------------------------- #


def _fcfa(value) -> str:
    """Amount grouped the French way, e.g. ``450 000``.

    The separator is an explicit narrow no-break space (U+202F), the French
    convention, which also stops the number breaking across lines in a snippet.
    """
    return f"{int(Decimal(value)):,}".replace(",", " ")


def _trim_title(head: str, tail: str, limit: int = 60) -> str:
    """Append the brand suffix only while the title stays within ``limit``."""
    if len(head) + len(tail) <= limit:
        return f"{head}{tail}"
    return head


def _image_urls(product) -> list[str]:
    urls = []
    for image in product.images.all():
        try:
            url = image.image.url
        except ValueError:
            continue
        urls.append(url if url.startswith(("http://", "https://")) else _absolute_asset(url))
    return urls


def _absolute_asset(path: str) -> str:
    if path.startswith(("http://", "https://")):
        return path
    return f"{settings.FRONTEND_URL}{path if path.startswith('/') else '/' + path}"
