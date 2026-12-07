"""List published listings whose description is too short or duplicated.

Reporting only. Nothing is rewritten, hidden or flagged in the database: the
description has to be the seller's own words, and a moderator decides what to do
about a weak one.

    python manage.py report_thin_listings
    python manage.py report_thin_listings --min-words 80 --duplicates-only
"""
from collections import defaultdict

from django.core.management.base import BaseCommand

from apps.products.models import THIN_DESCRIPTION_WORDS, Product, ProductStatus


class Command(BaseCommand):
    help = "Report published listings with a thin or duplicated description."

    def add_arguments(self, parser):
        parser.add_argument(
            "--min-words",
            type=int,
            default=THIN_DESCRIPTION_WORDS,
            help=f"Word count below which a description counts as thin (default {THIN_DESCRIPTION_WORDS}).",
        )
        parser.add_argument(
            "--duplicates-only",
            action="store_true",
            help="Report only descriptions reused across several listings.",
        )

    def handle(self, *args, **options):
        minimum = options["min_words"]
        listings = (
            Product.objects.filter(status=ProductStatus.AVAILABLE, is_deleted=False)
            .select_related("seller", "category")
            .order_by("created_at")
        )

        thin = []
        by_description = defaultdict(list)
        for product in listings:
            words = len(product.description.split())
            if words < minimum:
                thin.append((product, words))
            normalised = " ".join(product.description.split()).lower()
            if normalised:
                by_description[normalised].append(product)

        duplicates = {text: items for text, items in by_description.items() if len(items) > 1}

        if not options["duplicates_only"]:
            self.stdout.write(self.style.MIGRATE_HEADING(f"\nDescriptions sous {minimum} mots"))
            if not thin:
                self.stdout.write("  aucune")
            for product, words in thin:
                self.stdout.write(
                    f"  {words:>4} mots  /produit/{product.slug}"
                    f"  [{product.category.name}]  {product.seller.email}"
                )

        self.stdout.write(self.style.MIGRATE_HEADING("\nDescriptions identiques sur plusieurs annonces"))
        if not duplicates:
            self.stdout.write("  aucune")
        for items in duplicates.values():
            self.stdout.write(f"  {len(items)} annonces partagent la même description :")
            for product in items:
                self.stdout.write(f"      /produit/{product.slug}  {product.seller.email}")

        total = listings.count()
        self.stdout.write("")
        self.stdout.write(
            self.style.WARNING(
                f"{len(thin)}/{total} annonces publiées ont une description trop courte, "
                f"{sum(len(i) for i in duplicates.values())} une description dupliquée."
            )
        )
