"""Développe la photo du Site 12 : pellicule des années passées, tirage à bords blancs, usure.   python3 imprimes-tirage.py <site.exr.npy> <sortie.png>   (l'alpha porte la brillance)"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H, M = 1500, 1050, 48; rn = np.random.default_rng(41); A = np.load(sys.argv[1]); h, w = H - 2 * M, W - 2 * M
def taille(a, w, h): return np.dstack([np.asarray(Image.fromarray(a[..., i].astype(np.float32)).resize((w, h), Image.LANCZOS)) for i in range(a.shape[2])])
def flou(a, s):
    q = a if a.ndim == 3 else a[..., None]; r = int(s * 3) + 1; k = np.exp(-np.arange(-r, r + 1) ** 2 / 2 / s / s); k /= k.sum(); o = np.pad(q, ((r, r), (r, r), (0, 0)), 'edge'); n0, n1 = o.shape[:2]; K = lambda n: np.fft.rfft(np.r_[k, np.zeros(n - len(k))])
    o = np.fft.irfft(np.fft.rfft(o, axis=0) * K(n0)[:, None, None], n0, axis=0); o = np.fft.irfft(np.fft.rfft(o, axis=1) * K(n1)[None, :, None], n1, axis=1); o = o[2 * r:, 2 * r:]; return o if a.ndim == 3 else o[..., 0]
def bruit(h, w, k, g=None):
    a = rn.normal(0, 1, (int(h / k) + 3, int(w / k) + 3)).astype(np.float32); return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
a = np.clip(taille(A, w, h), 0, None) * .145
Y, X = np.mgrid[0:h, 0:w]; u, v = X / w * 2 - 1, Y / h * 2 - 1
a *= (1 - .34 * np.clip(u * u + v * v, 0, 2) ** 1.4 / 2)[..., None]                                   # vignettage d'un petit objectif
a = a * .93 + flou(np.clip(a - .55, 0, 3), 9) * [.42, .20, .09] + flou(a, 34) * [.075, .06, .05]           # halo rouge des hautes lumières, voile
a = flou(a, .75)
# pellicule : courbe par couche, puis couleurs passées (le cyan s'en va d'abord)
L = np.log2(np.clip(a, 1e-4, None) / .18); c = [(.92, .10), (.96, -.02), (.90, -.10)]; D = np.dstack([1 / (1 + np.exp(-(L[..., i] + b) * g)) for i, (g, b) in enumerate(c)])
g = D @ np.array([.3, .55, .15]); D = g[..., None] + (D - g[..., None]) * .86
D = np.dstack([D[..., 0] * .76 + .175 + .02 * g, D[..., 1] * .77 + .118, D[..., 2] * .70 + .140]); D += [[[.012, .0, -.012]]]
gr = np.dstack([flou(rn.normal(0, 1, (h, w)), .72) * 1.7 + bruit(h, w, 3.2) * .35 for _ in range(3)]); lu = gr.mean(2, keepdims=True) * 1.5; D += (lu * .8 + gr * .45) * (.009 + .021 * (4 * g * (1 - g)))[..., None]   # grain : plus fort dans les gris
f = np.exp(-(((u - 1.1) / .42) ** 2 + ((v + .55) / 1.0) ** 2)); D = 1 - (1 - D) * (1 - f[..., None] * [.30, .15, .04])                                          # voile de lumière au bord
# tirage : papier ivoire, liseré de l'agrandisseur un peu flou
Yp, Xp = np.mgrid[0:H, 0:W].astype(np.float32); P = np.ones((H, W, 3), np.float32) * [.925, .895, .815]; P -= ss(.4, 2.2, np.abs(bruit(H, W, 90)))[..., None] * [.015, .022, .04]
b = np.minimum.reduce([Xp, Yp, W - 1 - Xp, H - 1 - Yp]); P -= (np.exp(-b / 26) * .5)[..., None] * [.05, .085, .13]
m = np.zeros((H, W), np.float32); m[M:H - M, M:W - M] = 1; m = flou(m, .9); I = P.copy(); I[M:H - M, M:W - M] = D; P = P * (1 - m[..., None]) + I * m[..., None]
P += (rn.normal(0, 1, (H, W)) * .004)[..., None]
# usure : plis (l'émulsion casse, le papier blanc paraît), griffes, poussières, doigts
B = np.ones((H, W), np.float32) * 168
def cassure(p, q, large, force, onde=3.):
    p, q = np.array(p, float), np.array(q, float); d = q - p; L = np.hypot(*d); d /= L; s = (Xp - p[0]) * d[0] + (Yp - p[1]) * d[1]; n = -(Xp - p[0]) * d[1] + (Yp - p[1]) * d[0]; o = np.interp(s, np.linspace(0, L, 60), np.cumsum(rn.normal(0, .5, 60)) * onde / 4); n = n - o; inside = (s > 0) & (s < L); a = np.interp(s, np.linspace(0, L, 90), np.clip(rn.random(90) * 1.5, .25, 1)); r = bruit(H, W, 2.2) * .8
    e = (ss(large * (.6 + a), large * (.2 + a * .4), np.abs(n) + r) * inside * force * a)[..., None]; P[:] = P * (1 - e) + np.array([.93, .90, .84]) * e; z = np.exp(-(n - 6) ** 2 / 60) - np.exp(-(n + 6) ** 2 / 60); P[:] *= 1 + (z * inside * .10 * force)[..., None]; B[:] = B + (255 - B) * e[..., 0]
cassure((W - 205, H), (W, H - 172), 2.6, 1.); cassure((0, 392), (W, 371), 1.5, .62, 5); cassure((0, 118), (96, 0), 1.6, .8)
c = ss(0, 40, (Xp - (W - 205)) * 172 / 205 + (Yp - H)); P *= (1 - .10 * c)[..., None]          # coin corné : plus terne
im = Image.new('L', (W * 2, H * 2)); dr = ImageDraw.Draw(im)
for _ in range(26): x, y, t, l = rn.random() * W * 2, rn.random() * H * 2, rn.normal(.25, .5), rn.random() ** 2 * 330; dr.line((x, y, x + np.cos(t) * l, y + np.sin(t) * l), fill=int(40 + 150 * rn.random()), width=1 if rn.random() < .8 else 2)
for _ in range(95): x, y, r = rn.random() * W * 2, rn.random() * H * 2, .7 + 2.6 * rn.random() ** 4; dr.ellipse((x - r, y - r, x + r, y + r), fill=int(120 + 130 * rn.random()))
e = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(np.float32)[..., None] / 255 * .75; P = P * (1 - e) + np.array([.93, .91, .86]) * e
r = np.clip(1 - b / 5, 0, 1) * (.35 + .5 * (bruit(H, W, 7) > .3)); P = P * (1 - r[..., None] * .6) + np.array([.96, .94, .88]) * r[..., None] * .6
def doigt(x, y, rot, s, k):
    a, q = np.cos(rot), np.sin(rot); U, V = ((Xp - x) * a + (Yp - y) * q) / s, (-(Xp - x) * q + (Yp - y) * a) / s; e = ss(1.05, .75, np.hypot(U, V / 1.38) + bruit(H, W, 26) * .06); R = np.hypot(U * 1.0, (V + .15) * .72 + .10 * U * U) * 13.5 + .8 * np.sin(np.arctan2(V + .15, U)) + bruit(H, W, 40) * .28; l = ss(-.15, .5, np.sin(R * 2 * np.pi)) * (bruit(H, W, 9) > -1.1) * e * k
    B[:] = B + (232 - B) * l * .85; P[:] += (l * .032)[..., None] * [1, .97, .9]
doigt(1290, 215, .5, 62, .95); doigt(1392, 330, .75, 58, .7); doigt(160, 820, -.55, 66, .85); doigt(720, 985, .1, 60, .5)
B = np.clip(B + bruit(H, W, 60) * 4, 150, 255); Image.fromarray((np.dstack([np.clip(P, 0, 1), B / 255]) * 255 + .5).astype(np.uint8), 'RGBA').save(sys.argv[2])
