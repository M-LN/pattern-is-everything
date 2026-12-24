# Generate per-section Open Graph images (1200x630) into assets/og/.
# Run from the repo root:  python scripts/build-og.py
# Fonts: prefers the site's own self-hosted IBM Plex Sans (auto-converted from
# assets/fonts/*.woff2 via fonttools), then Windows Segoe UI, then DejaVu — so
# output matches the site brand anywhere.
import math
import os
import random
import tempfile
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
BG = (16, 18, 22)
TEXT = (228, 231, 236)
MUTED = (152, 161, 173)
ACCENT = (142, 162, 255)
GREEN = (76, 184, 137)
OCHRE = (226, 172, 78)
PURPLE = (181, 151, 230)

def _woff2_to_ttf(woff2_path):
    try:
        from fontTools.ttLib.woff2 import decompress
    except ImportError:
        return None
    if not os.path.exists(woff2_path):
        return None
    out = os.path.join(tempfile.gettempdir(), 'og-' + os.path.basename(woff2_path) + '.ttf')
    if not os.path.exists(out):
        decompress(woff2_path, out)
    return out


def _resolve(*candidates):
    for c in candidates:
        p = c() if callable(c) else c
        if p and os.path.exists(p):
            return p
    raise SystemExit('No usable font found among: ' + repr(candidates))


SANS = _resolve(lambda: _woff2_to_ttf('assets/fonts/ibm-plex-sans-var.woff2'),
                'C:/Windows/Fonts/segoeui.ttf',
                '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')


def sans(size, weight=400):
    # IBM Plex Sans is a variable font; static fallbacks just ignore the weight.
    f = ImageFont.truetype(SANS, size)
    try:
        f.set_variation_by_axes([weight])
    except (OSError, ValueError):
        pass
    return f


def fade(color, alpha):
    return tuple(int(b + (c - b) * alpha) for c, b in zip(color, BG))


def bell(d, cx, sigma, base, amp, color, width=3):
    pts = []
    for px in range(0, W + 1, 6):
        x = px / W
        y = base - amp * math.exp(-((x - cx) ** 2) / (2 * sigma * sigma))
        pts.append((px, y))
    d.line(pts, fill=color, width=width)


def motif_ml(d):
    bell(d, .30, .10, H * .96, H * .38, fade(ACCENT, .55), 4)
    bell(d, .55, .16, H * .96, H * .30, fade(GREEN, .45), 3)
    bell(d, .74, .22, H * .96, H * .22, fade(OCHRE, .40), 3)


def motif_markets(d):
    rnd = random.Random(7)
    n = 26
    bw = W / (n + 4)
    for i in range(n):
        t = i / (n - 1)
        arc = math.sin(t * math.pi) * .5 + math.sin(t * math.pi * 3) * .2
        mid = H * .90 - arc * H * .32
        o = mid + (rnd.random() - .5) * H * .07
        c = mid + (rnd.random() - .5) * H * .07
        hi = min(o, c) - rnd.random() * H * .05
        lo = max(o, c) + rnd.random() * H * .05
        x = bw * 2 + i * bw
        col = fade(GREEN, .6) if c < o else fade(ACCENT, .6)
        d.line([(x, hi), (x, lo)], fill=col, width=2)
        d.rectangle([x - bw * .28, min(o, c), x + bw * .28, max(o, c) + 2], fill=col)


def motif_essays(d):
    bell(d, .5, .13, H * .98, H * .38, fade(PURPLE, .55), 4)
    rnd = random.Random(21)
    y = H * .78
    pts = []
    for px in range(0, W + 1, 10):
        y += (rnd.random() - .5) * H * .05
        y = max(H * .60, min(H * .95, y))
        pts.append((px, y))
    d.line(pts, fill=fade(ACCENT, .5), width=3)


def motif_cases(d):
    rnd = random.Random(11)
    x0, y0, x1, y1 = W * .08, H * .92, W * .93, H * .68
    for _ in range(40):
        t = rnd.random()
        px = x0 + (x1 - x0) * t
        py = y0 + (y1 - y0) * t + (rnd.random() - .5) * H * .14
        r = 5
        d.ellipse([px - r, py - r, px + r, py + r], fill=fade(OCHRE, .55))
    d.line([(x0, y0), (x1, y1)], fill=fade(ACCENT, .65), width=4)


def motif_sandbox(d):
    for gx in range(0, W + 1, 60):
        d.line([(gx, H * .58), (gx, H)], fill=fade(MUTED, .16), width=1)
    for gy in range(int(H * .58), H + 1, 60):
        d.line([(0, gy), (W, gy)], fill=fade(MUTED, .16), width=1)
    pts = [(px, H * .80 + math.sin(px / W * math.pi * 3) * H * .13) for px in range(0, W + 1, 6)]
    d.line(pts, fill=fade(ACCENT, .6), width=4)
    pts = [(px, H * .81 + math.sin(px / W * math.pi * 3 + 1.8) * H * .09) for px in range(0, W + 1, 6)]
    d.line(pts, fill=fade(GREEN, .5), width=3)


def motif_start(d):
    steps = 5
    for i in range(steps):
        x = W * (.12 + i * .18)
        y = H * (.90 - i * .06)
        r = 13
        col = fade(ACCENT, .7) if i < 2 else fade(MUTED, .5)
        d.ellipse([x - r, y - r, x + r, y + r], outline=col, width=3)
        if i:
            px = W * (.12 + (i - 1) * .18)
            py = H * (.90 - (i - 1) * .06)
            d.line([(px + r + 6, py - (py - y) * (r + 6) / max(1, math.hypot(x - px, y - py))),
                    (x - r - 6, y + (py - y) * (r + 6) / max(1, math.hypot(x - px, y - py)))],
                   fill=fade(MUTED, .4), width=2)


def motif_stats(d):
    # Retention-triangle heatmap fading right + a rising trend line — the
    # analytics dashboard, matching the homepage universe-card preview.
    GOLD = (200, 169, 110)
    rows, cols = 4, 8
    gx, gy = 78, H * .60
    gw, gh = W * .46, H * .30
    cw, ch = gw / cols, gh / rows
    for r in range(rows):
        for m in range(cols - r):
            v = .78 ** m
            col = fade(GOLD, .10 + v * .5)
            d.rectangle([gx + m * cw + 2, gy + r * ch + 2,
                         gx + (m + 1) * cw - 2, gy + (r + 1) * ch - 2], fill=col)
    rnd = random.Random(17)
    x0, x1 = W * .64, W * .96
    y0, y1 = H * .87, H * .62
    pts = []
    for i in range(11):
        t = i / 10
        pts.append((x0 + (x1 - x0) * t,
                    y0 + (y1 - y0) * t + (rnd.random() - .5) * H * .06))
    d.line(pts, fill=fade(GREEN, .65), width=4)
    d.line([(x0 - 10, H * .60), (x0 - 10, H * .90), (W * .97, H * .90)],
           fill=fade(MUTED, .35), width=2)


# Named as on the site: its menu and each page's own heading.
SECTIONS = [
    ('ml',      'Machine learning', '118 topics: math, language models, production, time series', motif_ml),
    ('stats',   'Statistics',       '39 topics: tests, evaluation, analytics, Python',            motif_stats),
    ('markets', 'Markets',          '100 topics: charts, indicators, psychology, risk',           motif_markets),
    ('essays',  'Essays',           '17 short essays on patterns in the world',                   motif_essays),
    ('cases',   'Case studies',     'Four questions put to real public data',                     motif_cases),
    ('sandbox', 'Sandbox',          'Five labs, 46 activities to try things out in',              motif_sandbox),
    ('start',   'Start here',       'A guided path from intuition to working experiments',        motif_start),
]


def build(slug, title, sub, motif):
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)
    motif(d)
    kicker_f = sans(26, 500)
    sub_f = sans(30)
    url_f = sans(26)

    # Shrink the title until the full line fits inside the safe width
    size = 96
    while size > 48:
        title_f = sans(size, 600)
        if d.textlength(title, font=title_f) <= W - 160:
            break
        size -= 4

    x, y = 80, 96
    d.text((x, y), 'PATTERN IS EVERYTHING', font=kicker_f, fill=ACCENT)
    y += 64
    d.text((x, y), title, font=title_f, fill=TEXT)
    y += 44 + size
    d.text((x, y), sub, font=sub_f, fill=MUTED)
    url = 'patterniseverything.com'
    d.text((W - 80 - d.textlength(url, font=url_f), 96), url, font=url_f, fill=MUTED)

    out = f'assets/og/og-{slug}.png'
    img.save(out, optimize=True)
    print(out)


def build_home():
    # Root social preview (assets/social-preview.png): the home page, and any
    # page without a card of its own. The section cards' layout, with the logo.
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)
    bell(d, .30, .11, H * .97, H * .34, fade(ACCENT, .60), 4)
    bell(d, .66, .17, H * .97, H * .26, fade(GREEN, .50), 3)
    rnd = random.Random(9)
    y = H * .82
    pts = []
    for px in range(0, W + 1, 12):
        y += (rnd.random() - .5) * H * .05
        y = max(H * .66, min(H * .94, y))
        pts.append((px, y))
    d.line(pts, fill=fade(MUTED, .45), width=3)

    cx, cy, r = 106, 110, 26
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=ACCENT, width=5)
    d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], fill=ACCENT)
    url_f = sans(26)
    url = 'patterniseverything.com'
    d.text((W - 80 - d.textlength(url, font=url_f), 96), url, font=url_f, fill=MUTED)
    d.text((80, 166), 'Pattern is Everything', font=sans(104, 600), fill=TEXT)
    d.text((80, 312), '257 topics in machine learning, statistics and markets', font=sans(32), fill=MUTED)

    img.save('assets/social-preview.png', optimize=True)
    print('assets/social-preview.png')


if __name__ == '__main__':
    import os
    os.makedirs('assets/og', exist_ok=True)
    for spec in SECTIONS:
        build(*spec)
    build_home()
