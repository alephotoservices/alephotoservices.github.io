# alephotoservices.com

A static site on GitHub Pages. Each pile on the wall is one folder in `images/originals`.

## Add photos

1. Drop the full-size photo into a folder in `images/originals`.
2. List it in `gallery.json` with a short description. The first photo is the cover.
3. Run `pip install pillow` once, then `python build.py`.
4. Commit everything.

A new pile is a new folder plus a new entry in `gallery.json`.
Phones and wide screens place piles by the `order` rules in `style.css`.

## Preview

`python -m http.server`, then open http://localhost:8000.
