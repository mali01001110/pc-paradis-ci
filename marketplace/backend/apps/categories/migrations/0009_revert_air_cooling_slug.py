"""Undo 0008: back to ``refroidissement-cpu`` / "Refroidissement à air".

0008 is kept rather than deleted because it has already been applied in
production. Removing the file would leave the deployed database on the
air-cooling slug with no migration in the code to move it back, and the
category page would 404.

Reversing forwards, in a new migration, converges whatever state a database is
in: one that applied 0008 moves back, one that never did is untouched.
"""
from django.db import migrations

AIR_SLUG, CPU_SLUG = "air-cooling", "refroidissement-cpu"
NAME = "Refroidissement à air"


def forwards(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    Category.objects.filter(slug=AIR_SLUG).update(slug=CPU_SLUG, name=NAME)
    Category.objects.filter(slug=CPU_SLUG).update(name=NAME)


def backwards(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    Category.objects.filter(slug=CPU_SLUG).update(slug=AIR_SLUG, name="Air Cooling")


class Migration(migrations.Migration):

    dependencies = [
        ("categories", "0008_air_cooling_slug"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
