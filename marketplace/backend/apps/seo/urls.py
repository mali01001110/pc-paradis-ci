"""URL routing for the SEO metadata endpoint."""
from django.urls import path

from . import views

app_name = "seo"

urlpatterns = [
    path("seo/page/", views.PageMetadataView.as_view(), name="page-metadata"),
]
