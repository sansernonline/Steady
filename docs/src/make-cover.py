"""Render the Feature Spec cover art (A4, full bleed) to docs/src/cover.jpg.

The idea in one picture: night road light trails flow toward a laptop screen,
and the screen (a Windows 11 style desktop: browser window, desktop icons,
taskbar) carries the Steady dot field, shifted by the car's motion.
Colours come from the logo tile (#3D6BFF -> #6A3DF0).

Run:  python docs/src/make-cover.py   (needs Pillow and the Segoe fonts in C:/Windows/Fonts)
"""
from pathlib import Path
import math
import random

from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageFont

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
    """A bundle of smooth curves on the right: in from the bottom-right edge,
    bowing toward the screen, then back out at the upper right."""
    layer = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(layer)

    def bezier(p0, p1, p2, p3, n=120):
        for s in range(n):
            t = s / (n - 1)
            u = 1 - t
            yield (u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                   u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1])

    count = 24
    for i in range(count):
        k = i - count / 2
        o = k * 16 + random.uniform(-4, 4)
        p0 = (W + 80, H * 1.00 + o * 1.6)
        p1 = (W * 0.42 + o * 1.4, H * 0.86 + o)
        p2 = (W * 0.62 + o * 1.4, H * 0.40 + o * 0.6)
        p3 = (W + 80, H * 0.24 + o * 1.2)
        color = CYAN if i % 6 == 0 else lerp(BLUE, VIOLET, i / (count - 1))
        width = random.choice([2, 3, 3, 4, 6])
        d.line(list(bezier(p0, p1, p2, p3)), fill=color, width=width, joint="curve")
    soft = layer.filter(ImageFilter.GaussianBlur(14))
    sharp = layer.filter(ImageFilter.GaussianBlur(1.2))
    return ImageChops.add(soft, sharp)


FONT_DIR = Path("C:/Windows/Fonts")


def font(name, size):
    return ImageFont.truetype(str(FONT_DIR / name), size)


def windows_desktop(sw, sh, k=2) -> Image.Image:
    """A Windows 11 style desktop drawn at k x size (for crisp edges):
    wallpaper bloom, a browser window, desktop icons and a centred taskbar."""
    w, h = sw * k, sh * k
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        row = lerp((8, 14, 52), (30, 18, 86), y / h)
        for x in range(w):
            px[x, y] = row
    bloom = Image.new("RGB", (w, h))
    bd = ImageDraw.Draw(bloom)
    for i, (cx, cy, r, c) in enumerate([(0.52, 0.62, 0.34, BLUE), (0.62, 0.70, 0.26, VIOLET), (0.44, 0.74, 0.22, CYAN)]):
        bd.ellipse([w * (cx - r), h * (cy - r * 0.8), w * (cx + r), h * (cy + r * 0.8)], fill=lerp((0, 0, 0), c, 0.55))
    img = ImageChops.add(img, bloom.filter(ImageFilter.GaussianBlur(60 * k)))
    d = ImageDraw.Draw(img, "RGBA")
    ui, uib = font("segoeui.ttf", 11 * k), font("seguisb.ttf", 12 * k)
    icons = font("SegoeIcons.ttf", 14 * k)
    K = lambda *v: [int(a * k) for a in v]

    # desktop icons (left column)
    for i, label in enumerate(["This PC", "Documents", "Recycle Bin"]):
        x, y = 78, 92 + i * 92
        if i == 0:
            d.rounded_rectangle(K(x, y, x + 40, y + 28), 3 * k, fill=(70, 150, 240))
            d.rectangle(K(x + 14, y + 28, x + 26, y + 34), fill=(180, 190, 210))
            d.rectangle(K(x + 8, y + 34, x + 32, y + 37), fill=(180, 190, 210))
        elif i == 1:
            d.rounded_rectangle(K(x, y + 2, x + 18, y + 10), 2 * k, fill=(230, 170, 40))
            d.rounded_rectangle(K(x, y + 6, x + 40, y + 36), 3 * k, fill=(255, 200, 70))
        else:
            d.polygon(K(x + 6, y + 6, x + 34, y + 6, x + 31, y + 37, x + 9, y + 37), fill=(200, 215, 235, 200))
            d.rectangle(K(x + 3, y + 2, x + 37, y + 6), fill=(220, 230, 245))
        d.text((int((x + 20) * k), int((y + 50) * k)), label, font=ui, fill=(255, 255, 255, 235), anchor="mm")

    # browser window
    x0, y0, x1, y1 = 168, 128, sw - 150, sh - 140
    d.rounded_rectangle(K(x0 + 4, y0 + 10, x1 + 4, y1 + 14), 10 * k, fill=(0, 0, 0, 90))
    d.rounded_rectangle(K(x0, y0, x1, y1), 9 * k, fill=(32, 33, 40))
    d.rounded_rectangle(K(x0, y0, x1, y0 + 40), 9 * k, fill=(24, 25, 31))
    d.rectangle(K(x0, y0 + 30, x1, y0 + 40), fill=(24, 25, 31))
    d.rounded_rectangle(K(x0 + 10, y0 + 8, x0 + 210, y0 + 40), 7 * k, fill=(32, 33, 40))
    d.ellipse(K(x0 + 20, y0 + 17, x0 + 34, y0 + 31), fill=(80, 140, 255))
    d.text(K(x0 + 42, y0 + 24), "Trip plan: Bangkok to Hua Hin", font=ui, fill=(230, 232, 240), anchor="lm")
    cy = y0 + 20  # caption buttons: minimise · maximise · close
    d.line(K(x1 - 112, cy, x1 - 102, cy), fill=(220, 220, 230), width=k)
    d.rectangle(K(x1 - 70, cy - 5, x1 - 60, cy + 5), outline=(220, 220, 230), width=k)
    d.line(K(x1 - 27, cy - 5, x1 - 17, cy + 5), fill=(220, 220, 230), width=k)
    d.line(K(x1 - 27, cy + 5, x1 - 17, cy - 5), fill=(220, 220, 230), width=k)
    d.rounded_rectangle(K(x0 + 70, y0 + 48, x1 - 60, y0 + 72), 12 * k, fill=(46, 47, 56))
    d.text(K(x0 + 84, y0 + 60), "maps.example.com/route", font=ui, fill=(170, 175, 190), anchor="lm")
    for j, g in enumerate(["\uE72B", "\uE72A", "\uE72C"]):
        d.text(K(x0 + 14 + j * 18, y0 + 60), g, font=font("SegoeIcons.ttf", 11 * k), fill=(190, 195, 210), anchor="lm")
    # page: map card on the left, text on the right
    mx0, my0, mx1, my1 = x0 + 20, y0 + 84, x0 + 300, y1 - 18
    mk = Image.new("RGB", K(mx1 - mx0, my1 - my0), (30, 38, 50))
    md = ImageDraw.Draw(mk)
    mw, mh = mk.size
    md.polygon([(0, mh * 0.55), (mw * 0.22, mh * 0.62), (mw * 0.30, mh), (0, mh)], fill=(24, 52, 86))  # sea
    for (cx, cy, rr) in [(0.72, 0.30, 0.10), (0.55, 0.78, 0.08), (0.86, 0.66, 0.07)]:
        md.ellipse([mw * (cx - rr), mh * (cy - rr * 0.7), mw * (cx + rr), mh * (cy + rr * 0.7)], fill=(34, 62, 52))  # parks

    def curve(pts, n=60):
        p = [pts[0]] + pts + [pts[-1]]
        out = []
        for i in range(1, len(p) - 2):
            p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
            for t in range(n):
                u = t / n
                out.append(tuple(m * 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u
                                         + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u ** 3) for j, m in ((0, mw), (1, mh))))
        out.append((mw * pts[-1][0], mh * pts[-1][1]))
        return out
    for road in [[(0, 0.18), (0.4, 0.26), (1, 0.12)], [(0.12, 0), (0.2, 0.5), (0.45, 1)], [(0.6, 0), (0.7, 0.55), (1, 0.85)], [(0, 0.9), (0.5, 0.6), (1, 0.45)]]:
        md.line(curve(road), fill=(62, 72, 90), width=3 * k, joint="curve")
    route = curve([(0.82, 0.10), (0.66, 0.36), (0.46, 0.56), (0.40, 0.84)])
    md.line(route, fill=(40, 90, 200), width=9 * k, joint="curve")
    md.line(route, fill=(110, 185, 255), width=5 * k, joint="curve")
    (ax, ay), (bx, by) = route[0], route[-1]
    md.ellipse([ax - 7 * k, ay - 7 * k, ax + 7 * k, ay + 7 * k], fill=(255, 255, 255), outline=(60, 130, 255), width=3 * k)
    md.ellipse([bx - 11 * k, by - 26 * k, bx + 11 * k, by - 4 * k], fill=(255, 90, 110))  # destination pin
    md.polygon([(bx - 8 * k, by - 12 * k), (bx + 8 * k, by - 12 * k), (bx, by)], fill=(255, 90, 110))
    md.ellipse([bx - 4 * k, by - 19 * k, bx + 4 * k, by - 11 * k], fill=(255, 255, 255))
    mm = Image.new("L", mk.size, 0)
    ImageDraw.Draw(mm).rounded_rectangle([0, 0, mw - 1, mh - 1], 8 * k, fill=255)
    img.paste(mk, K(mx0, my0), mm)
    tx = mx1 + 28
    d.text(K(tx, my0 + 4), "Bangkok → Hua Hin", font=font("seguisb.ttf", 18 * k), fill=(240, 242, 250))
    d.text(K(tx, my0 + 34), "3 h 05 min · 195 km", font=ui, fill=(150, 200, 255))
    steps = [("Take Rama II Road toward Samut Songkhram", "87 km"), ("Continue on Phetkasem Road (Route 4)", "96 km"),
             ("Turn left at Cha-am junction", "12 km"), ("Arrive at Hua Hin Beach", "")]
    for i, (line, dist) in enumerate(steps):
        yy = my0 + 70 + i * 30
        d.ellipse(K(tx, yy + 3, tx + 8, yy + 11), fill=(110, 185, 255) if i < 3 else (255, 90, 110))
        d.text(K(tx + 16, yy + 7), line, font=ui, fill=(215, 218, 230), anchor="lm")
        if dist:
            d.text(K(x1 - 24, yy + 7), dist, font=ui, fill=(140, 145, 165), anchor="rm")
    d.rounded_rectangle(K(tx, my1 - 34, tx + 96, my1 - 6), 14 * k, fill=(60, 120, 240))
    d.text(K(tx + 48, my1 - 20), "Start", font=uib, fill=(255, 255, 255), anchor="mm")

    # taskbar
    tb = sh - 48
    d.rectangle(K(0, tb, sw, sh), fill=(22, 24, 38, 235))
    d.line(K(0, tb, sw, tb), fill=(255, 255, 255, 30), width=k)
    names = ["start", "search", "folder", "browser", "mail", "settings", "steady"]
    size, gap = 26, 18
    x = sw / 2 - (len(names) * size + (len(names) - 1) * gap) / 2
    my = tb + 24
    for n in names:
        a, b = x, my - size / 2
        if n == "start":
            q = size / 2 - 1.5
            for (ox, oy) in [(0, 0), (q + 3, 0), (0, q + 3), (q + 3, q + 3)]:
                d.rectangle(K(a + ox, b + oy, a + ox + q, b + oy + q), fill=(76, 194, 255))
        elif n == "search":
            d.text(K(a + size / 2, my), "\uE721", font=icons, fill=(235, 238, 245), anchor="mm")
        elif n == "folder":
            d.rounded_rectangle(K(a, b + 3, a + 11, b + 9), 2 * k, fill=(230, 170, 40))
            d.rounded_rectangle(K(a, b + 6, a + size, b + size - 2), 3 * k, fill=(255, 200, 70))
        elif n == "browser":
            d.ellipse(K(a, b, a + size, b + size), fill=(30, 120, 220))
            d.pieslice(K(a, b, a + size, b + size), 200, 340, fill=(60, 200, 150))
            d.ellipse(K(a + 8, b + 8, a + size - 8, b + size - 8), fill=(22, 24, 38))
            d.rounded_rectangle(K(a + 7, my + 17, a + size - 7, my + 20), 2 * k, fill=(120, 180, 255))
        elif n == "mail":
            d.rounded_rectangle(K(a, b + 4, a + size, b + size - 4), 3 * k, fill=(40, 120, 230))
            d.line(K(a + 1, b + 6, a + size / 2, b + 15, a + size - 1, b + 6), fill=(220, 235, 255), width=2 * k)
        elif n == "settings":
            d.text(K(a + size / 2, my), "\uE713", font=font("SegoeIcons.ttf", 22 * k), fill=(200, 205, 215), anchor="mm")
        else:  # Steady: gradient tile with two dot rows, like the app logo
            d.rounded_rectangle(K(a, b, a + size, b + size), 6 * k, fill=lerp(BLUE, VIOLET, 0.5))
            for c in range(3):
                for r in (8, 18):
                    d.ellipse(K(a + 6 + c * 7 - 1.6, b + r - 1.6, a + 6 + c * 7 + 1.6, b + r + 1.6), fill=(255, 255, 255))
            d.rounded_rectangle(K(a + 9, my + 17, a + size - 9, my + 20), 2 * k, fill=(120, 180, 255))
        x += size + gap
    # system tray + clock
    rx = sw - 20
    d.text(K(rx, my - 8), "10:42", font=ui, fill=(240, 242, 250), anchor="rm")
    d.text(K(rx, my + 8), "6/12/2026", font=ui, fill=(240, 242, 250), anchor="rm")
    for j, g in enumerate(["\uE83F", "\uE767", "\uE701"]):
        d.text(K(rx - 86 - j * 26, my), g, font=icons, fill=(235, 238, 245), anchor="mm")
    d.text(K(rx - 172, my), "\uE70E", font=font("SegoeIcons.ttf", 11 * k), fill=(200, 205, 215), anchor="mm")
    return img.resize((sw, sh), Image.LANCZOS)


def screen_with_dots(base: Image.Image) -> Image.Image:
    sw, sh = 1000, 626
    sx, sy = int(W / 2 - sw / 2), int(H * 0.73 - sh / 2)
    # back glow
    base = ImageChops.add(base, glow((W / 2, sy + sh / 2), (40, 60, 190), 620, 120))
    # drop shadow
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle([sx + 10, sy + 40, sx + sw + 10, sy + sh + 60], 40, fill=150)
    shadow = shadow.filter(ImageFilter.GaussianBlur(40))
    base = Image.composite(Image.new("RGB", (W, H), (2, 3, 12)), base, shadow)
    # bezel, then the Windows desktop inside it
    bez = 16
    d = ImageDraw.Draw(base, "RGBA")
    d.rounded_rectangle([sx - bez, sy - bez, sx + sw + bez, sy + sh + bez], 30, fill=(10, 11, 18), outline=(150, 175, 255, 110), width=3)
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, sw - 1, sh - 1], 14, fill=255)
    base.paste(windows_desktop(sw, sh), (sx, sy), mask)
    d = ImageDraw.Draw(base, "RGBA")
    d.ellipse([W / 2 - 4, sy - bez / 2 - 4, W / 2 + 4, sy - bez / 2 + 4], fill=(40, 44, 60))  # webcam
    d.line([(sx + 30, sy - bez + 2), (sx + sw * 0.5, sy - bez + 2)], fill=(220, 230, 255, 150), width=2)
    # Steady overlay: dot field around the edges, shifted down (vehicle accelerating) with ghost trail
    step = 82
    shift = 14
    dots = []
    top, bottom = sy + 40, sy + sh - 48 - 30  # bottom row sits just above the taskbar
    for x in range(sx + 60, sx + sw - 40, step):
        dots += [(x, top), (x, bottom)]
    for y in range(top + step, bottom - step // 2, step):
        dots += [(sx + 44, y), (sx + sw - 44, y)]
    inner = []
    for x in range(sx + 130, sx + sw - 110, step):
        inner += [(x, top + 56), (x, bottom - 56)]
    for (x, y) in dots:
        for g in range(3, 0, -1):
            a = 30 * (4 - g)
            d.ellipse([x - 6, y - 6 - g * 8 + shift, x + 6, y + 6 - g * 8 + shift], fill=(170, 190, 255, a // 2))
        d.ellipse([x - 8, y - 8 + shift, x + 8, y + 8 + shift], fill=(20, 24, 50, 120))
        d.ellipse([x - 7, y - 7 + shift, x + 7, y + 7 + shift], fill=(255, 255, 255, 225))
    for (x, y) in inner:
        d.ellipse([x - 4, y - 4 + shift, x + 4, y + 4 + shift], fill=(255, 255, 255, 110))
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
