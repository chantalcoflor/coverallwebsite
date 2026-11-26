# Generate /public/images/products/<slug>.webp: COVERALL label wrapped on a metal can.
# Usage (from the project root):
#   npx tsx scripts/product-images/export-products.ts > scripts/product-images/products.json
#   python scripts/product-images/make_cans.py
# Needs Python 3.11+ with numpy, opencv-python-headless and Pillow.
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image  # noqa: E402

from can_render import compose, label_with_code, render_can  # noqa: E402

here = os.path.dirname(os.path.abspath(__file__))
scratch, project = here, os.path.abspath(os.path.join(here, "..", ".."))
out_dir = os.path.join(project, "public", "images", "products")
os.makedirs(out_dir, exist_ok=True)
products = json.load(open(os.path.join(scratch, "products.json"), encoding="utf-8-sig"))
labels = {k: Image.open(os.path.join(scratch, "labels", f"{k}.png")).convert("RGB") for k in ("green", "blue", "red")}
# Downscale artwork once (3300 px wide is far more than the can needs)
labels = {k: v.resize((1650, round(v.height * 1650 / v.width)), Image.LANCZOS) for k, v in labels.items()}

TARGET_H = 900
done = []
for p in products:
    if p["unit"] not in ("gal", "liter"):
        # bags / kg: not sold in cans — remove any old can image
        old = os.path.join(out_dir, f"{p['slug']}.webp")
        if os.path.exists(old):
            os.remove(old)
        continue
    code = p["code"][2:] if p["code"] and p["code"].startswith("C-") else (p["code"] or p["name"]).upper()
    if p["parts"] == 2:
        img = compose(
            part_a=render_can(label_with_code(labels["blue"], code), r=300, scale=2),
            part_b=render_can(label_with_code(labels["red"], code), r=170, scale=2, height_ratio=2.1),
        )
    else:
        img = compose(single=render_can(label_with_code(labels["green"], code), r=300, scale=2))
    if img.height > TARGET_H:
        img = img.resize((round(img.width * TARGET_H / img.height), TARGET_H), Image.LANCZOS)
    img.save(os.path.join(out_dir, f"{p['slug']}.webp"), "WEBP", quality=84, method=4)
    done.append((p["slug"], p["parts"]))
    print(p["parts"], p["slug"], flush=True)

print(len(done), "images;", sum(1 for _, n in done if n == 2), "two-part")
