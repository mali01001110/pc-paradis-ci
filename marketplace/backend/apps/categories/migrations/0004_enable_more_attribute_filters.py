# Turn on catalogue filters for attributes that existed but were not filterable.
#
# seed_catalogue is create-only, so it never changes `filterable` on rows that
# already exist: this migration does it once for deployed databases. The same
# keys are filterable=True in seed_data.py for new databases.

from django.db import migrations

ENABLE = [
    ("cpu", "cooler_included"),
    ("stockage", "dram"),
    ("souris", "polling_rate"),
    ("manettes", "vibration"),
    ("manettes", "bluetooth"),
    ("volants", "force_feedback"),
    ("volants", "pedals_included"),
    ("joysticks", "hotas"),
    ("microphones", "condenser"),
    ("webcams", "mic"),
    ("chaises-gaming", "lumbar"),
    ("chaises-gaming", "material"),
    ("cables", "version_usb"),
]


def _set_filterable(apps, value):
    AttributeDefinition = apps.get_model("categories", "AttributeDefinition")
    for category_slug, key in ENABLE:
        AttributeDefinition.objects.filter(category__slug=category_slug, key=key).update(
            filterable=value
        )


def enable(apps, schema_editor):
    _set_filterable(apps, True)


def disable(apps, schema_editor):
    _set_filterable(apps, False)


class Migration(migrations.Migration):

    dependencies = [
        ("categories", "0003_reparent_chaises_gaming"),
    ]

    operations = [
        migrations.RunPython(enable, disable),
    ]
