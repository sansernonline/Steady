"""Render the Feature Spec cover art (A4, full bleed) to docs/source/cover.jpg.

The idea in one picture: night road light trails flow toward a laptop screen,
and the screen's edges carry the Steady dot field, shifted by the car's motion.
Colours come from the logo tile (#3D6BFF -> #6A3DF0).

Run:  python docs/source/make_cover.py   (needs Pillow)
"""
from pathlib import Path
import math
import random

from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT = Path(__file__).resolve().parent / "cover.jpg"
W, H = 1654, 2339  # A4 at 200 dpi
BLUE = (0x3D, 0x6B, 0xFF)
VIOLET = (0x6A, 0x3D, 0xF0)
CYAN = (0x7F, 0xD8, 0xFF)
VANISH = (W * 0.5, H * 0.60)
random.seed(7)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def background() -> Image.Image:
    img = Image.new("RGB", (W, H))
    px = img.load()
    top, mid, bottom = (5, 8, 28), (14, 20, 70), (30, 14, 82)
    for y in range(H):
        t = y / H
        row = lerp(top, mid, t / 0.6) if t < 0.6 else lerp(mid, bottom, (t - 0.6) / 0.4)
        for x in range(W):
            px[x, y] = row
    return img


def glow(size, color, radius, blur) -> Image.Image:
    layer = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(layer)
    cx, cy = size
    d.ellipse([cx - radius, cy - radius * 0.7, cx + radius, cy + radius * 0.7], fill=color)
    return layer.filter(ImageFilter.GaussianBlur(blur))


def light_trails() -> Image.Image:
    """Curved streaks from the bottom edge into the vanishing point."""
    layer = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(layer)
    vx, vy = VANISH
    for i in range(26):
        side = -1 if i % 2 else 1
        start_x = vx + side * random.uniform(250, 1500)
        start_y = H + random.uniform(0, 200)
        bend = side * random.uniform(80, 260)
        color = lerp(BLUE, VIOLET, random.random()) if i % 5 else CYAN
        width = random.choice([2, 3, 4, 6])
        pts = []
        for s in range(60):
            t = s / 59
            x = start_x + (vx - start_x) * t + bend * math.sin(math.pi * t)
            y = start_y + (vy - start_y) * (t ** 0.85)
            pts.append((x, y))
        d.line(pts, fill=color, width=width)
    soft = layer.filter(ImageFilter.GaussianBlur(14))
    sharp = layer.filter(ImageFilter.GaussianBlur(1.2))
    return ImageChops.add(soft, sharp)


def screen_with_dots(base: Image.Image) -> Image.Image:
    sw, sh = 980, 620
    sx, sy = int(W / 2 - sw / 2), int(H * 0.60 - sh / 2)
    # back glow
    base = ImageChops.add(base, glow((W / 2, sy + sh / 2), (40, 60, 190), 620, 120))
    # drop shadow
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle([sx + 10, sy + 40, sx + sw + 10, sy + sh + 60], 40, fill=150)
    shadow = shadow.filter(ImageFilter.GaussianBlur(40))
    base = Image.composite(Image.new("RGB", (W, H), (2, 3, 12)), base, shadow)
    # glass panel
    panel = base.crop((sx, sy, sx + sw, sy + sh)).filter(ImageFilter.GaussianBlur(28))
    tint = Image.new("RGB", (sw, sh), (16, 22, 64))
    panel = Image.blend(panel, tint, 0.55)
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, sw - 1, sh - 1], 36, fill=255)
    base.paste(panel, (sx, sy), mask)
    d = ImageDraw.Draw(base, "RGBA")
    d.rounded_rectangle([sx, sy, sx + sw, sy + sh], 36, outline=(150, 175, 255, 120), width=3)
    # top-left highlight (light comes from upper left)
    d.line([(sx + 50, sy + 2), (sx + sw * 0.55, sy + 2)], fill=(220, 230, 255, 160), width=3)
    # content placeholder lines in the middle (left clear of dots)
    for i, w in enumerate([0.46, 0.38, 0.42, 0.30]):
        y = sy + 230 + i * 48
        d.rounded_rectangle([sx + 260, y, sx + 260 + sw * w, y + 16], 8, fill=(120, 140, 230, 70))
    # dot field around the edges, shifted down (vehicle accelerating) with ghost trail
    step = 82
    shift = 16
    dots = []
    for x in range(sx + 60, sx + sw - 40, step):
        dots += [(x, sy + 48), (x, sy + sh - 48)]
    for y in range(sy + 48 + step, sy + sh - 48, step):
        dots += [(sx + 52, y), (sx + sw - 52, y)]
    inner = []
    for x in range(sx + 130, sx + sw - 110, step):
        inner += [(x, sy + 112), (x, sy + sh - 112)]
    for (x, y) in dots:
        for g in range(3, 0, -1):
            a = 30 * (4 - g)
            d.ellipse([x - 6, y - 6 - g * 8 + shift, x + 6, y + 6 - g * 8 + shift], fill=(170, 190, 255, a // 2))
        d.ellipse([x - 7, y - 7 + shift, x + 7, y + 7 + shift], fill=(255, 255, 255, 220))
    for (x, y) in inner:
        d.ellipse([x - 4, y - 4 + shift, x + 4, y + 4 + shift], fill=(255, 255, 255, 90))
    return base


def grain(img: Image.Image) -> Image.Image:
    noise = Image.effect_noise((W, H), 22).convert("RGB")
    return Image.blend(img, ImageChops.overlay(img, noise), 0.18)


def main():
    img = background()
    img = ImageChops.add(img, glow((W * 0.82, H * 0.08), (60, 40, 150), 520, 160))
    img = ImageChops.add(img, light_trails())
    img = screen_with_dots(img)
    # gentle dark fade at the top so the title reads well
    fade = Image.new("L", (W, H), 0)
    fd = ImageDraw.Draw(fade)
    for y in range(int(H * 0.42)):
        fd.line([(0, y), (W, y)], fill=int(170 * (1 - y / (H * 0.42))))
    img = Image.composite(Image.new("RGB", (W, H), (4, 6, 22)), img, fade)
    img = grain(img)
    img.save(OUT, quality=86, optimize=True, progressive=True)
    print(f"wrote {OUT} {img.size}")


if __name__ == "__main__":
    main()
