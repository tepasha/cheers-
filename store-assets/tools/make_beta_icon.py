# Створює beta-варіант іконки для поточного етапу тестування Google Play.

"""Store icon with a "BETA" badge for the closed-testing listing: store-assets/google-play/icon-512-beta.png.

Run from the repo root:  .venv-store/bin/python store-assets/tools/make_beta_icon.py
The app's own launcher icon is unchanged; swap the store icon back to icon-512.png for the public release.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "store-assets/google-play/icon-512.png"
OUT = ROOT / "store-assets/google-play/icon-512-beta.png"
FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
AMBER = (245, 158, 11)
DARK = (10, 10, 10)

im = Image.open(SRC).convert("RGB").resize((512, 512))
d = ImageDraw.Draw(im)
font = ImageFont.truetype(FONT_BOLD, 64)
text = "BETA"
l, t, r, b = d.textbbox((0, 0), text, font=font)
w, h = r - l, b - t
pad_x, pad_y = 34, 16
# Bottom-centre pill, inside the rounded-corner mask Google Play applies
x0 = (512 - w) // 2 - pad_x
y0 = 400 - pad_y
x1 = (512 + w) // 2 + pad_x
y1 = 400 + h + pad_y
d.rounded_rectangle((x0, y0, x1, y1), radius=(y1 - y0) // 2, fill=AMBER, outline=DARK, width=6)
d.text(((512 - w) // 2 - l, 400 - t), text, font=font, fill=DARK)
im.save(OUT)
print(OUT)
