"""Make Product.slug unique.

The slug is the public URL of a listing. Deduplication happened only in Python
(``Product._unique_slug``), which two concurrent creates can defeat; a duplicate
then makes the detail view raise MultipleObjectsReturned and puts two identical
canonical URLs in the sitemap.

Any duplicates already in the database are renamed first, so applying this on an
existing deployment cannot fail half-way and leave the API down.
"""
from django.db import migrations, models


def deduplicate_slugs(apps, schema_editor):
    Product = apps.get_model("products", "Product")
    seen = set()
    for product in Product.objects.order_by("created_at", "id").iterator():
        if product.slug not in seen:
            seen.add(product.slug)
            continue
        suffix = 2
        candidate = f"{product.slug}-{suffix}"
        while candidate in seen or Product.objects.filter(slug=candidate).exists():
            suffix += 1
            candidate = f"{product.slug}-{suffix}"
        Product.objects.filter(pk=product.pk).update(slug=candidate)
        seen.add(candidate)


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0005_product_status_views_count"),
    ]

    operations = [
        migrations.RunPython(deduplicate_slugs, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="product",
            name="slug",
            field=models.SlugField(max_length=220, unique=True),
        ),
    ]
