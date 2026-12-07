"""SEO app — server-rendered metadata for the public site.

Holds no models. It exists so the canonical URL scheme, the per-route head tags
and the JSON-LD live in one place, shared by the sitemap and by the metadata
endpoint the frontend renderer calls.
"""
from django.apps import AppConfig


class SeoConfig(AppConfig):
    name = "apps.seo"
    verbose_name = "SEO"
