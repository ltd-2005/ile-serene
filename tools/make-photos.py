"""Builds the web copies of every photo in public/media.

usage: python3 tools/make-photos.py [name ...]     (no names: every .jpg in public/media)

For each original NN-name.jpg it writes four files next to it:
  NN-name.avif / NN-name.webp          full size (the original's pixels, for wide screens and 2x displays)
  NN-name-720.avif / NN-name-720.webp  720 px wide (phones, cards, thumbnails)
and records every original's size in src/fx/photo-sizes.json, so the page can pick the smallest file
that still covers a frame at the screen's pixel density. The .jpg stays as the source and the fallback.
Needs Pillow 11.2+ (AVIF built in) or pillow-avif-plugin.
"""
import json, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MEDIA = os.path.join(ROOT, "public", "media")
SIZES = os.path.join(ROOT, "src", "fx", "photo-sizes.json")
AVIF_Q, WEBP_Q, SMALL = 58, 80, 720


def save(im, base):
    for ext, opts in (("avif", dict(quality=AVIF_Q, speed=4)), ("webp", dict(quality=WEBP_Q, method=6))):
        im.save(f"{base}.{ext}", **opts)


def build(name):
    stem = name[:-4]
    im = Image.open(os.path.join(MEDIA, name)).convert("RGB")
    w, h = im.size
    save(im, os.path.join(MEDIA, stem))
    if w > SMALL:
        save(im.resize((SMALL, round(h * SMALL / w)), Image.LANCZOS), os.path.join(MEDIA, f"{stem}-{SMALL}"))
    kb = lambda f: os.path.getsize(os.path.join(MEDIA, f)) // 1024
    print(f"{name:28} {w}x{h}  jpg {kb(name)} KB -> avif {kb(stem + '.avif')} / {kb(stem + f'-{SMALL}.avif') if w > SMALL else '-'} KB")
    return w, h


if __name__ == "__main__":
    names = sys.argv[1:] or sorted(f for f in os.listdir(MEDIA) if f.endswith(".jpg"))
    sizes = json.load(open(SIZES)) if os.path.exists(SIZES) else {}
    for n in names:
        sizes[n] = build(n)
    json.dump(dict(sorted(sizes.items())), open(SIZES, "w"), separators=(",", ":"))
