"""Builds the web copies of every photo in public/media.

usage: python3 tools/make-photos.py [--force] [name ...]     (no names: every .jpg in public/media)

For each original NN-name.jpg it writes four files next to it:
  NN-name.avif / NN-name.webp          full size (the original's pixels, for wide screens and 2x displays)
  NN-name-720.avif / NN-name-720.webp  720 px wide (phones, cards, thumbnails)
and records every original's size in src/fx/photo-sizes.json, so the page can pick the smallest file
that still covers a frame at the screen's pixel density. The .jpg stays as the source and the fallback.

Quality is set by measurement, not by eye: each copy starts at AVIF q58 / WebP q80 and steps up until it scores
SSIM >= 0.975 against the original (resized with Lanczos for the 720 copies). Smooth photos stay small, textured
ones (night sky, reef, rain) get the bits they need. A copy that already passes is left alone, so its file and
the visitor's cached copy stay the same; --force re-encodes every copy from scratch.
Needs Pillow 11.2+ (AVIF built in) or pillow-avif-plugin, and numpy.
"""
import io, json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MEDIA = os.path.join(ROOT, "public", "media")
SIZES = os.path.join(ROOT, "src", "fx", "photo-sizes.json")
SMALL, TARGET = 720, 0.975
QUALITY = {"avif": range(58, 91, 4), "webp": range(80, 96, 3)}
OPTS = {"avif": lambda q: dict(quality=q, speed=4), "webp": lambda q: dict(quality=q, method=6)}


def lum(im):
    a = np.asarray(im.convert("RGB"), dtype=np.float64)
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def box(x, k=8):
    h, w = x.shape[0] - x.shape[0] % k, x.shape[1] - x.shape[1] % k
    return x[:h, :w].reshape(h // k, k, w // k, k).mean(axis=(1, 3))


def ssim(a, b):
    """Luminance SSIM over 8x8 windows."""
    mx, my = box(a), box(b)
    vx, vy, cv = box(a * a) - mx**2, box(b * b) - my**2, box(a * b) - mx * my
    return float((((2 * mx * my + 6.5025) * (2 * cv + 58.5225)) / ((mx**2 + my**2 + 6.5025) * (vx + vy + 58.5225))).mean())


def encode(im, ref, path, ext, force):
    """Write the smallest encode in QUALITY[ext] that scores TARGET; keep an existing file that already does."""
    if not force and os.path.exists(path):
        score = ssim(ref, lum(Image.open(path)))
        if score >= TARGET:
            return f"{ext} kept {score:.3f} {os.path.getsize(path) // 1024}K"
    for q in QUALITY[ext]:
        buf = io.BytesIO()
        im.save(buf, format=ext.upper(), **OPTS[ext](q))
        score = ssim(ref, lum(Image.open(io.BytesIO(buf.getvalue()))))
        if score >= TARGET:
            break
    with open(path, "wb") as f:
        f.write(buf.getvalue())
    return f"{ext} q{q} {score:.3f} {len(buf.getvalue()) // 1024}K"


def build(name, force):
    stem = name[:-4]
    im = Image.open(os.path.join(MEDIA, name)).convert("RGB")
    w, h = im.size
    copies = [(im, stem)]
    if w > SMALL:
        copies.append((im.resize((SMALL, round(h * SMALL / w)), Image.LANCZOS), f"{stem}-{SMALL}"))
    notes = []
    for pic, base in copies:
        ref = lum(pic)
        for ext in ("avif", "webp"):
            notes.append(f"{base[len(stem):] or 'full'} {encode(pic, ref, os.path.join(MEDIA, f'{base}.{ext}'), ext, force)}")
    print(f"{name:28} {w}x{h}  " + " | ".join(notes))
    return w, h


if __name__ == "__main__":
    args = sys.argv[1:]
    force = "--force" in args
    names = [a for a in args if a != "--force"] or sorted(f for f in os.listdir(MEDIA) if f.endswith(".jpg"))
    sizes = json.load(open(SIZES)) if os.path.exists(SIZES) else {}
    for n in names:
        sizes[n] = build(n, force)
    json.dump(dict(sorted(sizes.items())), open(SIZES, "w"), separators=(",", ":"))
