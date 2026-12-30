"""Resize the originals and write the gallery into index.html.

    pip install pillow
    python build.py
"""

import io
import json
import re
from concurrent.futures import ThreadPoolExecutor
from html import escape
from pathlib import Path
from urllib.parse import quote

from PIL import ExifTags, Image, ImageCms, ImageOps

ROOT = Path(__file__).parent
ORIGINALS = ROOT / "images/originals"
WEB = ROOT / "images/web"
PAGE = ROOT / "index.html"

LONG_EDGES = (640, 1280, 2560)
QUALITY = 82
PILE = 3  # prints visible in a closed pile; the rest load when it opens
SRGB = ImageCms.createProfile("sRGB")


def has_location(image):
    gps = image.getexif().get_ifd(ExifTags.IFD.GPSInfo)
    return ExifTags.GPS.GPSLatitude in gps or b"GPSLatitude" in image.info.get("xmp", b"")


def to_srgb(image):
    profile = image.info.get("icc_profile")
    if profile:
        image = ImageCms.profileToProfile(image, io.BytesIO(profile), SRGB, outputMode="RGB")
    return image.convert("RGB")


def resize(source):
    """Write the web versions of a photo and return [(path, width, height)], smallest first."""
    target = WEB / source.relative_to(ORIGINALS).with_suffix("")
    target.parent.mkdir(parents=True, exist_ok=True)
    versions = []
    with Image.open(source) as original:
        if has_location(original):
            raise SystemExit(f"{source} says where it was taken. Export it without location, then build again.")
        image = to_srgb(ImageOps.exif_transpose(original))
    longest = max(image.size)
    for edge in sorted({min(edge, longest) for edge in LONG_EDGES}):
        size = tuple(round(side * edge / longest) for side in image.size)
        path = target.with_name(f"{target.name}-{edge}.webp")
        image.resize(size, Image.LANCZOS).save(path, quality=QUALITY, method=6)
        versions.append((path, *size))
    return versions


def url_of(path):
    return quote(path.relative_to(ROOT).as_posix())


def average_color(path):
    with Image.open(path) as image:
        return "#%02x%02x%02x" % image.convert("RGB").resize((1, 1), Image.BOX).getpixel((0, 0))


def img(versions, alt, sizes, attributes=""):
    smallest, width, height = versions[0]
    srcset = ", ".join(f"{url_of(path)} {w}w" for path, w, _ in versions)
    return (
        f'<img src="{url_of(smallest)}" srcset="{srcset}" sizes="{sizes}" '
        f'width="{width}" height="{height}" alt="{escape(alt)}" '
        f'style="--ar:{width / height:.4f};background-color:{average_color(smallest)}"{attributes}>'
    )


def stack(entry):
    """Return the markup of one pile."""
    sources = [ORIGINALS / entry["id"] / name for name in entry["photos"]]
    if len({source.stem for source in sources}) < len(sources):
        raise SystemExit(f"Two photos in {entry['id']} have the same name. Rename one, then build again.")
    with ThreadPoolExecutor(4) as pool:
        resized = list(pool.map(resize, sources))
    ratios = [width / height for (_, width, height), *_ in resized]
    photos = []
    for i, (versions, ratio, alt) in enumerate(zip(resized, ratios, entry["photos"].values())):
        # Prints are cropped to the cover's shape, so wider ones need more pixels.
        shape = max(ratios[0], ratio)
        sizes = f"(min-aspect-ratio: 1) {shape * 20:.0f}vw, {shape * 45:.0f}vw"
        photos.append(img(versions, alt, sizes, f' data-depth="{i}"' if i < PILE else ' loading="lazy"'))
    slug, title = entry["id"], escape(entry["title"])
    markup = [
        f'<a class="stack" id="stack-{slug}" href="#{slug}" aria-label="{title}" style="--ar:{ratios[0]:.4f}">',
        '\t<span class="pile">',
        *(f"\t\t{photo}" for photo in photos),
        "\t</span>",
        f'\t<span class="title">{title}</span>',
        "</a>",
    ]
    return "\n".join(markup)


def inject(page, name, content):
    block = re.compile(rf"([ \t]*)(<!-- {name} -->).*?(<!-- /{name} -->)", re.S)

    def fill(match):
        indent, start, end = match.groups()
        return "\n".join(indent + line for line in [start, *content.split("\n"), end])

    return block.sub(fill, page)


def main():
    gallery = json.loads((ROOT / "gallery.json").read_text("utf-8"))
    wall = "\n".join(['<div class="wall">', *map(stack, gallery), "</div>"])
    portrait = img(resize(ORIGINALS / "ale.webp"), "Ale at sunset", "200px")

    page = PAGE.read_text("utf-8")
    page = inject(page, "wall", wall)
    page = inject(page, "portrait", portrait)
    PAGE.write_text(page, "utf-8", newline="\n")


if __name__ == "__main__":
    main()
