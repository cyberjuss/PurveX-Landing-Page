#!/usr/bin/env python3
"""Generate the academy lesson-banner motif art.

A cohesive set of dark, on-brand vector motifs (network, lock, radar, hex, tree,
waveform, bars, terminal, circuit) drawn in the house palette: near-black base
with a violet wash, a faint dot grid, corner glows, and a glowing line motif
held to the right so the lesson title stays clean on the lower left. Each is
written to public/academy-img/banners/motif-<name>.png and wired per entry in
src/lib/academy-lesson-meta.ts (ENTRY_BANNER). A section's own licensed hero
photo overrides the motif.

Run from the frontend/ directory:  python scripts/generate-banner-motifs.py
Requires Pillow (PIL). No numpy: the smooth base is built small and upscaled.
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

S = 2
W, H = 1400, 392
WS, HS = W * S, H * S
ACC = (150, 132, 255)   # motif stroke
HI = (205, 200, 255)    # highlight
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "academy-img", "banners")


def mix(a, b, t):
    t = max(0, min(1, t))
    return tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(3))


def base():
    bw, bh = 200, 56
    small = Image.new("RGB", (bw, bh))
    px = small.load()
    surface, accent = (10, 10, 18), (150, 135, 255)
    for y in range(bh):
        for x in range(bw):
            tx, ty = x / (bw - 1), y / (bh - 1)
            p = (tx + ty) / 2
            t = 0.14 * (1 - p) + 0.05 * p
            t += max(0, 1 - math.hypot(tx / 1.3, ty / 1.3)) * 0.22
            t += max(0, 1 - math.hypot((1 - tx) / 0.9, (1 - ty) / 1.3)) * 0.16
            t += max(0, 1 - math.hypot((tx - 0.84) / 0.7, (ty - 0.45) / 1.5)) * 0.12
            px[x, y] = mix(surface, accent, t)
    im = small.resize((WS, HS), Image.BICUBIC)
    dr = ImageDraw.Draw(im)
    dotc = mix(surface, accent, 0.22)
    g = 20 * S
    for gy in range(0, HS, g):
        for gx in range(0, WS, g):
            dr.ellipse([gx - S, gy - S, gx + S, gy + S], fill=dotc)
    return im


def layer():
    return Image.new("RGBA", (WS, HS), (0, 0, 0, 0))


def finish(mot, name):
    b = base().convert("RGBA")
    glow = mot.filter(ImageFilter.GaussianBlur(9 * S))
    for _ in range(2):
        b = Image.alpha_composite(b, glow)
    b = Image.alpha_composite(b, mot).convert("RGB").resize((W, H), Image.LANCZOS)
    b.save(os.path.join(OUT, name + ".png"), optimize=True)
    print("wrote", name)


def R(a, b):
    return random.uniform(a, b)


def m_network():
    random.seed(7)
    L = layer()
    d = ImageDraw.Draw(L)
    pts = [(R(0.42, 0.96) * WS, R(0.10, 0.88) * HS) for _ in range(15)]
    for i, (x1, y1) in enumerate(pts):
        for j, (x2, y2) in enumerate(pts):
            if j <= i:
                continue
            if math.hypot(x1 - x2, y1 - y2) < 0.2 * WS:
                d.line([x1, y1, x2, y2], fill=(*ACC, 80), width=S)
    for i, (x, y) in enumerate(pts):
        r = (10 if i % 4 == 0 else 6) * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=((*HI, 255) if i % 4 == 0 else (*ACC, 200)))
    return L


def m_lock():
    L = layer()
    d = ImageDraw.Draw(L)
    cx, cy = 0.72 * WS, 0.54 * HS
    bw, bh = 0.2 * WS, 0.26 * HS
    d.rounded_rectangle([cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2], radius=12 * S, outline=(*ACC, 230), width=3 * S)
    sr = bw * 0.42
    d.arc([cx - sr, cy - bh / 2 - sr * 1.1, cx + sr, cy - bh / 2 + sr * 0.9], 180, 360, fill=(*ACC, 230), width=3 * S)
    d.ellipse([cx - 7 * S, cy - 12 * S, cx + 7 * S, cy + 2 * S], fill=(*HI, 255))
    d.polygon([(cx - 4 * S, cy - 2 * S), (cx + 4 * S, cy - 2 * S), (cx + 8 * S, cy + 20 * S), (cx - 8 * S, cy + 20 * S)], fill=(*HI, 255))
    for i in range(7):
        x = 0.40 * WS + i * 0.028 * WS
        y = cy - 0.02 * HS + (i % 3 - 1) * 10 * S
        d.rectangle([x, y, x + 6 * S, y + 6 * S], fill=(*ACC, 120 + i * 15))
    return L


def m_radar():
    L = layer()
    d = ImageDraw.Draw(L)
    cx, cy = 0.74 * WS, 0.5 * HS
    for rr in (0.09, 0.16, 0.23, 0.30):
        R0 = rr * WS
        d.ellipse([cx - R0, cy - R0, cx + R0, cy + R0], outline=(*ACC, 150), width=max(1, S))
    d.line([cx - 0.30 * WS, cy, cx + 0.30 * WS, cy], fill=(*ACC, 90), width=S)
    d.line([cx, cy - 0.30 * WS, cx, cy + 0.30 * WS], fill=(*ACC, 90), width=S)
    w = Image.new("RGBA", (WS, HS), (0, 0, 0, 0))
    ImageDraw.Draw(w).pieslice([cx - 0.30 * WS, cy - 0.30 * WS, cx + 0.30 * WS, cy + 0.30 * WS], -50, 0, fill=(*ACC, 70))
    L = Image.alpha_composite(L, w)
    d = ImageDraw.Draw(L)
    for bx, by in [(0.2, -0.12), (0.26, 0.08), (-0.14, 0.18), (0.08, -0.2)]:
        x, y = cx + bx * WS, cy + by * WS
        d.ellipse([x - 5 * S, y - 5 * S, x + 5 * S, y + 5 * S], fill=(*HI, 255))
    return L


def m_hex():
    L = layer()
    d = ImageDraw.Draw(L)
    r = 0.058 * WS
    dx, dy = r * math.sqrt(3), r * 1.5
    for row in range(-1, 7):
        for col in range(0, 9):
            x = 0.46 * WS + col * dx + (dx / 2 if row % 2 else 0)
            y = 0.06 * HS + row * dy
            if x < 0.42 * WS or x > 0.99 * WS or y < 0 or y > HS:
                continue
            pts = [(x + r * math.cos(math.radians(60 * k - 90)), y + r * math.sin(math.radians(60 * k - 90))) for k in range(6)]
            br = (row + col) % 5 == 0
            d.polygon(pts, outline=(*(HI if br else ACC), 200 if br else 120), width=S)
    return L


def m_tree():
    L = layer()
    d = ImageDraw.Draw(L)
    root = (0.5 * WS, 0.5 * HS)

    def node(p, r, c):
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=c)

    lvl1 = [(0.68 * WS, 0.22 * HS), (0.68 * WS, 0.5 * HS), (0.68 * WS, 0.78 * HS)]
    for p in lvl1:
        d.line([root[0], root[1], p[0], p[1]], fill=(*ACC, 110), width=S)
    lvl2 = []
    for p in lvl1:
        for k in (-1, 1):
            q = (0.88 * WS, p[1] + k * 0.1 * HS)
            d.line([p[0], p[1], q[0], q[1]], fill=(*ACC, 90), width=S)
            lvl2.append(q)
    node(root, 12 * S, (*HI, 255))
    for p in lvl1:
        node(p, 8 * S, (*ACC, 220))
    for p in lvl2:
        node(p, 5 * S, (*ACC, 170))
    return L


def m_waveform():
    L = layer()
    d = ImageDraw.Draw(L)
    random.seed(3)
    x0, x1 = 0.42 * WS, 0.97 * WS
    by = 0.62 * HS
    n = 46
    step = (x1 - x0) / n
    pts = []
    v = 0
    for i in range(n + 1):
        v = max(-1, min(1, v + R(-0.6, 0.6)))
        pts.append((x0 + i * step, by - v * 0.3 * HS))
    d.line(pts, fill=(*ACC, 200), width=2 * S, joint="curve")
    for i in (12, 30):
        d.ellipse([pts[i][0] - 5 * S, pts[i][1] - 5 * S, pts[i][0] + 5 * S, pts[i][1] + 5 * S], fill=(*HI, 255))
    d.line([x0, by, x1, by], fill=(*ACC, 70), width=S)
    return L


def m_bars():
    L = layer()
    d = ImageDraw.Draw(L)
    random.seed(9)
    x0, x1 = 0.44 * WS, 0.96 * WS
    n = 16
    gap = (x1 - x0) / n
    bw = gap * 0.55
    by = 0.82 * HS
    for i in range(n):
        h = R(0.1, 0.52) * HS
        x = x0 + i * gap
        hot = h > 0.4 * HS
        d.rectangle([x, by - h, x + bw, by], fill=(*(HI if hot else ACC), 220 if hot else 150))
    d.line([x0 - 6 * S, by, x1, by], fill=(*ACC, 120), width=S)
    return L


def m_terminal():
    L = layer()
    d = ImageDraw.Draw(L)
    random.seed(5)
    x0 = 0.46 * WS
    y = 0.2 * HS
    lh = 0.1 * HS
    for i in range(6):
        w = R(0.12, 0.42) * WS
        xx = x0 + (0.03 * WS if i % 3 else 0)
        d.line([x0 - 0.03 * WS, y + 4 * S, x0 - 0.01 * WS, y + lh * 0.3], fill=(*HI, 220), width=2 * S)
        d.rounded_rectangle([xx, y, xx + w, y + lh * 0.45], radius=5 * S, fill=(*ACC, 150 if i % 2 else 190))
        y += lh
    return L


def m_circuit():
    L = layer()
    d = ImageDraw.Draw(L)
    random.seed(11)
    for _ in range(9):
        x, y = R(0.44, 0.9) * WS, R(0.1, 0.9) * HS
        path = [(x, y)]
        for _ in range(3):
            if random.random() < 0.5:
                x += R(0.04, 0.14) * WS
            else:
                y += R(-0.18, 0.18) * HS
            path.append((x, y))
        d.line(path, fill=(*ACC, 110), width=S)
        d.ellipse([path[-1][0] - 4 * S, path[-1][1] - 4 * S, path[-1][0] + 4 * S, path[-1][1] + 4 * S], fill=(*ACC, 180))
    for cx, cy in [(0.6, 0.35), (0.8, 0.62)]:
        x, y = cx * WS, cy * HS
        w, h = 0.09 * WS, 0.12 * HS
        d.rectangle([x, y, x + w, y + h], outline=(*HI, 220), width=2 * S)
        for k in range(4):
            d.line([x - 6 * S, y + (k + 1) * h / 5, x, y + (k + 1) * h / 5], fill=(*ACC, 160), width=S)
    return L


MOTIFS = {
    "network": m_network, "lock": m_lock, "radar": m_radar, "hex": m_hex,
    "tree": m_tree, "waveform": m_waveform, "bars": m_bars,
    "terminal": m_terminal, "circuit": m_circuit,
}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, fn in MOTIFS.items():
        finish(fn(), "motif-" + name)
    print("done")
