"""Images ajourées de la ville basse : ferronneries de balcon (deux dessins, répétables en x) et rameau de platane.
python3 tools/tex/ajoures.py   (depuis la racine du jeu)"""
import math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = 4
def fer():
    W, H = 512, 256; K = 2; im = Image.new('L', (W * S, H * S), 0); d = ImageDraw.Draw(im); t = lambda v: int(v * S)
    def arc(x, y, r, a, b, w): d.arc([t(x - r), t(y - r), t(x + r), t(y + r)], a, b, fill=255, width=t(w))
    def volute(x, y, r, s, v):  # crosse en C enroulée
        P = []
        for i in range(60): u = i / 59; a = u * 7.2; q = r * (1 - .82 * u); P.append((t(x + s * q * math.cos(a)), t(y + v * q * math.sin(a) + v * r * .12 * u)))
        d.line(P, fill=255, width=t(3.2), joint='curve')
    for m in range(4):  # dessin haussmannien : travées de 128 px, fuseau et crosses
        x = m * 128; d.rectangle([t(x - 2.5), 0, t(x + 2.5), t(128)], fill=255); m == 0 and d.rectangle([t(W - 2.5), 0, t(W), t(128)], fill=255)
        for s in (-1, 1): volute(x + 64 + s * 27, 43, 20, -s, 1); volute(x + 64 + s * 27, 85, 20, -s, -1); arc(x + 64 + s * 52, 64, 9, 0, 360, 2.6)
        d.ellipse([t(x + 64 - 9), t(64 - 9), t(x + 64 + 9), t(64 + 9)], fill=255); d.line([t(x + 64), t(18), t(x + 64), t(110)], fill=255, width=t(3.4)); arc(x + 64, 14, 12, 0, 180, 3); arc(x + 64, 114, 12, 180, 360, 3)
    for y in (5, 20, 108, 123): d.rectangle([0, t(y - 2.2), t(W), t(y + 2.2)], fill=255)
    for i in range(32): x = i * 16 + 8; d.rectangle([t(x - 1.6), t(128), t(x + 1.6), t(256)], fill=255); i % 2 or arc(x + 8, 150, 7, 0, 360, 2.4); d.ellipse([t(x - 3.6), t(196), t(x + 3.6), t(204)], fill=255)  # dessin simple
    for y in (133, 162, 248): d.rectangle([0, t(y - 2.4), t(W), t(y + 2.4)], fill=255)
    a = np.asarray(im.resize((W * K, H * K), Image.LANCZOS)).astype(np.float32); f = im.filter(ImageFilter.GaussianBlur(5)); b = np.asarray(f.resize((W * K, H * K), Image.LANCZOS)).astype(np.float32); gy, gx = np.gradient(b); c = np.clip(118 + b * .42 - (gx + gy) * 1.6, 40, 255)  # relief : lumière en haut à gauche
    Image.fromarray(np.dstack([c, c, c, a]).astype(np.uint8), 'RGBA').save('public/assets/tex/fer_c.webp', quality=78, method=6)
CONTOUR = [(0, 1), (9, .80), (13, .84), (19, .60), (27, .47), (36, .62), (41, .73), (46, .72), (53, .97), (61, .72), (67, .74), (75, .47), (84, .40), (94, .50), (103, .52), (112, .64), (124, .42), (140, .33), (158, .26), (174, .10)]  # demi-feuille de platane : cinq lobes dentés
def feuille_platane(im, x, y, s, ro, g, rn):
    """Une feuille : ombre portée, limbe à deux tons de part et d'autre de la nervure, nervures, liseré."""
    asp = .72 + rn.random() * .28; x += math.cos(ro) * s * .85; y += math.sin(ro) * s * .85 * asp  # (x, y) : attache du pétiole sur le rameau
    P = lambda a, l, dx=0, dy=0: (x + dx + math.cos(ro + math.radians(a)) * s * l, y + dy + math.sin(ro + math.radians(a)) * s * l * asp); D = [(a, r * (.95 + rn.random() * .1)) for a, r in CONTOUR]; G = [(-a, r * (.95 + rn.random() * .1)) for a, r in CONTOUR]
    o = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(o); d.polygon([P(a, r * 1.03, s * .09, s * .13) for a, r in D] + [P(a, r * 1.03, s * .09, s * .13) for a, r in reversed(G)], fill=(18, 26, 8, 120)); b = o.getbbox(); m = (max(0, b[0] - 8), max(0, b[1] - 8), min(im.size[0], b[2] + 8), min(im.size[1], b[3] + 8)); q = o.crop(m).filter(ImageFilter.GaussianBlur(5)); fond = im.crop(m); garde = fond.split()[3]; fond.alpha_composite(q); fond.putalpha(garde); im.paste(fond, m)  # l'ombre ne tombe que sur les feuilles du dessous
    d = ImageDraw.Draw(im); t = rn.random(); c = np.array([70 + 34 * t, 104 + 16 * t, 34 + 8 * rn.random()]) * g
    if rn.random() < .10: c = np.array([128, 112, 40]) * g
    f = lambda k: tuple(int(max(0, min(255, v * k))) for v in c) + (255,); d.line([(x, y), P(180, .85)], fill=(108, 98, 52, 255), width=max(3, int(s * .035)))
    d.polygon([P(a, r) for a, r in D] + [P(180, .02)], fill=f(1.08)); d.polygon([P(a, r) for a, r in G] + [P(180, .02)], fill=f(.88))
    for sg in (1, -1):  # pans plus clairs entre les nervures
        for a0, a1, r in ((4, 24, .62), (32, 50, .66), (56, 74, .6), (88, 108, .42)): d.polygon([P(0, .02), P(sg * a0, r), P(sg * (a0 + a1) / 2, r * 1.05), P(sg * a1, r * .8)], fill=f(1.16 if sg > 0 else .96))
    n = f(1.55); d.line([P(180, .05), P(0, .93)], fill=n, width=max(2, int(s * .024)))
    for sg in (1, -1):
        for a, r in ((53, .86), (110, .52)): d.line([P(0, .0), P(sg * a, r)], fill=n, width=max(2, int(s * .018)))
        for u in (.3, .5, .7):
            x0, y0 = P(0, u); d.line([(x0, y0), P(sg * (13 / u * .5), min(.8, u + .2))], fill=f(1.32), width=max(1, int(s * .01)))
    d.line([P(a, r * .985) for a, r in D], fill=f(1.3), width=max(1, int(s * .012))); d.line([P(a, r * .985) for a, r in G], fill=f(.7), width=max(1, int(s * .012)))
def feuilles():
    n = 1024; S = 2; W = n * S; im = Image.new('RGBA', (W, W), (0, 0, 0, 0)); r = np.random.default_rng(8); d = ImageDraw.Draw(im); L = []
    for q in range(9):  # rameaux, du pied de la carte vers le haut
        a = -1.57 + (q - 4) * .30 + r.normal() * .06; l = W * (.76 - .05 * abs(q - 4) ** 1.4); P = [(W / 2 + math.cos(a + .16 * math.sin(u * 3 + q)) * l * u, W * .99 + math.sin(a + .16 * math.sin(u * 3 + q)) * l * u * 1.12) for u in np.linspace(0, 1, 17)]
        for i in range(16): d.line([P[i], P[i + 1]], fill=(88, 74, 50, 255), width=int(16 - .8 * i))
        for i in range(3, 17):
            for sg in (-1, 1):
                if r.random() < .74: b = a + sg * (.45 + r.random() * .75) * (1 if i < 16 else .3); s = W * (.050 + r.random() * .030); L.append((P[i][0], P[i][1], s, b, r.random()))
    L.sort(key=lambda f: f[4]); N = len(L)
    for i, (x, y, s, b, _) in enumerate(L):
        cx, cy = x + math.cos(b) * s * 1.3, y + math.sin(b) * s * 1.2
        if s * .85 < cx < W - s * .85 and s * .85 < cy < W - s * .85: feuille_platane(im, x, y, s, b, .50 + .55 * i / N, r)
    a = im.resize((n, n), Image.LANCZOS); b = np.asarray(a).copy(); m = b[..., 3] < 8; b[m, :3] = (70, 92, 42); Image.fromarray(b, 'RGBA').save('public/assets/tex/feuilles_c.webp', quality=74, method=6)
if __name__ == '__main__': fer(); feuilles()
