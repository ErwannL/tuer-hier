"""Planche de rameaux secs du Site 12 : 4 cases (créosotier, buisson gris, touffe d'herbe sèche, broussaille morte) + un coin blanc opaque pour les tiges pleines.
Sortie : public/assets/tex/d_rameaux.webp (couleur + alpha, 1024 × 512... chaque case 512²)."""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
R = np.random.default_rng(5); S = 3; C = 512
def case(f, marge=1.0):
    """marge > 1 : dessin plus large que la case, puis réduit. Un rameau coupé au bord fait un buisson en carton."""
    global C; c0 = C; C = int(C * marge); im = Image.new('RGBA', (C * S, C * S), (0, 0, 0, 0)); f(ImageDraw.Draw(im)); C = c0; return im
def col(c, v=.18): g = 1 + R.uniform(-v, v); return tuple(int(max(0, min(255, k * g * (1 + R.uniform(-.04, .04))))) for k in c) + (255,)
def branche(d, x, y, a, L, w, n, bois, feuille=None, courbe=.25, pas=9, gravite=0.0):
    """Tige qui se ramifie. n : générations restantes ; feuille(d, x, y, a) posée le long des dernières."""
    k = max(3, int(L / pas)); c = col(bois, .12); da = R.uniform(-courbe, courbe) / k
    for i in range(k):
        x2 = x + np.sin(a) * L / k; y2 = y - np.cos(a) * L / k; ww = max(1, w * (1 - .55 * i / k)); d.line((x * S, y * S, x2 * S, y2 * S), fill=c, width=max(1, int(ww * S))); x, y = x2, y2; a += da + R.normal(0, .05) + gravite * np.sin(a)
        if n and i > 0 and R.random() < .40: branche(d, x, y, a + R.choice([-1, 1]) * R.uniform(.35, .95), L * R.uniform(.38, .66), w * .6, n - 1, bois, feuille, courbe, pas, gravite)
        if feuille and n <= 1 and R.random() < .55: feuille(d, x, y, a)
def petite(c, l0, l1, larg):
    def f(d, x, y, a):
        for _ in range(R.integers(1, 4)):
            b = a + R.uniform(-1.3, 1.3); l = R.uniform(l0, l1); u, v = np.sin(b), -np.cos(b); q = l * larg; P = [(x, y), (x + u * l * .5 - v * q, y + v * l * .5 + u * q), (x + u * l, y + v * l), (x + u * l * .5 + v * q, y + v * l * .5 - u * q)]; d.polygon([(p * S, r * S) for p, r in P], fill=col(c, .3))
    return f
def creosote(d):
    for i in range(9): branche(d, C / 2 + R.normal(0, 12), C - 2, R.uniform(-.72, .72), R.uniform(200, 330), 4.2, 2, (112, 92, 72), petite((134, 126, 78), 9, 17, .26), .5)
def sauge(d):
    for i in range(15): branche(d, C / 2 + R.normal(0, 24), C - 2, R.uniform(-.95, .95), R.uniform(140, 300), 4.5, 2, (134, 116, 98), petite((168, 162, 138), 10, 20, .2), .4)
def touffe(d):
    for i in range(120):
        a = R.normal(0, .42); L = R.uniform(130, 420); x, y = C / 2 + R.normal(0, 17), C - 1; c = col((196, 164, 104), .22); P = []; k = 12; w = R.uniform(1.6, 3.6)
        for j in range(k): d.line((x * S, y * S, (x + np.sin(a) * L / k) * S, (y - np.cos(a) * L / k) * S), fill=c, width=max(1, int(w * (1 - j / k * .75) * S))); x += np.sin(a) * L / k; y -= np.cos(a) * L / k; a += a * .085 + R.normal(0, .02)
        if R.random() < .3: d.ellipse(((x - 3) * S, (y - 9) * S, (x + 3) * S, (y + 7) * S), fill=col((178, 142, 88)))
def morte(d):
    for i in range(13): branche(d, C / 2 + R.normal(0, 16), C - 2, R.uniform(-1.05, 1.05), R.uniform(170, 330), 4.6, 3, (150, 128, 104), None, .7, 10)
Y0, X0 = np.mgrid[0:C, 0:C]
A = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
for i, f in enumerate((creosote, sauge, touffe, morte)):
    im = case(f, (1.24, 1.42, 1.0, 1.42)[i]).resize((C, C), Image.LANCZOS); a = np.array(im).astype(float); e = np.clip(np.minimum.reduce([X0 + 1, C - X0, Y0 + 1]) / 14, 0, 1); a[..., 3] *= e; rgb = a[..., :3]; al = a[..., 3:]; m = (rgb * al).sum((0, 1)) / al.sum(); b = np.asarray(Image.fromarray(np.concatenate([rgb * al / 255, al], -1).astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float); fond = np.where(b[..., 3:] > 2, b[..., :3] * 255 / np.maximum(b[..., 3:], 1), m); k = al / 255; o = np.concatenate([np.clip(np.where(k > .02, rgb, fond), 0, 255), al], -1).astype('uint8'); A.paste(Image.fromarray(o), ((i % 2) * C, (i // 2) * C))
ImageDraw.Draw(A).rectangle((0, 0, 15, 15), fill=(255, 255, 255, 255))
p = 'public/assets/tex/d_rameaux.webp'; A.save(p, quality=50, alpha_quality=50, method=6, exact=True); print(os.path.getsize(p) >> 10, 'Ko')
v = Image.new('RGB', A.size, (190, 160, 120)); v.paste(A, (0, 0), A); v.save('/tmp/rameaux.jpg')
