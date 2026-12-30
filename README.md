# alephotoservices.com

A static site on GitHub Pages. Each pile on the wall is one folder in `images/originals`.

## Add photos

1. Drop the full-size photo into a folder in `images/originals`. These are public, so export without location data.
2. List it in `gallery.json` with a short description. The first photo is the cover.
3. Run `pip install pillow` once, then `python build.py`.
4. Commit everything.

A new pile is a new folder plus a new entry in `gallery.json`.
The order in `gallery.json` is the order on the site.

## Preview

`python -m http.server`, then open http://localhost:8000.
