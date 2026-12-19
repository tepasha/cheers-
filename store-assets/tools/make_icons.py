# Готує іконки й графічні матеріали сторів у потрібних розмірах.

"""Store icons and the Google Play feature graphic, built from assets/icon.png.

Run from the repo root with Pillow installed:  python store-assets/tools/make_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "store-assets"
BG = (10, 10, 10)  # theme colors.bg
AMBER = (245, 158, 11)  # theme colors.amber
TEXT = (245, 245, 245)
DIM = (163, 163, 163)
FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"


def flat(img: Image.Image) -> Image.Image:
    """App Store rejects icons with an alpha channel: composite onto the app background."""
    base = Image.new("RGB", img.size, BG)
    base.paste(img, mask=img.split()[3] if img.mode == "RGBA" else None)
    return base


def main() -> None:
    icon = Image.open(ROOT / "assets/icon.png").convert("RGBA")

    (OUT / "app-store").mkdir(parents=True, exist_ok=True)
    flat(icon).resize((1024, 1024), Image.LANCZOS).save(OUT / "app-store/icon-1024.png")

    (OUT / "google-play").mkdir(parents=True, exist_ok=True)
    flat(icon).resize((512, 512), Image.LANCZOS).save(OUT / "google-play/icon-512.png")

    # Feature graphic 1024x500: icon art on the left, name and tagline on the right, amber glow behind the art
    fg = Image.new("RGBA", (1024, 500), BG + (255,))
    glow = Image.new("RGBA", fg.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((90, 90, 410, 410), fill=AMBER + (60,))
    fg = Image.alpha_composite(fg, glow.filter(ImageFilter.GaussianBlur(60)))
    # The icon art has its own dark square background: fade its edges so no square outline shows on the banner
    art = icon.resize((440, 440), Image.LANCZOS)
    fade = Image.new("L", art.size, 0)
    ImageDraw.Draw(fade).ellipse((40, 40, 400, 400), fill=255)
    art.putalpha(Image.composite(art.split()[3], Image.new("L", art.size, 0), fade.filter(ImageFilter.GaussianBlur(30))))
    fg = Image.alpha_composite(fg, Image.new("RGBA", fg.size, (0, 0, 0, 0)))
    fg.paste(art, (30, 30), art)
    fg = fg.convert("RGB")
    d = ImageDraw.Draw(fg)
    d.text((500, 150), "Будьмо!", font=ImageFont.truetype(FONT_BOLD, 92), fill=AMBER)
    d.text((504, 268), "Компанія на вечір", font=ImageFont.truetype(FONT_BOLD, 44), fill=TEXT)
    d.text((504, 330), "Бари, столики, зустрічі та чати поруч", font=ImageFont.truetype(FONT, 28), fill=DIM)
    fg.save(OUT / "google-play/feature-graphic-1024x500.png")


if __name__ == "__main__":
    main()
