"""Planche d'autocollants 2048 (alpha) + src/level/decals.js (rectangles)."""
import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
S = 2048; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); R = {}
I = '/usr/share/fonts/opentype/inter/'; F = lambda n, s: ImageFont.truetype(I + n + '.otf', s)
OS, ORG, ICE, INK = (226, 221, 210, 255), (214, 74, 34, 255), (150, 205, 218, 255), (30, 31, 33, 255)
def put(name, tile, x, y, wear=.5): 
    a = np.asarray(tile).astype(np.float32); h, w = a.shape[:2]; r = np.random.default_rng(len(R) + 3)
    n = sum(np.asarray(Image.fromarray((r.random((max(2, h // k), max(2, w // k))) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255 * k ** .35 for k in (2, 6, 18, 50)) / sum(k ** .35 for k in (2, 6, 18, 50))
    n = (n - n.mean()) / n.std(); a[..., 3] *= 1 - np.clip((n - 1.15) * 2.4, 0, 1) * wear; a[..., :3] *= (1 + n * .035)[..., None]
    im.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'), (x, y)); R[name] = [x, y, w, h]
def text(s, font, col, w, h, sub=None, stencil=False, bg=None):
    t = Image.new('RGBA', (w, h), bg or (*col[:3], 0)); d = ImageDraw.Draw(t); size = h
    while True:
        f = F(font, size); b = d.textbbox((0, 0), s, font=f)
        if b[2] - b[0] <= w - 12 and b[3] - b[1] <= (h * (.66 if sub else .92)) - 6: break
        size -= 2
    y0 = 4 if sub else (h - b[3] + b[1]) // 2
    d.text(((6 if sub else (w - b[2] + b[0]) // 2) - b[0], y0 - b[1]), s, font=f, fill=col)
    if sub: d.text((8, h * .74), sub, font=F('Inter-SemiBold', int(h * .17)), fill=col)
    if stencil:
        a = np.asarray(t).copy(); cx = w // 2; a[:, cx - w // 28:cx + w // 28, 3] = 0; t = Image.fromarray(a, 'RGBA')
    return t
for i in range(10): put(f'n{i}', text(str(i), 'Inter-Black', OS, 160, 224, stencil=True), i * 168, 0)
put('n7o', text('7', 'Inter-Black', OS, 320, 224), 1700, 0)
def logo(sz, col):
    k = 4; t = Image.new('RGBA', (sz * k, sz * k), (*col[:3], 0)); d = ImageDraw.Draw(t); c = sz * k / 2; L = sz * k
    d.arc((L * .04, L * .04, L * .96, L * .96), -60, 262, fill=col, width=int(L * .07))
    d.arc((L * .2, L * .2, L * .8, L * .8), 0, 360, fill=col, width=int(L * .018))
    for a in range(0, 360, 30):
        x, y = math.sin(math.radians(a)), -math.cos(math.radians(a)); d.line((c + x * L * .33, c + y * L * .33, c + x * L * .385, c + y * L * .385), fill=col, width=int(L * .02))
    x, y = math.sin(math.radians(-30)), -math.cos(math.radians(-30)); d.line((c, c, c + x * L * .27, c + y * L * .27), fill=col, width=int(L * .04)); d.line((c, c, c, c - L * .17), fill=col, width=int(L * .055)); d.ellipse((c - L * .045, c - L * .045, c + L * .045, c + L * .045), fill=col)
    return t.resize((sz, sz), Image.LANCZOS)
put('logo', logo(480, OS), 0, 240); put('logoInk', logo(240, INK), 490, 240)
y = 240; x = 740
def T(n, s, sub=None, w=640, h=150, col=OS):
    global x, y
    put(n, text(s, 'Inter-ExtraBold', col, w, h, sub), x, y); x += w + 8
    if x + w > S: x = 740; y += h + 8
T('institut', 'INSTITUT LÉTÉ', None); T('noyau', 'NOYAU', 'ACCÈS NIVEAU 5 — PERSONNEL HABILITÉ')
T('labyrinthe', 'LABYRINTHE', 'BÂTIMENT D’ÉPREUVE B'); T('hangar', 'HANGAR 7', 'NACELLES — LANCEMENT')
T('quai', 'QUAI SUD', 'FRET — DÉCHARGEMENT'); T('barrage', 'BARRAGE', 'ALIMENTATION 40 MW')
x, y = 0, 740
def G(n, tile, wear=.5):
    global x, y
    if x + tile.width > S: x = 0; y += 264
    put(n, tile, x, y, wear); x += tile.width + 8
def tri(kind):
    k = 3; z = 256 * k; t = Image.new('RGBA', (z, z), (*ORG[:3], 0)); d = ImageDraw.Draw(t)
    P = [(z * .5, z * .06), (z * .97, z * .9), (z * .03, z * .9)]; d.polygon(P, fill=INK); c = (z * .5, z * .62); d.polygon([(c[0] + (p[0] - c[0]) * .86, c[1] + (p[1] - c[1]) * .86) for p in P], fill=ORG)
    if kind == 'volt': d.polygon([(z * .55, z * .3), (z * .38, z * .62), (z * .49, z * .62), (z * .43, z * .84), (z * .62, z * .54), (z * .51, z * .54)], fill=INK)
    else:
        d.arc((z * .33, z * .42, z * .67, z * .76), -50, 250, fill=INK, width=int(z * .045)); d.line((c[0], z * .59, c[0], z * .49), fill=INK, width=int(z * .035)); d.line((c[0], z * .59, z * .42, z * .59), fill=INK, width=int(z * .035)); d.polygon([(z * .30, z * .56), (z * .42, z * .56), (z * .36, z * .47)], fill=INK)
    return t.resize((256, 256), Image.LANCZOS)
G('volt', tri('volt'), .25); G('temps', tri('t'), .25)
t = Image.new('RGBA', (256, 256), (186, 42, 26, 255)); d = ImageDraw.Draw(t); d.rectangle((10, 10, 245, 245), outline=OS, width=6); d.rounded_rectangle((96, 84, 150, 226), 22, fill=OS); d.rectangle((112, 60, 134, 90), fill=OS); d.line((122, 62, 184, 62, 196, 130), fill=OS, width=10); G('extincteur', t, .2)
t = Image.new('RGBA', (256, 256), (*OS[:3], 0)); d = ImageDraw.Draw(t); d.polygon([(128, 14), (236, 128), (166, 128), (166, 242), (90, 242), (90, 128), (20, 128)], fill=OS); G('fleche', t, .7)
t = Image.new('RGBA', (400, 200), (24, 92, 66, 255)); d = ImageDraw.Draw(t); d.rectangle((8, 8, 391, 191), outline=OS, width=5); d.text((34, 56), 'SORTIE', font=F('Inter-ExtraBold', 70), fill=OS); d.polygon([(330, 60), (376, 100), (330, 140)], fill=OS); G('sortie', t, .15)
t = Image.new('RGBA', (360, 240), OS); d = ImageDraw.Draw(t); d.rectangle((0, 0, 360, 74), fill=ORG); d.text((18, 14), 'DANGER', font=F('Inter-Black', 44), fill=OS)
for i, s in enumerate(['Zone de rémanence.', 'N’adressez pas la parole', 'à votre double.', 'Signalez toute avance.']): d.text((18, 88 + i * 35), s, font=F('Inter-SemiBold', 25), fill=INK)
G('danger', t, .25)
t = Image.new('RGBA', (256, 256), (*OS[:3], 0)); d = ImageDraw.Draw(t)
for i in range(5): d.rectangle((8, 10 + i * 52, 248, 36 + i * 52), fill=OS)
G('zebra', t, .9)
# bandes de danger
def band(w, h, a, b):
    t = Image.new('RGBA', (w, h), a); d = ImageDraw.Draw(t); p = h * 2
    for i in range(-2, w // p + 2): d.polygon([(i * p, h), (i * p + h, 0), (i * p + h * 2, 0), (i * p + h, h)], fill=b)
    return t
x, y = 0, 1270
put('bande', band(1024, 96, ORG, INK), 0, 1270, .8); put('ligne', Image.new('RGBA', (1000, 60), OS), 1036, 1270, 1.0)
# salissures : lierre, brûlure, coulure de rouille, fissures, taches
rnd = random.Random(4)
def ivy(w, h, n, down=True):
    t = Image.new('RGBA', (w * 2, h * 2), (52, 60, 34, 0)); d = ImageDraw.Draw(t); pts = []
    for s in range(26):
        px, py = rnd.uniform(.05, .95) * w * 2, 0; L = rnd.betavariate(2, 2) * h * 2
        while py < L:
            nx, ny = px + rnd.gauss(0, 12), py + rnd.uniform(8, 20); d.line((px, py, nx, ny), fill=(70, 58, 40, 255), width=4); px, py = nx, ny; pts.append((px, py))
    for _ in range(n):
        px, py = rnd.choice(pts); px += rnd.gauss(0, 20); py += rnd.gauss(0, 12); r = rnd.uniform(9, 21); a0 = math.pi / 2 + rnd.gauss(0, .7); g = rnd.uniform(.55, 1.25)
        P = [(px + math.cos(a0 + q) * r * m, py + math.sin(a0 + q) * r * m) for q, m in ((0, 1.25), (.45, .62), (.95, 1.0), (1.6, .55), (2.4, .85), (math.pi, .35), (-2.4, .85), (-1.6, .55), (-.95, 1.0), (-.45, .62))]
        c = (int(58 * g), int(72 * g), int(34 * g), 255); d.polygon(P, fill=c); d.line((px, py, *P[0]), fill=(int(96 * g), int(108 * g), int(62 * g), 255), width=2)
    return t.resize((w, h), Image.LANCZOS)
put('lierre', ivy(512, 640, 4200), 0, 1380, 0)
def field(w, h, seed, sx=1, sy=1):
    r = np.random.default_rng(seed); o = np.zeros((h, w), np.float32)
    for k in (4, 9, 20, 45, 100): o += np.asarray(Image.fromarray((r.random((max(2, int(h / k / sy) + 2), max(2, int(w / k / sx) + 2))) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255 * k ** .6
    return (o - o.mean()) / o.std()
def stain(w, h, col, fn, seed, sx=1, sy=1):
    Y, X = np.mgrid[0:h, 0:w]; u, v = X / w * 2 - 1, Y / h * 2 - 1; a = np.clip(fn(u, v, field(w, h, seed, sx, sy)), 0, 1); e = np.clip(np.minimum(1 - abs(u), 1 - abs(v)) * 8, 0, 1)
    return Image.fromarray(np.dstack([np.full((h, w), c, np.uint8) for c in col] + [(a * e * 255).astype(np.uint8)]), 'RGBA')
put('suie', stain(480, 480, (14, 13, 12), lambda u, v, n: (1.05 - np.hypot(u, v) * 1.25 + n * .16) * 1.3, 1), 520, 1380, 0)
put('coulure', stain(200, 640, (92, 48, 24), lambda u, v, n: (n * .45 + .35) * (1 - abs(u)) * (.5 - v * .55), 2, .35, 9), 1010, 1380, 0)
put('tache', stain(400, 400, (30, 28, 25), lambda u, v, n: (.55 - np.hypot(u, v) * .8 + n * .3) * .9, 3), 1220, 1380, 0)
t = Image.new('RGBA', (1240, 1240), (18, 17, 16, 0)); d = ImageDraw.Draw(t)
def crack(x, y, a, L, w):
    while L > 0 and w > .6:
        s = rnd.uniform(8, 26); nx, ny = x + math.cos(a) * s, y + math.sin(a) * s; d.line((x, y, nx, ny), fill=(18, 17, 16, 255), width=max(1, int(w))); x, y = nx, ny; a += rnd.gauss(0, .32); L -= s; w *= .985
        if rnd.random() < .09: crack(x, y, a + rnd.choice([-1, 1]) * rnd.uniform(.5, 1.1), L * .6, w * .6)
for i in range(7): crack(620, 620, i * .9 + rnd.random() * .5, 600, 9)
put('fissure', t.resize((400, 400), Image.LANCZOS), 1630, 1380, 0)
put('salete', stain(800, 230, (52, 48, 42), lambda u, v, n: (v * .55 + .45 + n * .22) * .75, 7, 1, 1), 1220, 1790, 0)
# plinthe sale : v=1 (bas) opaque ; on relâche le fondu du bas
a = np.asarray(im).copy(); x0, y0, w, h = R['salete']; a[y0 + h - 26:y0 + h, x0:x0 + w, 3] = np.maximum(a[y0 + h - 26:y0 + h, x0:x0 + w, 3], a[y0 + h - 28, x0:x0 + w, 3][None]); im = Image.fromarray(a, 'RGBA')
fy, fx = np.fft.fftfreq(S)[:, None], np.fft.rfftfreq(S)[None]
def gb(v, s): g = np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)); return np.dstack([np.fft.irfft2(np.fft.rfft2(v[..., i]) * g, s=(S, S)) for i in range(v.shape[2])])
# couleur étalée sous l'alpha nul (évite les franges des mipmaps)
a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; acc = a[..., :3] * al; w = al.copy(); 
for s in (3, 12, 40):
    b = gb(acc, s); bw = gb(w, s); m = (w < .02) & (bw > 1e-4); acc = np.where(m, b / np.maximum(bw, 1e-5) * 1.0, acc); w = np.where(m, 1.0, w)
c = np.where(al > .02, a[..., :3], acc); out = np.dstack([np.clip(c, 0, 255), a[..., 3]]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save('/home/claude/jeu/public/assets/tex/decals_c.webp', quality=86, method=6, exact=True)
open('/home/claude/jeu/src/level/decals.js', 'w').write('// Généré par tools/tex/decals.py : rectangles [x, y, l, h] en pixels dans assets/tex/decals_c.webp.\nexport const DECAL_SIZE = %d;\nexport const DECALS = {\n%s};\n' % (S, ''.join(f'  {k}: {v},\n' for k, v in R.items())))
bg = Image.new('RGBA', (S, S), (120, 118, 114, 255)); bg.alpha_composite(Image.fromarray(out, 'RGBA')); bg.convert('RGB').resize((1100, 1100)).save('/tmp/d.jpg')
