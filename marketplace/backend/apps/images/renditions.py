"""Generate and store the responsive sizes of a product image.

Kept out of the view so the upload endpoint, the admin and a backfill command
all go through the same path.
"""
import logging

from .processing import build_renditions, image_dimensions, rendition_name

logger = logging.getLogger(__name__)


def store_renditions(product_image, widths=None) -> dict[str, str]:
    """Write the WebP sizes for ``product_image`` and record them on the row.

    Best-effort: a storage or encoding failure leaves the listing with its
    original image rather than failing the upload. The markup falls back to the
    original when ``renditions`` is empty, which is what every image was served
    as before this existed.
    """
    source = product_image.image
    storage = source.storage

    try:
        with source.open("rb") as handle:
            width, height = image_dimensions(handle)
            handle.seek(0)
            generated = (
                build_renditions(handle, widths) if widths else build_renditions(handle)
            )
    except Exception:
        logger.warning(
            "Could not build renditions for image %s", product_image.pk, exc_info=True
        )
        return {}

    stored: dict[str, str] = {}
    for rendition in generated:
        name = rendition_name(source.name, rendition.width)
        try:
            stored[str(rendition.width)] = storage.save(name, rendition.content)
        except Exception:
            logger.warning("Could not store rendition %s", name, exc_info=True)

    product_image.width = width
    product_image.height = height
    product_image.renditions = stored
    product_image.save(update_fields=["width", "height", "renditions"])
    return stored
