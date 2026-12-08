"""Rename "Refroidissement CPU" to "Refroidissement à air", slug included.

`seed_catalogue` only ever creates what is missing — it never touches an
existing row, so changing seed_data.py alone would leave every deployed
database on the old name and the old slug.

The slug is the public URL of the category page, so this changes
/categorie/refroidissement-cpu to /categorie/refroidissement-a-air. A 301 from
the old path is configured at the edge in frontend/vercel.json; listings are
unaffected because a listing URL carries no category segment.
"""
from django.db import migrations

OLD_SLUG, NEW_SLUG = "refroidissement-cpu", "refroidissement-a-air"
OLD_NAME, NEW_NAME = "Refroidissement CPU", "Refroidissement à air"


def _rename(apps, *, from_slug, to_slug, to_name):
    Category = apps.get_model("categories", "Category")
    Category.objects.filter(slug=from_slug).update(slug=to_slug, name=to_name)


def forwards(apps, schema_editor):
    _rename(apps, from_slug=OLD_SLUG, to_slug=NEW_SLUG, to_name=NEW_NAME)


def backwards(apps, schema_editor):
    _rename(apps, from_slug=NEW_SLUG, to_slug=OLD_SLUG, to_name=OLD_NAME)


class Migration(migrations.Migration):

    dependencies = [
        ("categories", "0005_category_guide_alter_category_description"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
