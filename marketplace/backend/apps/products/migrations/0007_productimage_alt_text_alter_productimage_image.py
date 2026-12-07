"""Give product images alt text and a readable file name.

Every dynamic image on the site was rendered with the listing title as alt and
no stored value, so moderators and sellers had no way to improve it. Uploads
also kept whatever the seller's phone called the file.

Existing rows are backfilled with the same line `ProductImage.save()` generates,
so the field is never blank on already-published listings. Files already in
storage keep their old names: renaming them would break the URLs of anything
already indexed.
"""
import apps.products.models
from django.db import migrations, models


def backfill_alt_text(apps_registry, schema_editor):
    ProductImage = apps_registry.get_model("products", "ProductImage")
    images = ProductImage.objects.filter(alt_text="").select_related("product", "product__brand")
    updated = []
    for image in images.iterator():
        product = image.product
        parts = [product.title]
        detail = product.model or (product.brand.name if product.brand_id else "")
        if detail and detail.lower() not in product.title.lower():
            parts.append(detail)
        image.alt_text = " - ".join(parts)[:200]
        updated.append(image)
    if updated:
        ProductImage.objects.bulk_update(updated, ["alt_text"], batch_size=500)


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0006_unique_product_slug"),
    ]

    operations = [
        migrations.AddField(
            model_name="productimage",
            name="alt_text",
            field=models.CharField(blank=True, max_length=200, verbose_name="Texte alternatif"),
        ),
        migrations.AlterField(
            model_name="productimage",
            name="image",
            field=models.ImageField(
                upload_to=apps.products.models.product_image_path, verbose_name="Image"
            ),
        ),
        migrations.RunPython(backfill_alt_text, migrations.RunPython.noop),
    ]
