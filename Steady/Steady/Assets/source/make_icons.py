"""Render the Steady logo (see steady_logo.svg) to the PNG/ICO files in Assets/.

Run from anywhere:  python make_icons.py   (needs Pillow)
"""
from pathlib import Path
from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parent.parent
SS = 8  # supersampling factor

OUTER = [(20, 20), (80, 20), (20, 50), (80, 50), (20, 80), (80, 80)]
INNER = [(35, 35), (65, 35), (35, 65), (65, 65)]

THEMES = {
    "on":  {"tile": ((0x3D, 0x6B, 0xFF), (0x6A, 0x3D, 0xF0)), "dot": (255, 255, 255)},
    "off": {"tile": ((0x6E, 0x73, 0x80), (0x5A, 0x5E, 0x6A)), "dot": (0xD4, 0xD7, 0xDE)},
}


def render(size: int, theme: str) -> Image.Image:
    t = THEMES[theme]
    small = size <= 24  # thicker dots so they survive the tray size
    margin = round(size * 0.03)
    n = (size - 2 * margin) * SS
    k = n / 100

    # diagonal gradient tile
    (r1, g1, b1), (r2, g2, b2) = t["tile"]
    grad = Image.new("RGB", (n, n))
    px = grad.load()
    for y in range(n):
        for x in range(n):
            f = (x + y) / (2 * n - 2)
            px[x, y] = (round(r1 + (r2 - r1) * f), round(g1 + (g2 - g1) * f), round(b1 + (b2 - b1) * f))
    mask = Image.new("L", (n, n))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, n - 1, n - 1), radius=23 * k, fill=255)
    img = Image.new("RGBA", (n, n))
    img.paste(grad, mask=mask)

    dots = Image.new("RGBA", (n, n))
    d = ImageDraw.Draw(dots)
    for pts, r, alpha in ((OUTER, 7, 255), (INNER, 5, 184)):
        if small:
            r *= 1.15
            alpha = max(alpha, 220)
        for cx, cy in pts:
            d.ellipse(((cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k), fill=(*t["dot"], alpha))
    img = Image.alpha_composite(img, dots).resize((size - 2 * margin,) * 2, Image.LANCZOS)

    out = Image.new("RGBA", (size, size))
    out.paste(img, (margin, margin))
    return out


def save_ico(path: Path, theme: str) -> None:
    sizes = [16, 20, 24, 32, 48, 64, 128, 256]
    frames = [render(s, theme) for s in sizes]
    frames[-1].save(path, format="ICO", sizes=[(s, s) for s in sizes], append_images=frames[:-1])


if __name__ == "__main__":
    logo = render(256, "on")
    logo.save(ASSETS / "steady_logo.png")
    logo.save(ASSETS / "active_256.png")
    save_ico(ASSETS / "steady.ico", "on")
    save_ico(ASSETS / "steady_off.ico", "off")
    print("written to", ASSETS)
