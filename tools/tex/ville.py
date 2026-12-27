"""Matières de la ville basse : pavés, pierre de taille, crépi, tuile et ardoise, persiennes. Tout est calculé ici, graines fixes.
nice -n 10 python3 tools/tex/ville.py [noms]   (depuis la racine du jeu)"""
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib as L
from lib import *
L.OUT = 'public/assets/tex/'
N = L.N

def ecrire(name, col, h, rough, ao, nq=72, ns=1024, strength=1.0, cs=1024):
    Image.fromarray((np.clip(col, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').resize((cs, cs), Image.LANCZOS).save(L.OUT + name + '_c.webp', quality=78, method=6)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * strength
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray(((n * .5 + .5) * 255 + .5).astype(np.uint8), 'RGB').resize((ns, ns), Image.LANCZOS).save(L.OUT + name + '_n.webp', quality=nq, method=6)
    f = lambda v: np.broadcast_to(np.asarray(v, np.float32), (N, N))
    Image.fromarray((np.clip(np.dstack([f(ao), f(rough), f(0)]), 0, 1) * 255 + .5).astype(np.uint8), 'RGB').resize((512, 512), Image.LANCZOS).save(L.OUT + name + '_orm.webp', quality=80, method=6)
    print(name, [os.path.getsize(L.OUT + name + s + '.webp') // 1024 for s in ('_c', '_n', '_orm')])

def cases(rng, rangs, par, jx, jy, joint, rond=0.0, decale=.5, hvar=.0):
    """Appareil tuilable de blocs : rend (distance au joint en pixels, numéro, coordonnées locales -1..1). Largeurs irrégulières."""
    d = np.zeros((N, N), np.float32); idn = np.zeros((N, N), np.int32); U = np.zeros((N, N), np.float32); V = U.copy()
    ys = np.cumsum(np.r_[0, 1 + hvar * (rng.random(rangs) - .5)]); ys = ys / ys[-1] * N; k = 0
    for r in range(rangs):
        w = 1 + jx * (rng.random(par) - .5); xs = np.cumsum(np.r_[0, w]); xs = xs / xs[-1] * N; off = (decale * (r % 2) + rng.random() * .12) * N / par
        wob = noise(rng, 1.2, 2, 60) * jy
        a, b = ys[r], ys[r + 1]; m = (Y >= a) & (Y < b); x = (X - off) % N; q = np.clip(np.searchsorted(xs, x[m], side='right') - 1, 0, par - 1)
        x0, x1 = xs[q], xs[q + 1]; u = (x[m] - x0) / (x1 - x0) * 2 - 1; v = (Y[m] - a) / (b - a) * 2 - 1; hw, hh = (x1 - x0) / 2, (b - a) / 2
        px, py = np.abs(u) * hw, np.abs(v) * hh; R = rond; qx, qy = np.maximum(px - hw + R, 0), np.maximum(py - hh + R, 0)
        d[m] = np.minimum(np.minimum(hw - px, hh - py), R - np.sqrt(qx * qx + qy * qy) if R else 1e9) + wob[m] - joint; idn[m] = k + q; U[m] = u; V[m] = v; k += par
    return d, idn, U, V, k

def pave():  # pavés de granit usés, 3 m de côté : 24 rangs de 12,5 cm
    r = np.random.default_rng(11); d, i, u, v, k = cases(r, 24, 17, .55, 1.4, 3.2, rond=7, hvar=.25)
    t = r.random(k); dz = r.random(k) * 4; tx, ty = (r.random(k) - .5) * 3, (r.random(k) - .5) * 3
    bomb = np.clip(d / 9, 0, 1); bomb = 1 - (1 - bomb) ** 2.4; g = noise(r, .9, 20, 500); fin = noise(r, .3, 80, 512); large = noise(r, 1.6, 1, 10)
    h = bomb * 13 + dz[i] * (d > 0) + (tx[i] * u + ty[i] * v) * bomb + g * .8 * bomb + fin * .35 + (1 - bomb) * noise(r, .6, 60, 512) * 1.1
    pal = np.array([[122, 118, 112], [104, 104, 106], [134, 126, 114], [96, 94, 92], [128, 120, 116], [112, 106, 98]], np.float32) / 255; c = pal[(t * 6).astype(int)][i] * (.86 + .28 * r.random(k)[i])[..., None]
    c = c * (1 + g * .07 + fin * .08 + large * .04)[..., None]; j = ss(1.5, -1.5, d); c = mix(c, rgb(66, 60, 51) * (1 + .25 * noise(r, .5, 40, 512))[..., None], j)
    mou = ss(.4, 1.5, noise(r, 1.4, 2, 60)) * ss(3, -2, d); c = mix(c, rgb(62, 70, 38), mou * .7)
    ecrire('pave', c, h, .62 + .28 * j + .05 * fin - .1 * ss(.5, 1, bomb) * ss(-.5, 1.2, large), np.clip(.42 + .58 * bomb, 0, 1), 66, 896, strength=.42)

def pierre():  # calcaire en grand appareil, 4 m : assises de 40 cm, joints minces
    r = np.random.default_rng(23); d, i, u, v, k = cases(r, 10, 5, .3, .35, 1.6, hvar=0)
    g = noise(r, 1.1, 6, 300); fin = noise(r, .25, 90, 512); lit = noise(r, 1.0, 2, 200, 5, 1); trous = pits(r, 900, 1.2, 4.5); large = noise(r, 1.7, 1, 6)
    bis = np.clip(d / 5, 0, 1); h = bis * 5 + g * .7 + fin * .45 - trous * 3 + r.random(k)[i] * 1.2; c = rgb(214, 203, 180) * (.92 + .14 * r.random(k)[i])[..., None]
    c = c * (1 + .035 * g + .03 * fin + .045 * lit + .03 * large)[..., None]; c = mix(c, c * rgb(228, 206, 176) * 1.12, ss(.2, 1.6, lit) * .5); c = c * (1 - .45 * trous)[..., None]; c = mix(c, rgb(148, 138, 120), ss(1.5, -.6, d) * .75)
    ecrire('pierre', c, h, .84 + .05 * fin, np.clip(.62 + .38 * bis - trous * .3, 0, 1), 60, 768, strength=.5)

def crepi():  # enduit taloché, 4 m, clair et neutre : la teinte vient des sommets
    r = np.random.default_rng(37); g = noise(r, .55, 40, 420); vague = noise(r, 1.3, 2, 40, 1, 2.4); gros = noise(r, 1.7, 1, 8); fin = noise(r, .1, 160, 512); fi = cracks(r, 16, 2.2, 22) * ss(.3, 1.4, noise(r, 1.5, 1, 8))
    h = np.maximum(g, -.6) * 1.5 + vague * 1.8 + fin * .5 - fi * 3; c = rgb(226, 222, 214) * (1 + .035 * g + .035 * vague + .05 * gros + .02 * fin)[..., None]
    pl = ss(1.35, 1.7, noise(r, 1.5, 3, 40)); c = mix(c, rgb(196, 186, 168), pl * .3); h = h - pl * 1.2; c = mix(c, rgb(120, 112, 100), fi * .7)
    ecrire('crepi', c, h, .88 + .05 * g, np.clip(.93 + .05 * g - fi * .4, 0, 1), 74, 512, strength=.55)

def toit():  # écailles (ardoise ou tuile plate selon la teinte), 2 m : 14 rangs
    r = np.random.default_rng(51); d, i, u, v, k = cases(r, 14, 10, .16, .5, 1.0)
    w = v * .5 + .5; ondes = noise(r, 1.0, 10, 300); fin = noise(r, .4, 60, 512); lev = r.random(k); biais = (r.random(k) - .5)
    h = (w * 15 + lev[i] * 3.5 + biais[i] * u * 4) * ss(-.5, 1.5, d) + ondes * .6 + fin * .3; c = rgb(172, 171, 170) * (.8 + .34 * r.random(k)[i])[..., None] * (1 + .06 * ondes + .05 * fin)[..., None]
    ch = r.random(k)[i]; c = c * (1 + (ch - .5)[..., None] * np.array([.06, 0, -.06], np.float32)); c = mix(c, rgb(52, 50, 48), ss(1.2, -.8, d) * .8); c = c * (1 - .35 * ss(.18, 0, w))[..., None]
    li = ss(1.1, 1.9, noise(r, 1.1, 6, 90)); c = mix(c, rgb(164, 160, 118), li * .35)
    ecrire('toit', c, h, .7 + .12 * lev[i] + .1 * li, np.clip(.45 + .55 * ss(-.1, .4, w), 0, 1), 66, 768, strength=.6)

def gazon():  # pelouse de ville, 2 m : brins peints un à un, quelques brins secs
    from PIL import ImageDraw
    r = np.random.default_rng(73); im = Image.new('RGB', (N, N), (48, 50, 26)); hh = Image.new('L', (N, N), 20); a, b = ImageDraw.Draw(im), ImageDraw.Draw(hh); s = N / 1024
    for i in range(46000):
        q = i / 46000; x, y = r.random(2) * N; t = r.random() * 6.283; l = (9 + 20 * r.random()) * s; x1, y1 = x + np.cos(t) * l, y + np.sin(t) * l
        g = (.42 + .62 * q) * (.8 + .4 * r.random()); c = np.array([84, 104, 40]) if r.random() < .93 else np.array([138, 124, 70]); c = tuple(int(v) for v in np.clip(c * g * (1 + r.normal(size=3) * .05), 0, 255)); w = max(1, int(round((1.4 + 1.4 * r.random()) * s))); e = int(40 + 200 * q)
        for ox in ((0, N) if x1 < 0 else (0, -N) if x1 > N else (0,)):
            for oy in ((0, N) if y1 < 0 else (0, -N) if y1 > N else (0,)): a.line([x + ox, y + oy, x1 + ox, y1 + oy], fill=c, width=w); b.line([x + ox, y + oy, x1 + ox, y1 + oy], fill=e, width=w)
    c = np.asarray(im, np.float32) / 255; h = np.asarray(hh, np.float32) / 255; ecrire('gazon', c, h * 9, .9 - .12 * h, .4 + .6 * h, 52, 384, strength=.5, cs=640)

if __name__ == '__main__':
    for f in (sys.argv[1].split(',') if len(sys.argv) > 1 else ['pave', 'pierre', 'crepi', 'toit', 'gazon']): globals()[f]()
