"""Product models (spec §13, §34-35, §40, §41).

Products belong to sellers, reference a leaf category + brand, and store dynamic
technical attributes against AttributeDefinition rows (extensible, spec §14).
Images are stored externally (S3/R2 in prod, local volume in dev) — never in DB.
"""
import logging
import uuid
from pathlib import Path

from django.conf import settings
from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVectorField
from django.db import models
from django.utils import timezone
from django.utils.text import slugify

from apps.categories.models import AttributeDefinition, Brand, Category

logger = logging.getLogger(__name__)


#: Below this many words a listing says too little to answer a buyer or rank.
THIN_DESCRIPTION_WORDS = 50


class Condition(models.TextChoices):
    NEW = "NEUF", "Neuf"
    USED = "OCCASION", "Occasion"
    REFURBISHED = "RECONDITIONNE", "Reconditionné"
    WELL_USED = "UTILISE", "Utilisé"


class ProductStatus(models.TextChoices):
    AVAILABLE = "AVAILABLE", "Disponible"
    SOLD = "SOLD", "Vendu"
    HIDDEN = "HIDDEN", "Masqué"
    PENDING_REVIEW = "PENDING_REVIEW", "En modération"
    REJECTED = "REJECTED", "Rejeté"


class Currency(models.TextChoices):
    FCFA = "FCFA", "FCFA"
    EUR = "EUR", "EUR"
    USD = "USD", "USD"


class Product(models.Model):
    """A marketplace listing (spec §13)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="products")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products", limit_choices_to={"parent__isnull": False})
    brand = models.ForeignKey(Brand, on_delete=models.SET_NULL, null=True, blank=True, related_name="products")

    title = models.CharField("Titre", max_length=200)
    # Unique: the slug is the public URL (/produit/<slug>). _unique_slug below
    # dedupes in Python, which two concurrent creates can defeat — and a
    # duplicate would make the detail view raise MultipleObjectsReturned and put
    # two identical canonical URLs in the sitemap.
    slug = models.SlugField(max_length=220, db_index=True, unique=True)
    model = models.CharField("Modèle", max_length=200, blank=True)
    description = models.TextField("Description", blank=True)

    price = models.DecimalField("Prix", max_digits=12, decimal_places=0)
    currency = models.CharField(max_length=10, choices=Currency.choices, default=Currency.FCFA)
    condition = models.CharField(max_length=20, choices=Condition.choices, default=Condition.NEW, db_index=True)
    status = models.CharField(max_length=20, choices=ProductStatus.choices, default=ProductStatus.AVAILABLE, db_index=True)

    # Localisation (§13, §49)
    city = models.CharField("Ville", max_length=100, default="Abidjan")
    commune = models.CharField("Commune", max_length=100, blank=True)

    # Contact (§13, §26)
    phone = models.CharField("Téléphone", max_length=20, blank=True)
    whatsapp = models.CharField("WhatsApp", max_length=20, blank=True)

    views_count = models.PositiveIntegerField(default=0)

    # Soft delete (spec §42): deleted listings stay in DB for restore/audit.
    is_deleted = models.BooleanField("Supprimé", default=False, db_index=True)
    deleted_at = models.DateTimeField("Supprimé le", null=True, blank=True)

    # PostgreSQL Full Text Search vector (updated via signals, spec §29)
    search_vector = SearchVectorField(null=True, blank=True)

    # Denormalized dynamic-attribute text ("vram VRAM 16" ...) kept in sync by
    # signals so FTS (and the SQLite icontains fallback) can search values (§29).
    attributes_text = models.TextField("Caractéristiques (index)", blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Produit"
        verbose_name_plural = "Produits"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "category"]),
            models.Index(fields=["status", "-created_at"]),
            models.Index(fields=["status", "-views_count"], name="product_status_views_count_idx"),
            GinIndex(fields=["search_vector"], name="product_search_gin"),
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.title or self.model) or "annonce"
            self.slug = self._unique_slug(base)
        super().save(*args, **kwargs)

    def _unique_slug(self, base):
        candidate, i = base, 2
        while Product.objects.filter(slug=candidate).exclude(pk=self.pk).exists():
            candidate = f"{base}-{i}"
            i += 1
        return candidate

    def primary_image(self):
        img = self.images.filter(is_primary=True).first() or self.images.first()
        return img.image if img else None

    def description_word_count(self) -> int:
        return len(self.description.split())

    def has_thin_description(self) -> bool:
        """Too little text to answer a buyer's question, or to rank.

        Surfaced to the seller and the moderation queue as a warning. Nothing is
        rewritten automatically: the words have to be the seller's.
        """
        return self.description_word_count() < THIN_DESCRIPTION_WORDS


def product_image_path(instance, filename):
    """Store uploads under a slugified, descriptive name.

    Files used to keep whatever the seller's phone called them
    (IMG_20240113_092233.jpg), which says nothing about the listing. The file
    name is a small but real image-search signal, and it is the one part of an
    image URL that is readable.
    """
    extension = Path(filename).suffix.lower() or ".jpg"
    base = slugify(getattr(instance.product, "slug", "") or "annonce")[:80]
    # The random suffix keeps two photos of the same listing apart without
    # relying on the storage backend to rename collisions.
    return (
        f"products/{timezone.now():%Y/%m}/{base}-{uuid.uuid4().hex[:8]}{extension}"
    )


class ProductImage(models.Model):
    """Multiple images per product; the file lives in object storage (spec §40)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField("Image", upload_to=product_image_path)
    # Filled from the listing when the seller leaves it blank. Editable so a
    # seller or moderator can write something better than the generated line.
    alt_text = models.CharField("Texte alternatif", max_length=200, blank=True)
    # Intrinsic size of `image`, so the markup can reserve the right box and
    # stop the grid reflowing as photos arrive.
    width = models.PositiveIntegerField("Largeur", default=0)
    height = models.PositiveIntegerField("Hauteur", default=0)
    # Generated WebP sizes: {"400": "products/.../x-400w.webp", ...}. Empty for
    # images uploaded before renditions existed; the original is then the only
    # candidate, which is what used to be served to every viewport.
    renditions = models.JSONField("Rendus WebP", default=dict, blank=True)
    is_primary = models.BooleanField("Image principale", default=False)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Image produit"
        verbose_name_plural = "Images produits"
        ordering = ["sort_order", "created_at"]

    def save(self, *args, **kwargs):
        if self.is_primary:
            ProductImage.objects.filter(product=self.product, is_primary=True).exclude(pk=self.pk).update(is_primary=False)
        if not self.alt_text:
            self.alt_text = self.generated_alt_text()
        super().save(*args, **kwargs)

    def generated_alt_text(self) -> str:
        """``{listing title} - {key attribute}``, from real fields only."""
        parts = [self.product.title]
        detail = self.product.model or getattr(self.product.brand, "name", "")
        if detail and detail.lower() not in self.product.title.lower():
            parts.append(detail)
        return " - ".join(parts)[:200]

    def delete(self, *args, **kwargs):
        """Remove the stored files too.

        Django never deletes the file behind a FileField, so originals have
        always been orphaned on delete. Renditions multiply that by the number
        of widths, so they are cleaned up here rather than left to accumulate.
        """
        names = [self.image.name, *self.renditions.values()]
        storage = self.image.storage
        super().delete(*args, **kwargs)
        for name in names:
            if not name:
                continue
            try:
                storage.delete(name)
            except Exception:  # pragma: no cover - storage is best-effort here
                logger.warning("Could not delete image file %s", name, exc_info=True)


class ProductAttributeValue(models.Model):
    """Dynamic technical attribute value for a product (spec §14)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="attributes")
    attribute = models.ForeignKey(AttributeDefinition, on_delete=models.CASCADE)
    value = models.JSONField()

    class Meta:
        verbose_name = "Valeur de caractéristique"
        verbose_name_plural = "Valeurs de caractéristiques"
        constraints = [
            models.UniqueConstraint(fields=["product", "attribute"], name="uniq_product_attribute"),
        ]

    def __str__(self):
        return f"{self.product.title}: {self.attribute.key}={self.value}"
