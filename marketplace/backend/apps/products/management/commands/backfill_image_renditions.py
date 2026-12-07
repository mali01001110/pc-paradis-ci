"""Generate the responsive sizes for images uploaded before they existed.

Not a data migration: it re-encodes every stored photo and writes new files to
object storage, which is far too slow and too failure-prone to run inside the
container's start-up migrate step.

    python manage.py backfill_image_renditions --dry-run
    python manage.py backfill_image_renditions
"""
from django.core.management.base import BaseCommand

from apps.images.renditions import store_renditions
from apps.products.models import ProductImage


class Command(BaseCommand):
    help = "Build missing WebP renditions for existing product images."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Only report what is missing.")
        parser.add_argument(
            "--all",
            action="store_true",
            help="Rebuild every image, not only those without renditions.",
        )

    def handle(self, *args, **options):
        images = ProductImage.objects.select_related("product").order_by("created_at")
        if not options["all"]:
            images = images.filter(renditions={})

        total = images.count()
        if not total:
            self.stdout.write(self.style.SUCCESS("Toutes les images ont déjà leurs rendus."))
            return

        if options["dry_run"]:
            self.stdout.write(f"{total} image(s) sans rendus :")
            for image in images[:50]:
                self.stdout.write(f"  {image.image.name}  ({image.product.slug})")
            if total > 50:
                self.stdout.write(f"  … et {total - 50} de plus")
            return

        done = failed = 0
        for image in images.iterator():
            stored = store_renditions(image)
            if stored:
                done += 1
                self.stdout.write(f"  ✓ {image.image.name} → {len(stored)} taille(s)")
            else:
                failed += 1
                self.stdout.write(self.style.WARNING(f"  ✗ {image.image.name}"))

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS(f"{done} image(s) traitée(s), {failed} échec(s)."))
