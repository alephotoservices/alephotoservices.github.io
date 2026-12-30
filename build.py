"""Resize the originals and write the gallery into index.html.

    pip install pillow
    python build.py
"""

import io
import json
import re
from html import escape
from pathlib import Path

from PIL import Image, ImageCms

ROOT = Path(__file__).parent
ORIGINALS = ROOT / "images/originals"
WEB = ROOT / "images/web"
PAGE = ROOT / "index.html"

LONG_EDGES = (640, 1280, 2560)
QUALITY = 82
PILE = 3  # prints visible in a closed pile; the rest load when it opens
SRGB = ImageCms.createProfile("sRGB")


def to_srgb(image):
    profile = image.info.get("icc_profile")
    if profile:
        image = ImageCms.profileToProfile(image, io.BytesIO(profile), SRGB, outputMode="RGB")
    return image.convert("RGB")


def resize(source):
    """Return [(url, width, height)] smallest first, creating missing files."""
    target = WEB / source.relative_to(ORIGINALS).with_suffix("")
    target.parent.mkdir(parents=True, exist_ok=True)
    versions, image = [], None
    with Image.open(source) as original:
        longest = max(original.size)
        for edge in sorted({min(edge, longest) for edge in LONG_EDGES}):
            size = tuple(round(side * edge / longest) for side in original.size)
            path = target.with_name(f"{target.name}-{edge}.webp")
            if not path.exists() or path.stat().st_mtime < source.stat().st_mtime:
                image = image or to_srgb(original)
                image.resize(size, Image.LANCZOS).save(path, quality=QUALITY, method=6)
            versions.append((path.relative_to(ROOT).as_posix(), *size))
    return versions


def average_color(url):
    with Image.open(ROOT / url) as image:
        return "#%02x%02x%02x" % image.convert("RGB").resize((1, 1), Image.BOX).getpixel((0, 0))


def img(source, alt, sizes, attributes=""):
    versions = resize(source)
    smallest, width, height = versions[0]
    srcset = ", ".join(f"{url} {w}w" for url, w, _ in versions)
    return (
        f'<img src="{smallest}" srcset="{srcset}" sizes="{sizes}" '
        f'width="{width}" height="{height}" alt="{escape(alt)}" '
        f'style="--ar:{width / height:.4f};background-color:{average_color(smallest)}"{attributes}>'
    )


def ratio_of(source):
    with Image.open(source) as image:
        return image.width / image.height


def stack(entry):
    """Return the markup of one pile."""
    sources = [ORIGINALS / entry["id"] / name for name in entry["photos"]]
    ratio = ratio_of(sources[0])
    photos = []
    for i, (source, alt) in enumerate(zip(sources, entry["photos"].values())):
        # Prints are cropped to the cover's shape, so wider ones need more pixels.
        shape = max(ratio, ratio_of(source))
        sizes = f"(min-aspect-ratio: 1) {shape * 20:.0f}vw, {shape * 45:.0f}vw"
        photos.append(img(source, alt, sizes, f' data-depth="{i}"' if i < PILE else ' loading="lazy"'))
    slug, title = entry["id"], escape(entry["title"])
    markup = [
        f'<a class="stack" id="stack-{slug}" href="#{slug}" aria-label="{title}" style="--ar:{ratio:.4f}">',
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
    portrait = img(ORIGINALS / "ale.webp", "Ale at sunset", "200px")

    page = PAGE.read_text("utf-8")
    page = inject(page, "wall", wall)
    page = inject(page, "portrait", portrait)
    PAGE.write_text(page, "utf-8", newline="\n")


if __name__ == "__main__":
    main()
