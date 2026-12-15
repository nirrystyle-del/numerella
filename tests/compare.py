"""Compare two screenshot folders from screens.js: lists files that differ (pixel count) and prints a total."""
import os, sys
from PIL import Image, ImageChops
a, b = sys.argv[1], sys.argv[2]
names = sorted(set(os.listdir(a)) | set(os.listdir(b)))
diff = 0
for n in names:
    pa, pb = os.path.join(a, n), os.path.join(b, n)
    if not (os.path.exists(pa) and os.path.exists(pb)):
        print("only in one set:", n); diff += 1; continue
    x, y = Image.open(pa).convert("RGB"), Image.open(pb).convert("RGB")
    if x.size != y.size:
        print(f"{n}: size {x.size} -> {y.size}"); diff += 1; continue
    bbox = ImageChops.difference(x, y).getbbox()
    if bbox:
        print(f"{n}: differs in {bbox}"); diff += 1
print(f"{diff} different of {len(names)}")
