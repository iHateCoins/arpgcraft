"""Paint the night sky behind Arcane Research and cut out the coin.
Run: python3 tools/chart.py   (needs Pillow, numpy and opencv)"""
from PIL import Image, ImageDraw
import numpy as np, cv2, math
r = np.random.default_rng(1789); W, H = 780, 1640
def cloud(w, h, base):
    out = np.zeros((h, w), np.float32); amp = 1
    for k in range(6):
        n = base * 2 ** k; out += amp * cv2.resize(r.random((max(2, h * n // w + 2), n + 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); amp *= .55
    return (out - out.min()) / (out.max() - out.min())
a, b, c = cloud(W, H, 2), cloud(W, H, 3), cloud(W, H, 9); y = np.linspace(0, 1, H)[:, None]
veil = np.clip((a - .42) * 2.2, 0, 1) * (.55 + .6 * c)
sky = np.stack([13 + 9 * y + 44 * veil * b, 16 + 5 * y + 34 * veil, 32 - 6 * y + 62 * veil * (1.1 - b * .5)], -1)
sky = np.repeat(sky, 1, 1)
big = Image.new('L', (W * 2, H * 2)); d = ImageDraw.Draw(big)
def ring(cx, cy, rad, w=2, v=60): d.ellipse([2 * (cx - rad), 2 * (cy - rad), 2 * (cx + rad), 2 * (cy + rad)], outline=v, width=w)
for cy, rad in ((330, 330), (1180, 420)):
    for q, v in ((1, 190), (.965, 110), (.66, 125), (.36, 95)): ring(390, cy, rad * q, 2, v)
    for i in range(72):
        t = math.radians(i * 5); l = .94 if i % 6 else .9
        d.line([2 * (390 + rad * l * math.cos(t)), 2 * (cy + rad * l * math.sin(t)), 2 * (390 + rad * .965 * math.cos(t)), 2 * (cy + rad * .965 * math.sin(t))], fill=150, width=2)
    for i in range(6):
        t = math.radians(i * 60 + 30); d.line([2 * 390, 2 * cy, 2 * (390 + rad * .9 * math.cos(t)), 2 * (cy + rad * .9 * math.sin(t))], fill=62, width=2)
    ring(390 + rad * .2, cy - rad * .12, rad * .6, 2, 80)
lines = np.array(big.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255 * (.55 + .7 * c)
sky += lines[..., None] * np.array([214, 168, 98])
glow = np.zeros((H, W), np.float32)
for _ in range(620):
    x, yy = r.integers(2, W - 2), r.integers(2, H - 2); m = r.pareto(2.6) * .16 + .12; m = min(m, 1)
    sky[yy, x] += 190 * m
    if m > .4:
        for k in range(1, int(3 + 5 * m)):
            for dx, dy in ((k, 0), (-k, 0), (0, k), (0, -k)):
                if 0 <= yy + dy < H and 0 <= x + dx < W: sky[yy + dy, x + dx] += 120 * m / (k + 1)
        glow[yy, x] = m
g = cv2.GaussianBlur(glow, (0, 0), 4) * 85; sky += g[..., None] * np.array([110, 140, 210]) * .9
sky += r.normal(0, 1.6, (H, W, 1)); vig = 1 - .35 * np.abs(np.linspace(-1, 1, W))[None, :, None] ** 2.5
Image.fromarray(np.clip(sky * vig, 0, 255).astype(np.uint8)).save('src/images/chart.webp', quality=80, method=6)

# The coin was painted for the first gear sheet and never used. Cut it out and brighten it for small sizes.
sheet = Image.open('src/images/gear.webp').convert('RGB'); q = sheet.width // 4
p = np.array(sheet.crop((q, 3 * q, 2 * q, 4 * q))); hsv = cv2.cvtColor(p, cv2.COLOR_RGB2HSV)
m = cv2.morphologyEx((hsv[..., 1] > 75).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
shape = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
m = cv2.erode(cv2.drawContours(np.zeros_like(m), [shape], -1, 255, -1), np.ones((3, 3), np.uint8))
f = p.astype(np.float32); soft = cv2.GaussianBlur(f, (0, 0), 6); f = np.clip((f + .5 * (f - soft)) * (1.42, 1.38, 1.2) + (14, 8, 0), 0, 255)
x, yy, w, h = cv2.boundingRect(m); e = max(w, h); coin = Image.new('RGBA', (e, e))
coin.paste(Image.fromarray(np.dstack([f, cv2.GaussianBlur(m, (3, 3), 0)]).astype(np.uint8)).crop((x, yy, x + w, yy + h)), ((e - w) // 2, (e - h) // 2))
coin.resize((132, 132), Image.LANCZOS).save('src/images/coin.webp', quality=92, method=6)
