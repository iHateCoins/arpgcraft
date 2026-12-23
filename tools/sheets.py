"""Cut the painted sheets in art-source/ into transparent atlases for the game.
Run: python3 tools/sheets.py   (needs Pillow, numpy and opencv)"""
from PIL import Image
import numpy as np, cv2, glob

def cut(name, cols, rows, hollow=(), xs=None, ys=None):
    """`hollow` lists cells with a real gap inside. `xs` and `ys` give cell edges when items touch."""
    rgb = np.array(Image.open(glob.glob(f'art-source/?-{name}.webp')[0]).convert('RGB'))
    top = rgb.max(2); dark = (top < 10).astype(np.uint8); H, W = top.shape
    n, lab, stat, mid = cv2.connectedComponentsWithStats(dark, connectivity=4)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    back = np.isin(lab, edge[edge > 0])
    # Black can creep into dark cloth through a thin seam. Keep only the broad background.
    broad = cv2.morphologyEx(back.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    broad[:9] |= back[:9]; broad[-9:] |= back[-9:]
    back &= cv2.dilate(broad, np.ones((9, 9), np.uint8)) > 0
    for i in range(1, n):
        if stat[i, 4] > 350 and i not in edge and int(mid[i][1] * rows / H) * cols + int(mid[i][0] * cols / W) in hollow: back |= lab == i
    near = cv2.dilate(back.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    alpha = np.where(back, 0, np.where(near, np.clip(top.astype(float) / 70, 0, 1), 1))
    out = np.dstack([np.where(near[..., None] & ~back[..., None], np.clip(rgb / np.maximum(alpha, .25)[..., None], 0, 255), rgb), alpha * 255]).astype(np.uint8)
    if xs:
        cells = []
        for y0, y1 in zip(ys, ys[1:]):
            for x0, x1 in zip(xs, xs[1:]):
                part = Image.fromarray(out[y0:y1, x0:x1]); box = part.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox()
                if not box or box[2] - box[0] < 100: cells.append(None); continue
                part = part.crop(box); side = max(part.size); sq = Image.new('RGBA', (side, side)); sq.paste(part, ((side - part.width) // 2, (side - part.height) // 2)); cells.append(sq)
        return cells
    body = cv2.dilate((alpha > .3).astype(np.uint8), np.ones((9, 9), np.uint8))
    n, lab, stat, mid = cv2.connectedComponentsWithStats(body)
    cells = []
    for r in range(rows):
        for c in range(cols):
            own = [i for i in range(1, n) if stat[i, 4] > 300 and int(mid[i][0] * cols / W) == c and int(mid[i][1] * rows / H) == r]
            if not own: cells.append(None); continue
            keep = np.isin(lab, own); ys, xs = np.nonzero(keep & (alpha > .3))
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            img = out[y0:y1, x0:x1].copy(); img[~keep[y0:y1, x0:x1]] = 0
            s = int(max(img.shape[:2]) * 1.05); sq = Image.new('RGBA', (s, s)); sq.paste(Image.fromarray(img), ((s - img.shape[1]) // 2, (s - img.shape[0]) // 2)); cells.append(sq)
    return cells

def tint(img, hue, reds, sat=1.0, light=1.0):
    """Recolor only the gems (reds) or the wood and leather, never the metal."""
    a = np.array(img); hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV).astype(float); h, s, v = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    if reds: m = ((h < 22) | (h > 340)) & (s > .62) & (v > .12)
    else: m = ((h < 27) | (h > 350)) & (s > .3)
    k = cv2.GaussianBlur(m.astype(np.float32), (3, 3), 0)[..., None]
    if hue is not None: hsv[..., 0] = (hue + np.where(h > 180, h - 360, h) * .5) % 360 / 2
    hsv[..., 1] = np.clip(hsv[..., 1] * sat, 0, 255); hsv[..., 2] = np.clip(hsv[..., 2] * light, 0, 255)
    new = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)
    a[..., :3] = (a[..., :3] * (1 - k) + new * k).astype(np.uint8); return Image.fromarray(a)

def atlas(cells, cols, size, path, quality=86):
    rows = -(-len(cells) // cols); sheet = Image.new('RGBA', (cols * size, rows * size))
    for i, c in enumerate(cells):
        if c: sheet.paste(c.resize((size, size), Image.LANCZOS), (i % cols * size, i // cols * size))
    sheet.save(path, quality=quality, method=6, alpha_quality=90); print(path, sheet.size)

atlas(cut('skills', 4, 4, xs=[0, 317, 625, 933, 1254], ys=[0, 318, 621, 925, 1254]), 4, 176, 'src/images/skills.webp')
atlas(cut('supports', 4, 3), 4, 128, 'src/images/supports.webp')
atlas(cut('materials', 3, 2), 3, 176, 'src/images/materials.webp')
for look in ('veteran', 'royal'):
    w = cut(look + '-weapons', 4, 3, hollow=(6, 7, 10)); a = cut(look + '-armor', 4, 3); red = look == 'royal'
    cloth = dict(hue=None, sat=.12, light=.62) if not red else dict(hue=None, sat=.18, light=1.9)
    def tint_all(img):
        p = np.array(img).astype(float); g = p[..., :3].mean(2, keepdims=True)
        p[..., :3] = np.clip((p[..., :3] * .55 + g * .45) * (.86, .95, 1.08), 0, 255); return Image.fromarray(p.astype(np.uint8))
    paint = dict(Life=dict(hue=None, sat=.12, light=1.35) if red else None, Precision=dict(hue=42, sat=1, light=1.35), Resolve=dict(hue=128, sat=.95, light=1.05),
                 Haste=dict(hue=198, sat=1, light=1.15), Fire=None if red else dict(hue=2, sat=1.35, light=1.15))
    one = lambda img, k: tint(img, reds=red, **paint[k]) if paint[k] else img
    cells = w[:9] + a[:8] + [a[8], tint_all(a[8]), a[9], tint(a[9], reds=False, **cloth)] + [a[10], tint_all(a[10]), a[11], tint(a[11], reds=False, **cloth)]
    cells += [one(w[9], k) for k in ('Life', 'Resolve', 'Haste', 'Fire')] + [one(w[10], k) for k in ('Precision', 'Fire', 'Life', 'Haste')] + [one(w[11], k) for k in ('Life', 'Resolve', 'Fire', 'Precision')]
    atlas(cells, 7, 208, f'src/images/{look}.webp')
