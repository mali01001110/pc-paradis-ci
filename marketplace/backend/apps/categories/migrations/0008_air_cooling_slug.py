"""Make the air-cooling category "Air Cooling" / ``air-cooling``.

The slug pairs with its sibling ``watercooling``. The header menu keeps its own
French label ("Refroidissement à air"), which lives in the frontend
translations and is independent of this row.

`seed_catalogue` only creates what is missing, so both the slug and the name
have to move here or deployed databases would keep the old ones. The filter
covers every slug this category has had, so a database joining at any point in
the 0006-0008 sequence lands in the same place.
"""
from django.db import migrations

OLD_SLUGS = ("refroidissement-cpu", "refroidissement-a-air")
NEW_SLUG = "air-cooling"
NEW_NAME = "Air Cooling"
PREVIOUS_NAME = "Refroidissement à air"


def forwards(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    Category.objects.filter(slug__in=(*OLD_SLUGS, NEW_SLUG)).update(
        slug=NEW_SLUG, name=NEW_NAME
    )


def backwards(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    Category.objects.filter(slug=NEW_SLUG).update(slug=OLD_SLUGS[0], name=PREVIOUS_NAME)


class Migration(migrations.Migration):

    dependencies = [
        ("categories", "0007_restore_refroidissement_cpu_slug"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
