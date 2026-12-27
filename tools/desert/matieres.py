"""Matières du sol du Site 12, fabriquées (numpy) et raccordables : sable ridé, croûte craquelée, cailloutis, bitume brûlé.
Sorties : public/assets/tex/d_<nom>_c.webp (couleur) et d_<nom>_n.webp (R, V normale ; B hauteur). Aperçu : /tmp/matieres.jpg"""
import numpy as np, os
from PIL import Image
N = 1024; R = np.random.default_rng(12); Y, X = np.mgrid[0:N, 0:N] / N
F = np.fft.fftfreq(N) * N; FX, FY = np.meshgrid(F, F); K = np.hypot(FX, FY)
def n01(a): lo, hi = np.percentile(a, .3), np.percentile(a, 99.7); return np.clip((a - lo) / (hi - lo), 0, 1)
def bruit(f0, f1, p=1.0, ax=1, ay=1):
    """Bruit périodique de bande f0..f1 (cycles par image), pente p ; ax, ay : étirement."""
    k = np.hypot(FX * ax, FY * ay); W = np.where((k >= f0) & (k <= f1), np.maximum(k, 1e-6) ** -p, 0); return n01(np.fft.ifft2(np.fft.fft2(R.standard_normal((N, N))) * W).real)
def flou(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * K * s / N) ** 2)).real
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def lire(a, x, y): # lecture bouclée, bilinéaire
    x = np.mod(x, 1) * N; y = np.mod(y, 1) * N; i = x.astype(int); j = y.astype(int); u = x - i; v = y - j; i %= N; j %= N; I = (i + 1) % N; J = (j + 1) % N
    return (a[j, i] * (1 - u) + a[j, I] * u) * (1 - v) + (a[J, i] * (1 - u) + a[J, I] * u) * v
def voronoi(pts):
    """F1, F2, identité de cellule ; pts dans 0..1, bouclé."""
    f1 = np.full((N, N), 9.0); f2 = f1.copy(); cid = np.zeros((N, N), int); B = 64
    g = {}; m = max(4, int(np.sqrt(len(pts)) / 1.4))
    for i, p in enumerate(pts): g.setdefault((int(p[0] * m), int(p[1] * m)), []).append(i)
    for by in range(0, N, B):
        for bx in range(0, N, B):
            x = X[by:by + B, bx:bx + B]; y = Y[by:by + B, bx:bx + B]; c0 = int(bx / N * m) - 2; c1 = int((bx + B) / N * m) + 2; d0 = int(by / N * m) - 2; d1 = int((by + B) / N * m) + 2; a = f1[by:by + B, bx:bx + B]; b = f2[by:by + B, bx:bx + B]; q = cid[by:by + B, bx:bx + B]
            for cy in range(d0, d1 + 1):
                for cx in range(c0, c1 + 1):
                    for i in g.get((cx % m, cy % m), ()):
                        d = np.hypot(x - pts[i][0] - cx // m, y - pts[i][1] - cy // m); k = d < a; b[:] = np.where(k, a, np.minimum(b, d)); q[:] = np.where(k, i, q); a[:] = np.where(k, d, a)
    return f1, f2, cid
def ecrire(nom, col, h, force, q=(80, 82)):
    """h en unités arbitraires ; force : pente."""
    dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * force; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * force; l = np.sqrt(dx * dx + dy * dy + 1); c = np.clip(col, 0, 1) ** (1 / 2.2)
    n = np.stack([dx / l * .5 + .5, -dy / l * .5 + .5, n01(h)], -1); o = []
    for a, s, k in ((c, 'c', q[0]), (n, 'n', q[1])): im = Image.fromarray((a * 255 + .5).astype('uint8')); p = f'public/assets/tex/d_{nom}_{s}.webp'; im.save(p, quality=k, method=6); o.append(os.path.getsize(p) >> 10)
    print(nom, o, 'Ko'); d = np.clip(.5 * dx / l + .5 * dy / l + .75 / l, 0, 1)[..., None]; return np.concatenate([c, (np.clip(col * d * 1.6, 0, 1)) ** (1 / 2.2)], 1)
V = lambda *c: np.array(c)[None, None]
ap = []
# --- sable : rides de vent à profil dissymétrique, grains triés (les gros, plus sombres, sur les crêtes)
w = (bruit(1, 5, 1.6) - .5) * 1.9 + (bruit(4, 14, 1.4) - .5) * .5; ph = Y * 26 + w; f = ph - np.floor(ph); prof = np.where(f < .68, .5 - .5 * np.cos(np.pi * f / .68), .5 + .5 * np.cos(np.pi * (f - .68) / .32)); amp = .35 + .65 * bruit(1, 6, 1.5); grain = bruit(120, 500, .3); gros = np.maximum(0, bruit(60, 260, .2) - .72) * 2
h = prof * amp * .9 + grain * .10 + gros * .5; t = bruit(1, 20, 1.3); c = V(.56, .385, .235) * (.86 + .16 * t[..., None] + .10 * prof[..., None] * amp[..., None]) * (.80 + .4 * grain[..., None]); c = np.where((R.random((N, N)) < .018)[..., None], c * V(.45, .42, .42), c); c = np.where((R.random((N, N)) < .012)[..., None], np.minimum(c * 1.7, .9), c); c = c * (1 - .35 * np.minimum(1, gros)[..., None])
ap.append(ecrire('sable', c, h, 5.2, (66, 40)))
# --- croûte : boue séchée, deux générations de fentes, bords relevés
wx, wy = (bruit(2, 14, 1.4) - .5) * .035, (bruit(2, 14, 1.4) - .5) * .035; pts = [((i + R.uniform(.1, .9)) / 13, (j + R.uniform(.1, .9)) / 13) for i in range(13) for j in range(13)]; f1, f2, cid = voronoi(pts); e = lire(f2 - f1, X + wx, Y + wy); ident = cid[(np.mod(Y + wy, 1) * N).astype(int) % N, (np.mod(X + wx, 1) * N).astype(int) % N]; pts2 = [((i + R.random()) / 34, (j + R.random()) / 34) for i in range(34) for j in range(34)]; g1, g2, _ = voronoi(pts2); e2 = lire(g2 - g1, X + wx * .7, Y + wy * .7)
larg = .0045 + .006 * bruit(1, 6, 1); fente = 1 - ss(larg * .4, larg * 1.5, e); fine = (1 - ss(.0008, .003, e2)) * ss(.42, .62, bruit(1, 8, 1)); bord = np.exp(-(np.maximum(0, e - larg) / .011) ** 1.2); ton = R.random(len(pts))[ident]; gr = bruit(40, 400, .7)
h = (1 - fente) * (.75 + .16 * bord + .05 * ton) - fine * .10 + gr * .045 + bruit(3, 30, 1.4) * .06; c = V(.60, .46, .33) * (.80 + .22 * ton[..., None] + .16 * (gr[..., None] - .5)) * (1 + .10 * bord[..., None]); c = c * (1 - .82 * fente[..., None]) * (1 - .45 * fine[..., None]) * (.9 + .2 * bruit(1, 10, 1.4)[..., None])
ap.append(ecrire('croute', c, h, 7, (64, 44)))
# --- cailloutis : pavage désertique, pierres vernissées de tailles mêlées sur sable
h = bruit(30, 400, .6) * .05; c = V(.50, .345, .215) * (.85 + .3 * bruit(40, 500, .4)[..., None]); tons = np.array([[.30, .19, .13], [.40, .27, .18], [.20, .15, .125], [.47, .36, .27], [.34, .17, .10], [.26, .22, .19], [.52, .44, .36]])
for i in range(7200):
    r = 2.2 + 21 * R.random() ** 5.5 if i > 60 else R.uniform(18, 34); cx, cy = R.random(2) * N; a = R.uniform(.55, .95); th = R.random() * 6.28; m = int(r * 1.5) + 2; ix = np.arange(int(cx) - m, int(cx) + m + 1); iy = np.arange(int(cy) - m, int(cy) + m + 1); x, y = np.meshgrid(ix - cx, iy - cy); u = (x * np.cos(th) + y * np.sin(th)) / r; v = (-x * np.sin(th) + y * np.cos(th)) / (r * a); an = np.arctan2(v, u); d = np.hypot(u, v) * (1 + .10 * np.sin(an * 3 + th * 5) + .07 * np.sin(an * 5 + th * 9)); z = np.sqrt(np.clip(1 - d ** 2.6, 0, 1)) * r * .021 * R.uniform(.6, 1.1) + R.uniform(-.02, .03); II = np.ix_(iy % N, ix % N); H = h[II]; k = (d < 1) & (z > H); tn = tons[R.integers(7)] * R.uniform(.75, 1.25); h[II] = np.where(k, z, H); cc = c[II]; om = (d >= 1) & (d < 1.35); cc[om] *= (.55 + .45 * (d[om, None] - 1) / .35); cc[k] = (tn * (.8 + .35 * R.random((k.sum(), 1)) * .5 + .25 * (1 - d[k, None] ** 2))); c[II] = cc
ap.append(ecrire('cailloux', c, flou(h, .7), 6.5, (66, 70)))
# --- bitume brûlé par le soleil : granulat gris clair, faïençage, réparations au goudron
gr = bruit(110, 480, .1); ag = np.maximum(0, bruit(70, 240, .1) - .5) * 2; pts = [((i + R.random()) / 26, (j + R.random()) / 26) for i in range(26) for j in range(26)]; f1, f2, _ = voronoi(pts); zone = ss(.50, .72, bruit(1, 5, 1.2)); wx = (bruit(4, 40, 1.2) - .5) * .02; fa = (1 - ss(.0008, .0032, lire(f2 - f1, X + wx, Y + wx.T))) * zone; pts = [((i + R.random()) / 3, (j + R.random()) / 3) for i in range(3) for j in range(3)]; f1, f2, _ = voronoi(pts); wx = (bruit(2, 60, 1.3) - .5) * .10; d = lire(f2 - f1, X + wx, Y + np.roll(wx.T, 99, 0)); gf = 1 - ss(.0015, .006, d); gou = (1 - ss(.012, .017, d)) * ss(.48, .54, bruit(1, 4, 1))
h = gr * .20 + ag * .16 - fa * .55 - gf * .7 * (1 - gou) + gou * .22; c = V(.205, .19, .172) * (.72 + .38 * gr[..., None] + .35 * ag[..., None] * V(1.05, 1, .92)) * (.86 + .3 * bruit(1, 12, 1.2)[..., None]); c = c * (1 - .72 * fa[..., None]) * (1 - .8 * gf[..., None]); c = c * (1 - gou[..., None]) + V(.035, .034, .034) * (.8 + .4 * gr[..., None]) * gou[..., None]
ap.append(ecrire('bitume', c, h, 4.2, (60, 24)))
Image.fromarray((np.concatenate([a[::2, ::2] for a in ap], 0) * 255).astype('uint8')).save('/tmp/matieres.jpg', quality=88)
