"""Cut each champion's still image into jointed parts for the fight stage.
Run: python3 tools/rigs.py   (needs Pillow, numpy and opencv)
One row per champion. Columns: body with the holes filled, cape, part a, part b."""
from PIL import Image, ImageDraw
import numpy as np, cv2
CELL = 184
RIGS = {
  0: dict(cape=[(0,150),(0,30),(62,14),(76,30),(66,60),(50,84),(46,104),(30,124),(0,124)],
          a=[(121,58),(129,55),(184,44),(184,60),(140,72),(136,79),(130,77),(121,75)],
          b='ellipse 88 40 124 88'),
  1: dict(cape=[(0,184),(0,100),(26,96),(30,112),(24,134),(34,150),(30,172),(0,176)],
          a=[(126,0),(168,0),(168,42),(148,60),(152,72),(150,84),(144,90),(144,184),(135,184),(136,90),(131,82),(133,68),(138,60),(126,42)],
          b=None),
  2: dict(cape=[(0,170),(0,80),(30,84),(52,82),(46,110),(34,136),(10,156)],
          a=[(52,48),(78,50),(92,48),(100,52),(101,62),(94,64),(80,64),(66,69),(53,66)],
          b='arrow'),
  3: dict(cape=[(0,80),(0,28),(50,26),(66,34),(58,42),(30,46),(14,82)],
          a=[(119,60),(128,64),(137,72),(146,84),(152,90),(184,120),(184,128),(168,124),(150,110),(138,108),(133,98),(126,86),(118,80)],
          b=[(60,36),(76,40),(72,56),(62,66),(56,76),(46,88),(44,100),(36,108),(0,128),(0,116),(20,88),(26,78),(36,60),(46,46)]),
  4: dict(cape=[(0,160),(0,70),(24,62),(52,56),(50,74),(36,92),(38,112),(28,134),(12,158)],
          a=[(100,98),(107,92),(112,82),(119,72),(122,62),(130,58),(134,48),(127,40),(128,24),(148,16),(170,20),(184,42),(184,54),(170,72),(150,60),(144,66),(142,76),(130,82),(118,96),(114,110),(102,112),(96,106)],
          b=None),
  5: dict(cape=[(0,70),(0,34),(40,18),(66,14),(70,20),(44,36),(40,50),(16,70)],
          a=[(103,38),(114,36),(140,40),(148,34),(156,24),(164,28),(164,42),(154,52),(140,52),(120,58),(106,54)],
          b=[(0,72),(60,66),(62,60),(74,60),(80,64),(110,60),(162,53),(184,52),(184,63),(166,64),(120,70),(78,76),(66,78),(0,84)]),
}
# Where the body continues behind a part. Anything else a part covered is open air.
BEHIND = {
  0: [[(86,42),(112,44),(119,58),(119,90),(100,94),(84,86)]],
  1: [],
  2: [[(52,46),(100,38),(114,30),(119,58),(122,72),(117,98),(104,86),(92,70),(54,71)]],
  3: [[(112,58),(126,60),(130,74),(120,84),(112,80)], [(56,38),(78,38),(74,58),(56,60)]],
  4: [[(94,84),(118,78),(124,100),(112,114),(94,112)], [(112,58),(125,60),(123,78),(112,80)]],
  5: [[(58,54),(106,52),(108,74),(58,84)], [(96,34),(111,37),(109,55),(96,55)]],
}
PATCH = {
  0: [([(84,42),(113,42),(119,58),(118,72),(84,72)], (122, 86, 54), True), ([(84,72),(118,72),(116,79),(84,79)], (74, 46, 32), True), ([(84,79),(117,79),(113,96),(84,96)], (150, 122, 86), True)],
  2: [([(54,46),(94,44),(94,71),(54,72)], (92, 102, 40), True), ([(94,40),(112,40),(110,57),(96,59)], (176, 118, 78), True), ([(94,59),(122,56),(122,72),(94,72)], (92, 102, 40), True)],
  5: [([(96,34),(111,36),(109,56),(96,56)], (196, 134, 88), True)],
}
sheet = Image.new('RGBA', (CELL * 4, CELL * 6))
for k, rig in RIGS.items():
    im = Image.new('RGBA', (CELL, CELL)); im.paste(Image.open(f'src/images/combat/{k}.webp').convert('RGBA'), (0, 0))
    px = np.array(im); solid = px[..., 3] > 40
    def mask(shape):
        m = Image.new('L', (CELL, CELL)); d = ImageDraw.Draw(m)
        if isinstance(shape, str): d.ellipse([int(n) for n in shape.split()[1:]], fill=255)
        else: d.polygon(shape, fill=255)
        return (np.array(m) > 0) & solid
    parts = {}
    lost = np.zeros_like(solid)
    if rig['b'] == 'arrow':
        m = Image.new('L', (CELL, CELL)); d = ImageDraw.Draw(m)
        d.rectangle([101, 54, 184, 62], fill=255)
        arrow = (np.array(m) > 0) & solid
        # Keep the bow grip that the shaft crosses.
        arrow[:, 156:161] = False
        parts['b'] = arrow
        s = Image.new('L', (CELL, CELL)); d = ImageDraw.Draw(s)
        d.line([(128, 9), (97, 56)], fill=255, width=4); d.line([(97, 62), (136, 117)], fill=255, width=4)
        string = (np.array(s) > 0) & solid
        lost |= string
    elif rig['b']: parts['b'] = mask(rig['b'])
    parts['a'] = mask(rig['a'])
    cape = mask(rig['cape'])
    for m in parts.values(): lost |= m
    # Fill what the parts covered from the cloth and armor around them.
    body = np.zeros((CELL, CELL), np.uint8)
    inner = solid & ~lost
    room = np.zeros_like(solid)
    for shape in BEHIND[k]: room |= mask(shape)
    fill = lost & room
    rgb = px[..., :3].copy()
    painted = cv2.inpaint(rgb[..., ::-1].copy(), (~inner).astype(np.uint8), 4, cv2.INPAINT_TELEA)[..., ::-1]
    base = px.copy(); base[lost | ~solid] = 0
    base[fill, :3] = (painted[fill] * 0.8).astype(np.uint8); base[fill, 3] = 255
    # Cloth, leather and skin the parts used to hide, painted by hand in the art's own colors.
    for shape, color, only in PATCH.get(k, []):
        m = Image.new('L', (CELL, CELL)); ImageDraw.Draw(m).polygon(shape, fill=255)
        m = (np.array(m) > 0) & (fill if only else np.ones_like(fill))
        edge = m & ~cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        ys, xs = np.nonzero(m)
        for y, x in zip(ys, xs):
            grain = (0.86, 1.0, 1.1, 0.94)[(x // 2 * 3 + y // 2 * 5) % 4] * (1.12 - 0.35 * (x - xs.min()) / max(1, np.ptp(xs)))
            base[y, x, :3] = np.clip(np.array(color) * grain, 0, 255); base[y, x, 3] = 255
        rim = edge & (cv2.dilate((base[..., 3] == 0).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0)
        base[rim, :3] = (28, 18, 16)
    base[cape] = 0
    # Drop crumbs of outline left floating beside the body.
    n, lab, stat, _ = cv2.connectedComponentsWithStats((base[..., 3] > 0).astype(np.uint8), connectivity=8)
    for i in range(1, n):
        if stat[i, cv2.CC_STAT_AREA] < 60: base[lab == i] = 0
    cells = [base]
    for m in (cape, parts['a'], parts.get('b', np.zeros_like(solid))):
        c = px.copy(); c[~m] = 0; cells.append(c)
    for i, c in enumerate(cells): sheet.paste(Image.fromarray(c), (i * CELL, k * CELL))
sheet.save('src/images/combat/rigs.webp', lossless=True, method=6)
print(sheet.size)
