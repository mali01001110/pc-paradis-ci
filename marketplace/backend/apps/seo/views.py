"""The metadata endpoint the frontend renderer calls.

It is read-only and deliberately cheap: a handful of indexed lookups per path,
cached for an hour. It must never increment view counts — unlike
``PublicProductDetailView`` it is hit by crawlers, not by readers.
"""
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_page
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from . import metadata, paths

CACHE_SECONDS = 3600


@method_decorator(cache_page(CACHE_SECONDS, key_prefix="seo-meta"), name="get")
class PageMetadataView(APIView):
    """``GET /api/v1/seo/page/?path=/produit/<slug>``.

    Always answers 200 with the metadata document; the ``status`` field inside
    it is the status the *public page* should be served with. That keeps the
    renderer able to distinguish "the listing is gone" (payload status 404) from
    "this endpoint is unreachable" (HTTP error, serve the shell unchanged).
    """

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        path = paths.normalise(request.query_params.get("path", "/"))
        return Response(metadata.for_path(path).as_dict())
