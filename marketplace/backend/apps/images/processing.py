"""Server-side image processing (spec §40: compression + resize).

Uploads are capped and re-encoded once, and a set of smaller WebP renditions is
derived from them. Before this, a seller's 1920px JPEG was the only file that
existed, so a catalogue card roughly 300px wide downloaded the full-size photo —
the single largest cost on a catalogue page over mobile data.

WebP only, deliberately. AVIF would save a further ~20% but encodes far more
slowly, and the API runs on a free instance with two workers where a listing
with several photos could push the upload request past its timeout. Storage
would double for the second format as well. WebP is ~30% smaller than JPEG and
is supported by every browser in this market.
"""
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

from django.core.files.base import ContentFile
from django.core.files.uploadedfile import InMemoryUploadedFile
from PIL import Image

MAX_DIMENSION = 1920
JPEG_QUALITY = 85
WEBP_QUALITY = 82

#: Rendition widths, chosen from how the images are actually displayed: a
#: catalogue card is ~190-270 CSS px (so 400-800 on a 2x phone) and the product
#: gallery is ~720 CSS px (1600 at 2x).
RENDITION_WIDTHS = (400, 800, 1600)

# Formats we accept and their Pillow save parameters.
_FORMATS = {
    "JPEG": ("JPEG", {"quality": JPEG_QUALITY, "optimize": True}),
    "PNG": ("PNG", {"optimize": True}),
    "WEBP": ("WEBP", {"quality": WEBP_QUALITY}),
}


class UnsupportedImageFormat(ValueError):
    pass


@dataclass(frozen=True)
class Rendition:
    """One generated size, ready to hand to a storage backend."""

    width: int
    height: int
    content: ContentFile


def _normalise(img: Image.Image) -> Image.Image:
    if img.mode not in ("RGB", "RGBA", "L"):
        return img.convert("RGBA" if img.mode == "P" and "transparency" in img.info else "RGB")
    return img


def process_image(file) -> InMemoryUploadedFile:
    """Re-encode and downscale an uploaded image in place.

    - Longest side capped at MAX_DIMENSION (aspect preserved, no upscale)
    - Re-encoded at reduced quality (compression)
    - Format preserved (JPEG/PNG/WebP); anything else is rejected
    """
    img = Image.open(file)
    img_format = (img.format or "").upper()
    if img_format not in _FORMATS:
        raise UnsupportedImageFormat(f"Unsupported image format: {img_format or 'unknown'}")

    img = _normalise(img)

    width, height = img.size
    longest = max(width, height)
    if longest > MAX_DIMENSION:
        scale = MAX_DIMENSION / longest
        img = img.resize((round(width * scale), round(height * scale)), Image.LANCZOS)

    buffer = BytesIO()
    save_format, save_kwargs = _FORMATS[img_format]
    img.save(buffer, format=save_format, **save_kwargs)
    buffer.seek(0)

    name = file.name
    content_type = file.content_type or f"image/{img_format.lower()}"
    return InMemoryUploadedFile(
        buffer,
        "image",
        name,
        content_type,
        buffer.getbuffer().nbytes,
        file.charset,
    )


def image_dimensions(file) -> tuple[int, int]:
    """(width, height) of an already-processed file, without decoding it fully."""
    file.seek(0)
    with Image.open(file) as img:
        return img.size


def build_renditions(file, widths=RENDITION_WIDTHS) -> list[Rendition]:
    """WebP copies of ``file`` at each width narrower than the source.

    Never upscales: a seller who uploads a 500px photo gets the 400px rendition
    and nothing wider, so `srcset` can never offer a blurrier-than-original
    candidate.
    """
    file.seek(0)
    with Image.open(file) as img:
        img = _normalise(img)
        source_width, source_height = img.size
        renditions = []
        for width in sorted(widths):
            if width >= source_width:
                continue
            height = max(1, round(source_height * width / source_width))
            resized = img.resize((width, height), Image.LANCZOS)
            buffer = BytesIO()
            resized.save(buffer, format="WEBP", quality=WEBP_QUALITY, method=4)
            buffer.seek(0)
            renditions.append(
                Rendition(width=width, height=height, content=ContentFile(buffer.read()))
            )
    return renditions


def rendition_name(source_name: str, width: int) -> str:
    """``products/2026/12/rtx-4070-ab12cd34.jpg`` -> ``...-ab12cd34-400w.webp``."""
    path = Path(source_name)
    return str(path.with_name(f"{path.stem}-{width}w.webp")).replace("\\", "/")
