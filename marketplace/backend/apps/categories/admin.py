"""Admin configuration for the catalogue (spec §38)."""
from django.contrib import admin

from .models import AttributeDefinition, Brand, Category


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "parent", "sort_order", "has_intro")
    list_filter = ("parent",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    fieldsets = (
        (None, {"fields": ("name", "slug", "parent", "icon", "sort_order")}),
        (
            "Contenu éditorial",
            {
                "fields": ("description", "guide"),
                "description": (
                    "Introduction affichée au-dessus de la grille d'annonces, et "
                    "guide d'achat affiché en dessous. Laissez vide pour n'afficher "
                    "ni l'un ni l'autre."
                ),
            },
        ),
    )

    @admin.display(boolean=True, description="Intro")
    def has_intro(self, obj):
        return bool(obj.description)


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(AttributeDefinition)
class AttributeDefinitionAdmin(admin.ModelAdmin):
    list_display = ("label", "key", "category", "value_type", "required", "filterable")
    list_filter = ("category", "value_type")
    search_fields = ("label", "key")
