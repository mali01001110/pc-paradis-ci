"""Serializers for products (spec §13-14, §35)."""
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from rest_framework import serializers

from apps.categories.models import Brand, Category

from .models import THIN_DESCRIPTION_WORDS, Product, ProductAttributeValue, ProductImage


def to_fcfa(price, currency) -> int:
    """Convert a product price to FCFA using the configured rates (Étape 5)."""
    rates = getattr(settings, "CURRENCY_RATES_TO_FCFA", {"FCFA": 1})
    rate = Decimal(str(rates.get(currency, 1)))
    return int((Decimal(price) * rate).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def build_srcset(product_image) -> str:
    """Candidate list for a responsive <img>, narrowest first."""
    storage = product_image.image.storage
    candidates = []
    for width, name in sorted(
        product_image.renditions.items(), key=lambda item: int(item[0])
    ):
        try:
            candidates.append(f"{storage.url(name)} {int(width)}w")
        except Exception:  # pragma: no cover - a missing file is not fatal
            continue
    return ", ".join(candidates)


def description_quality(product) -> dict:
    """How complete a listing's description is.

    Returned so the seller dashboard and the moderation queue can warn about
    listings that say too little; the text itself is never generated or
    rewritten for the seller (spec: no fabricated content).
    """
    words = product.description_word_count()
    return {
        "words": words,
        "is_thin": product.has_thin_description(),
        "minimum_words": THIN_DESCRIPTION_WORDS,
    }


class ProductImageSerializer(serializers.ModelSerializer):
    """A photo plus everything the markup needs to render it responsively."""

    srcset = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = (
            "id",
            "image",
            "srcset",
            "alt_text",
            "width",
            "height",
            "is_primary",
            "sort_order",
        )

    def get_srcset(self, obj) -> str:
        """``url 400w, url 800w`` — empty when the image has no renditions.

        Built here rather than in the frontend so URL construction stays with
        the storage backend that produced the files.
        """
        return build_srcset(obj)


class ProductAttributeSerializer(serializers.ModelSerializer):
    key = serializers.CharField(source="attribute.key", read_only=True)
    label = serializers.CharField(source="attribute.label", read_only=True)

    class Meta:
        model = ProductAttributeValue
        fields = ("id", "key", "label", "value")


class ProductListSerializer(serializers.ModelSerializer):
    """Compact representation for cards and lists (§34)."""

    image = serializers.SerializerMethodField()
    brand_name = serializers.CharField(source="brand.name", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    seller_name = serializers.CharField(source="seller.business_name", read_only=True)
    price_fcfa = serializers.SerializerMethodField()
    is_deleted = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = (
            "id",
            "slug",
            "title",
            "price",
            "price_fcfa",
            "currency",
            "condition",
            "status",
            "city",
            "commune",
            "image",
            "brand_name",
            "category_name",
            "category_slug",
            "seller_name",
            "is_deleted",
            "created_at",
        )

    def get_image(self, obj):
        img = obj.primary_image()
        return img.url if img else None

    def get_price_fcfa(self, obj) -> int:
        return to_fcfa(obj.price, obj.currency)


class SellerProductListSerializer(ProductListSerializer):
    """The seller's own list, with the description-quality warning.

    Kept off ProductListSerializer so the public catalogue does not advertise
    which listings are thin.
    """

    description_quality = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = (*ProductListSerializer.Meta.fields, "description_quality")

    def get_description_quality(self, obj) -> dict:
        return description_quality(obj)


class ProductSerializer(serializers.ModelSerializer):
    """Full product representation including attributes and images (§35)."""

    images = ProductImageSerializer(many=True, read_only=True)
    image = serializers.SerializerMethodField()
    attributes = ProductAttributeSerializer(many=True, read_only=True)
    brand_id = serializers.PrimaryKeyRelatedField(
        queryset=Brand.objects.all(), source="brand", write_only=True, required=False, allow_null=True
    )
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.filter(parent__isnull=False),
        source="category",
        write_only=True,
    )
    brand_name = serializers.CharField(source="brand.name", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    seller_name = serializers.CharField(source="seller.business_name", read_only=True)
    seller_id = serializers.IntegerField(source="seller.id", read_only=True)
    # The real shop slug. The frontend used to guess it from the business name,
    # which breaks on any accent or punctuation.
    shop_slug = serializers.SerializerMethodField()
    shop_name = serializers.SerializerMethodField()
    condition_display = serializers.CharField(source="get_condition_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    price_fcfa = serializers.SerializerMethodField()
    is_deleted = serializers.BooleanField(read_only=True)
    description_quality = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id",
            "slug",
            "title",
            "model",
            "description",
            "description_quality",
            "price",
            "price_fcfa",
            "currency",
            "condition",
            "condition_display",
            "status",
            "status_display",
            "city",
            "commune",
            "phone",
            "whatsapp",
            "views_count",
            "brand_id",
            "category_id",
            "brand_name",
            "category_name",
            "category_slug",
            "seller_name",
            "seller_id",
            "shop_slug",
            "shop_name",
            "image",
            "images",
            "attributes",
            "is_deleted",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "slug", "views_count", "created_at", "updated_at")

    def get_image(self, obj):
        img = obj.primary_image()
        return img.url if img else None

    def get_price_fcfa(self, obj) -> int:
        return to_fcfa(obj.price, obj.currency)

    def get_description_quality(self, obj) -> dict:
        return description_quality(obj)

    def _shop(self, obj):
        shop = getattr(obj.seller, "shop", None)
        return shop if shop is not None and shop.is_active else None

    def get_shop_slug(self, obj) -> str | None:
        shop = self._shop(obj)
        return shop.slug if shop else None

    def get_shop_name(self, obj) -> str | None:
        shop = self._shop(obj)
        return shop.name if shop else None


class ProductAttributeWriteSerializer(serializers.Serializer):
    """Accepts a list of {attribute_id, value} for a product."""

    attribute = serializers.UUIDField()
    value = serializers.JSONField()


class ProductImageDeleteSerializer(serializers.Serializer):
    """Used only for OpenAPI schema — delete has no body."""

    pass


class ProductImageReorderSerializer(serializers.Serializer):
    """Reorder product images. body: { order: [uuid1, uuid2, ...] }."""

    order = serializers.ListField(child=serializers.UUIDField(), min_length=1)
