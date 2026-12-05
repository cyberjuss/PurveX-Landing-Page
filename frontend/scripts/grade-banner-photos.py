#!/usr/bin/env python3
"""Grade the academy lesson-banner hero photos into one house tone.

Four licensed source photos (optics, racks, switches, code) arrive in four
different colour temperatures. Left raw they clash, which is the thing the
banners kept getting dinged for. This grades them to a single dark-violet
duotone so every hero reads as one set: a focal crop to the banner ratio, a
luminance duotone (near-black violet in the shadows, soft violet in the
highlights) mixed back with a desaturated trace of the original so it still
reads as a photograph, a gentle S-curve, and a vignette. Output is written to
public/academy-img/heroes/<name>.jpg and wired per entry in
academy-lesson-meta.ts.

Sources live in scripts/hero-sources/ (not committed; see URLs below). Run from
the frontend/ directory:  python scripts/grade-banner-photos.py
Requires Pillow (PIL).

Source photos and licences:
  optics.jpg   = public/academy-img/fiber-optic.jpg  (INESC TEC, CC BY 3.0)
  racks.jpg    = public/academy-img/server-racks.jpg (CC BY 4.0)
  switches.jpg = commons "Network switches arranged in a server rack..."
                 by Shixart1985, CC BY 2.0  (attribution required)
  code.jpg     = commons "CSS code on a screen (Unsplash)" CC0 (no attribution)
"""
import os
from PIL import Image, ImageEnhance

W, H = 1600, 448
SRC = os.path.join(os.path.dirname(__file__), "hero-sources")
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "academy-img", "heroes")

SHADOW = (14, 12, 26)      # near-black violet
HIGH = (156, 146, 214)     # soft violet
KEEP = 0.26                # how much desaturated original to mix back
VIGNETTE = 0.34            # corner darkening strength

# source file -> (output name, vertical focal point 0..1, brightness trim).
# The first four are the original heroes; the rest widen the library so every
# banner in a week can be a different photo. All are graded to the one tone, so
# a bright source (an aisle, a patch panel) still lands dark and on-brand.
JOBS = {
    "optics.jpg":   ("optics",   0.46, 1.00),
    "racks.jpg":    ("racks",    0.52, 0.98),
    "switches.jpg": ("switches", 0.48, 1.04),
    "code.jpg":     ("code",     0.42, 1.00),
    "keyboard.jpg": ("keyboard", 0.50, 1.08),
    "keys.jpg":     ("keys",     0.55, 1.14),
    "aisle.jpg":    ("aisle",    0.50, 0.90),
    "platter.jpg":  ("platter",  0.50, 1.00),
    "code2.jpg":    ("code2",    0.42, 1.00),
    "die.jpg":      ("die",      0.50, 1.00),
    "blades.jpg":   ("blades",   0.46, 1.05),
    "chassis.jpg":  ("chassis",  0.50, 1.00),
    "patch.jpg":    ("patch",    0.50, 0.95),
    "rack2.jpg":    ("rack2",    0.50, 1.00),
    "patch2.jpg":   ("patch2",   0.50, 1.00),
    "rear.jpg":     ("rear",     0.50, 1.08),
}


def crop_fill(im, focal_y):
    """Scale to cover W x H, then crop to the banner ratio around focal_y."""
    s = max(W / im.width, H / im.height)
    nw, nh = round(im.width * s), round(im.height * s)
    im = im.resize((nw, nh), Image.LANCZOS)
    left = (nw - W) // 2
    top = int((nh - H) * focal_y)
    top = max(0, min(nh - H, top))
    return im.crop((left, top, left + W, top + H))


def duotone(im):
    lum = im.convert("L")
    gray = ImageEnhance.Contrast(lum).enhance(1.12)  # gentle S-curve
    px_l = gray.load()
    des = ImageEnhance.Color(im).enhance(0.35).load()  # desaturated original
    out = Image.new("RGB", (W, H))
    po = out.load()
    for y in range(H):
        for x in range(W):
            t = px_l[x, y] / 255
            d = (
                round(SHADOW[0] + (HIGH[0] - SHADOW[0]) * t),
                round(SHADOW[1] + (HIGH[1] - SHADOW[1]) * t),
                round(SHADOW[2] + (HIGH[2] - SHADOW[2]) * t),
            )
            o = des[x, y]
            po[x, y] = (
                round(d[0] * (1 - KEEP) + o[0] * KEEP),
                round(d[1] * (1 - KEEP) + o[1] * KEEP),
                round(d[2] * (1 - KEEP) + o[2] * KEEP),
            )
    return out


def vignette(im):
    px = im.load()
    cx, cy = W / 2, H / 2
    maxd = (cx ** 2 + cy ** 2) ** 0.5
    for y in range(H):
        for x in range(W):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / maxd
            f = 1 - VIGNETTE * (d ** 2)
            r, g, b = px[x, y]
            px[x, y] = (round(r * f), round(g * f), round(b * f))
    return im


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for src, (name, fy, br) in JOBS.items():
        im = Image.open(os.path.join(SRC, src)).convert("RGB")
        im = crop_fill(im, fy)
        im = duotone(im)
        if br != 1.0:
            im = ImageEnhance.Brightness(im).enhance(br)
        im = vignette(im)
        path = os.path.join(OUT, name + ".jpg")
        im.save(path, quality=82, optimize=True, progressive=True)
        print("wrote", name, os.path.getsize(path) // 1024, "KB")
    print("done")
