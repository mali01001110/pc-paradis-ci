"""Admin configuration for products (spec §38)."""
from django.contrib import admin
from django.utils import timezone
from django.utils.html import format_html

from .models import THIN_DESCRIPTION_WORDS, Product, ProductAttributeValue, ProductImage


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 0
    fields = ("image", "alt_text", "is_primary", "sort_order")


class ProductAttributeInline(admin.TabularInline):
    model = ProductAttributeValue
    extra = 0


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "title", "seller", "category", "brand", "price", "condition", "status",
        "description_quality", "is_deleted", "created_at",
    )
    list_filter = ("status", "condition", "category", "city", "is_deleted")
    search_fields = ("title", "description", "seller__email", "slug")
    readonly_fields = ("id", "slug", "views_count", "created_at", "updated_at")
    inlines = [ProductImageInline, ProductAttributeInline]
    raw_id_fields = ("seller", "category", "brand")
    actions = ("approve_selected", "reject_selected", "hide_selected", "restore_deleted")

    @admin.display(description="Description")
    def description_quality(self, obj):
        """Flag listings too thin to answer a buyer or to rank.

        A warning only: the text has to be the seller's own, so nothing here
        rewrites it.
        """
        words = obj.description_word_count()
        if obj.has_thin_description():
            return format_html(
                '<span style="color:#b45309;font-weight:600" title="Moins de {} mots">'
                "⚠ {} mots</span>",
                THIN_DESCRIPTION_WORDS,
                words,
            )
        return format_html("{} mots", words)

    @admin.action(description="Approuver (publier)")
    def approve_selected(self, request, queryset):
        updated = queryset.update(status="AVAILABLE")
        self.message_user(request, f"{updated} produit(s) approuve(s).")

    @admin.action(description="Rejeter")
    def reject_selected(self, request, queryset):
        updated = queryset.update(status="REJECTED")
        self.message_user(request, f"{updated} produit(s) rejete(s).")

    @admin.action(description="Masquer")
    def hide_selected(self, request, queryset):
        updated = queryset.update(status="HIDDEN")
        self.message_user(request, f"{updated} produit(s) masque(s).")

    @admin.action(description="Restaurer les produits supprimés")
    def restore_deleted(self, request, queryset):
        updated = queryset.filter(is_deleted=True).update(
            is_deleted=False, deleted_at=None, updated_at=timezone.now()
        )
        self.message_user(request, f"{updated} produit(s) restauré(s).")


@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ("product", "alt_text", "is_primary", "sort_order", "created_at")
    list_filter = ("is_primary",)
    search_fields = ("product__title", "alt_text")


@admin.register(ProductAttributeValue)
class ProductAttributeValueAdmin(admin.ModelAdmin):
    list_display = ("product", "attribute", "value")
