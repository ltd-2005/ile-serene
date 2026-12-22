"""Renumbers the photos in public/media to match tools/photo-batches.json.

usage: python3 tools/renumber-photos.py [--dry]

A photo's number is its position in the batch list (batches in order, photos in order, counting from 1), so every
batch is one unbroken run of numbers. The script renames each NN-slug file (and its -720, -hero-* and .avif/.webp
copies), then rewrites every reference to the old number: /media/ paths, captions (ph-cap, data-label),
src/fx/photo-sizes.json, index.html, README.md and ASSETS.md. Files whose slug is not in the list are reported
and left alone.
"""
import json, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MEDIA = os.path.join(ROOT, "public", "media")
DRY = "--dry" in sys.argv

batches = json.load(open(os.path.join(ROOT, "tools", "photo-batches.json")))["batches"]
order = [s for b in batches for s in b["photos"]]
assert len(order) == len(set(order)), "a slug is listed twice"
num = {s: i + 1 for i, s in enumerate(order)}

FILE = re.compile(r"(\d+)-([a-z0-9-]+?)(-hero-\d+|-720)?\.(jpg|jpeg|png|webp|avif)$")
old_of, moves = {}, []
for f in sorted(os.listdir(MEDIA)):
    m = FILE.match(f)
    if not m:
        continue
    slug = m.group(2)
    if slug not in num:
        print("not in photo-batches.json, left alone:", f)
        continue
    old_of[slug] = int(m.group(1))
    new = f"{num[slug]:02d}-{slug}{m.group(3) or ''}.{m.group(4)}"
    if new != f:
        moves.append((f, new))
for s in order:
    if s not in old_of:
        print("listed but no file yet:", f"{num[s]:02d}-{s}")

old2new = {old_of[s]: num[s] for s in old_of}
slugs = "|".join(sorted(old_of, key=len, reverse=True))
path_re = re.compile(r"\b(\d\d)-(" + slugs + r")\b")
cap_re = re.compile(r'(ph-cap">|data-label=")(\d\d) ')

def fix(text):
    text = path_re.sub(lambda m: f"{num[m.group(2)]:02d}-{m.group(2)}" if old_of[m.group(2)] == int(m.group(1)) else m.group(0), text)
    return cap_re.sub(lambda m: f"{m.group(1)}{old2new.get(int(m.group(2)), int(m.group(2))):02d} ", text)

targets = [os.path.join(ROOT, p) for p in ("index.html", "README.md", "ASSETS.md", os.path.join("src", "fx", "photo-sizes.json"))]
for d, _, files in os.walk(os.path.join(ROOT, "src")):
    targets += [os.path.join(d, f) for f in files if f.endswith((".html", ".ts", ".css"))]
for p in sorted(set(targets)):
    if not os.path.exists(p):
        continue
    s = open(p, encoding="utf8").read()
    t = fix(s)
    if p.endswith("photo-sizes.json"):
        t = json.dumps(dict(sorted(json.loads(t).items())), separators=(",", ":"))
    if t != s:
        print("rewrote", os.path.relpath(p, ROOT))
        if not DRY:
            open(p, "w", encoding="utf8").write(t)

for a, b in moves:
    print(f"{a} -> {b}")
if not DRY:  # two steps, so a new name never lands on a file that has not moved yet
    for a, b in moves:
        os.rename(os.path.join(MEDIA, a), os.path.join(MEDIA, "tmp__" + b))
    for _, b in moves:
        os.rename(os.path.join(MEDIA, "tmp__" + b), os.path.join(MEDIA, b))
print(f"{len(order)} photos in {len(batches)} batches; {len(moves)} files renamed")
