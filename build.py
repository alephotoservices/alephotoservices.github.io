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


def room(entry, eager):
    photos = [
        img(
            ORIGINALS / entry["id"] / name,
            alt,
            "(min-width: 800px) 45vw, 80vw",
            "" if eager and i < PILE else ' loading="lazy"',
        )
        for i, (name, alt) in enumerate(entry["photos"].items())
    ]
    cover_ratio = re.search(r"--ar:([\d.]+)", photos[0])[1]
    slug, title = entry["id"], escape(entry["title"])
    return "\n".join(
        [
            f'<section class="room" id="room-{slug}">',
            f'\t<a class="stack" id="stack-{slug}" href="#{slug}" aria-label="{title}" style="--ar:{cover_ratio}">',
            '\t\t<span class="pile">',
            *(f"\t\t\t{photo}" for photo in photos),
            "\t\t</span>",
            f'\t\t<span class="title">{title}</span>',
            "\t</a>",
            "</section>",
        ]
    )


def inject(page, name, content):
    block = re.compile(rf"([ \t]*)(<!-- {name} -->).*?(<!-- /{name} -->)", re.S)

    def fill(match):
        indent, start, end = match.groups()
        return "\n".join(indent + line for line in [start, *content.split("\n"), end])

    return block.sub(fill, page)


def main():
    gallery = json.loads((ROOT / "gallery.json").read_text("utf-8"))
    index = "\n".join(f'<a href="#room-{entry["id"]}">{escape(entry["title"])}</a>' for entry in gallery)
    wall = "\n".join(room(entry, eager=i == 0) for i, entry in enumerate(gallery))
    portrait = img(ORIGINALS / "ale.webp", "Ale at sunset", "(min-width: 800px) 30vw, 60vw", ' loading="lazy"')

    page = PAGE.read_text("utf-8")
    page = inject(page, "index", index)
    page = inject(page, "wall", wall)
    page = inject(page, "portrait", portrait)
    PAGE.write_text(page, "utf-8", newline="\n")


if __name__ == "__main__":
    main()
