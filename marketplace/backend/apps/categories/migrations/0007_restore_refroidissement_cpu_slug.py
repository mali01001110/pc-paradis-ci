"""Put the air-cooling slug back to ``refroidissement-cpu``.

0006 renamed both the label and the slug. Only the label was wanted: the slug
is the public URL of the category page, and changing it bought nothing that the
visible name does not already say.

Reverting the slug rather than editing 0006 is deliberate. 0006 is already on
main and the deploy pipeline could apply it at any moment, so rewriting an
applied migration would race it. Applying both in order lands on the same
state as never having changed the slug at all.

The name stays "Refroidissement à air".
"""
from django.db import migrations

CPU_SLUG, AIR_SLUG = "refroidissement-cpu", "refroidissement-a-air"
NAME = "Refroidissement à air"


def forwards(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    # No-op when 0006 never ran: there is simply no row on the air slug.
    Category.objects.filter(slug=AIR_SLUG).update(slug=CPU_SLUG, name=NAME)
    Category.objects.filter(slug=CPU_SLUG).update(name=NAME)


def backwards(apps, schema_editor):
    Category = apps.get_model("categories", "Category")
    Category.objects.filter(slug=CPU_SLUG).update(slug=AIR_SLUG, name=NAME)


class Migration(migrations.Migration):

    dependencies = [
        ("categories", "0006_rename_refroidissement_cpu"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
