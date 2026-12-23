"""Takes the Gemini sparkle mark off generated photos and saves them as the site's master JPEGs.

usage: python3 tools/unmark-photos.py OUT_DIR photo.png [photo.png ...]

Gemini lays a white four-point star over the bottom right corner of every image: 48 px across, centred 120 px in from
the right and bottom edges (on its ~1 MP outputs, 1024 to 1344 px on the long side), blended at a flat 29.5% opacity.
Because the blend is known, it can be undone exactly instead of painted over:

    original = (marked - 255 * a) / (1 - a)

where a is the mark's opacity at each pixel (tools/gemini-mark.png holds its coverage, measured by averaging the
corners of 46 marked photos). Nothing outside the star changes. Each result is saved as OUT_DIR/<name>.jpg at
quality 95 with no chroma subsampling; then run tools/make-photos.py on it.

If a photo still shows a faint star, Gemini placed the mark differently for that image size: check the corner and
adjust CENTRE before running again.
"""
import os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
CENTRE = 120   # px from the right and bottom edges to the middle of the star
OPACITY = 0.295


def unmark(path):
    cov = np.asarray(Image.open(os.path.join(HERE, "gemini-mark.png")), dtype=np.float64) / 255
    a = (OPACITY * cov)[..., None]
    im = np.asarray(Image.open(path).convert("RGB"), dtype=np.float64).copy()
    h, w, _ = im.shape
    s = cov.shape[0]
    y0, x0 = h - CENTRE - s // 2, w - CENTRE - s // 2
    box = im[y0:y0 + s, x0:x0 + s]
    im[y0:y0 + s, x0:x0 + s] = (box - 255 * a) / (1 - a)
    return Image.fromarray(np.clip(im.round(), 0, 255).astype(np.uint8))


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for p in sys.argv[2:]:
        name = os.path.splitext(os.path.basename(p))[0] + ".jpg"
        unmark(p).save(os.path.join(out, name), quality=95, subsampling=0, optimize=True, progressive=True)
        print(name)
