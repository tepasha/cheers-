"""Marketing screenshots for the App Store and Google Play, built from real app screens in source-screens/.

Each slide: a headline in the app's amber, a short subline, and the screen in a rounded frame on the app background.
Status and navigation bars are cropped off so the same layout works for both stores.

Run from the repo root with Pillow installed:  python store-assets/tools/make_screenshots.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "store-assets/source-screens"
OUT = ROOT / "store-assets"
BG = (10, 10, 10)
AMBER = (245, 158, 11)
TEXT = (245, 245, 245)
DIM = (163, 163, 163)
FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"

# Store sizes (portrait). App Store: 6.9" and 6.5" iPhone sets. Google Play: 9:16 phone.
SIZES = {
    "app-store/iphone-6.9": (1320, 2868),
    "app-store/iphone-6.5": (1284, 2778),
    "google-play/phone": (1080, 1920),
}

# (file stem, headline, subline). The map is the Android capture on both stores: the iOS simulator on this Mac
# cannot render Apple Maps tiles, the real iPhone app shows the same dark map.
SLIDES = [
    ("01-discover", "Знайди компанію поруч", "Люди, які зараз шукають, з ким випити"),
    ("02-map", "Бари й столики на мапі", "Темна мапа Києва з усіма закладами"),
    ("03-hangouts", "Приєднуйся до столика", "Відкритий клич — і за 10 хвилин ти вже там"),
    ("04-chat", "Домовляйся в чаті", "Повідомлення зберігаються зашифрованими"),
    ("05-profile", "Рівні та досягнення", "XP за живі зустрічі, а не за скролінг"),
]

# Pixels to drop from each raw capture: (top status bar, bottom home indicator / nav bar)
CROP = {"ios": (170, 70), "android": (110, 80)}


def load_screen(stem: str, platform: str) -> Image.Image:
    """Prefers the platform's own capture, falls back to the other one (map is Android-only, chat is iOS-only)."""
    for p in (platform, "android" if platform == "ios" else "ios"):
        f = SRC / p / f"{stem}.png"
        if f.exists():
            top, bottom = CROP[p]
            im = Image.open(f).convert("RGB")
            im = im.crop((0, top, im.width, im.height - bottom))
            if stem == "04-chat" and p == "ios":
                im = trim_chat(im)
            return im
    raise FileNotFoundError(stem)


def trim_chat(im: Image.Image) -> Image.Image:
    """Keeps the header and the Ukrainian part of the conversation (earlier English test lines are dropped);
    the gap is filled with the chat background, as a chat with fewer messages looks."""
    header_end, keep_from = 160, 1470  # in the cropped iOS capture
    out = Image.new("RGB", im.size, BG)
    out.paste(im.crop((0, 0, im.width, header_end)), (0, 0))
    tail = im.crop((0, keep_from, im.width, im.height))
    out.paste(tail, (0, im.height - tail.height))
    return out


def rounded(im: Image.Image, radius: int) -> Image.Image:
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius, fill=255)
    out = Image.new("RGBA", im.size)
    out.paste(im, mask=mask)
    return out


def fit_text(text: str, path: str, max_w: int, size: int) -> ImageFont.FreeTypeFont:
    while size > 20:
        font = ImageFont.truetype(path, size)
        if font.getlength(text) <= max_w:
            return font
        size -= 2
    return ImageFont.truetype(path, size)


def slide(stem: str, title: str, sub: str, size: tuple[int, int], platform: str) -> Image.Image:
    w, h = size
    canvas = Image.new("RGBA", size, BG + (255,))
    # Soft amber glow behind the phone
    glow = Image.new("RGBA", size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((-w * 0.2, h * 0.35, w * 1.2, h * 1.1), fill=AMBER + (38,))
    canvas = Image.alpha_composite(canvas, glow.filter(ImageFilter.GaussianBlur(w // 6)))

    d = ImageDraw.Draw(canvas)
    margin = int(w * 0.07)
    t_font = fit_text(title, FONT_BOLD, w - 2 * margin, int(w * 0.085))
    s_font = fit_text(sub, FONT, w - 2 * margin, int(w * 0.042))
    ty = int(h * 0.055)
    d.text((w / 2, ty), title, font=t_font, fill=AMBER, anchor="ma")
    sy = ty + t_font.size + int(h * 0.018)
    d.text((w / 2, sy), sub, font=s_font, fill=DIM, anchor="ma")

    screen = load_screen(stem, platform)
    top = sy + s_font.size + int(h * 0.045)
    max_h = h - top - int(h * 0.03)
    max_w = int(w * 0.84)
    scale = min(max_w / screen.width, max_h / screen.height)
    screen = screen.resize((int(screen.width * scale), int(screen.height * scale)), Image.LANCZOS)
    radius = int(screen.width * 0.06)
    border = max(4, w // 220)
    frame = Image.new("RGBA", (screen.width + 2 * border, screen.height + 2 * border), (0, 0, 0, 0))
    ImageDraw.Draw(frame).rounded_rectangle((0, 0, frame.width - 1, frame.height - 1), radius + border, fill=(45, 45, 45, 255))
    frame.alpha_composite(rounded(screen, radius), (border, border))
    shadow = Image.new("RGBA", size, (0, 0, 0, 0))
    x = (w - frame.width) // 2
    ImageDraw.Draw(shadow).rounded_rectangle((x, top + 20, x + frame.width, top + 20 + frame.height), radius, fill=(0, 0, 0, 160))
    canvas = Image.alpha_composite(canvas, shadow.filter(ImageFilter.GaussianBlur(30)))
    canvas.alpha_composite(frame, (x, top))
    return canvas.convert("RGB")


def main() -> None:
    for folder, size in SIZES.items():
        platform = "android" if folder.startswith("google-play") else "ios"
        out = OUT / folder
        out.mkdir(parents=True, exist_ok=True)
        for i, (stem, title, sub) in enumerate(SLIDES, 1):
            slide(stem, title, sub, size, platform).save(out / f"{i:02d}-{stem[3:]}.png")
        print(folder, size, len(SLIDES))


if __name__ == "__main__":
    main()
