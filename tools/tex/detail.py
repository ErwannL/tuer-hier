"""Microreliefs tuilables de près, dix matières. python3 tools/tex/detail.py [nom ...]
Chaque image m_<nom>.webp est en gris (donc sans perte de couleur au quart comme une normale en webp) : à gauche le relief, 1024², à droite la teinte, 512² (0,5 neutre).
src/world/textures.js (micro) en tire les pentes et range tout dans une seule texture-tableau. Rangs et tailles réelles : table MICRO de ce fichier."""
import numpy as np, sys
from PIL import Image
N = 1024; OUT = 'public/assets/tex/'
fx = np.fft.fftfreq(N)[None, :] * N; fy = np.fft.fftfreq(N)[:, None] * N; fr = np.hypot(fx, fy); Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
rng = np.random.default_rng(7)
def bande(lo, hi, pente=1.0, ax=1.0, ay=1.0):
    """Bruit tuilable, cycles par tuile entre lo et hi ; ax > 1 étire le motif selon x."""
    f = np.hypot(fx * ax, fy * ay); s = np.fft.fft2(rng.standard_normal((N, N))); a = np.exp(-(lo / np.maximum(f, 1e-6)) ** 2) * np.exp(-(f / hi) ** 2) * np.maximum(f, 1) ** -pente
    o = np.real(np.fft.ifft2(s * a)); return (o - o.mean()) / o.std()
def flou(h, s, sy=None): sy = s if sy is None else sy; return np.real(np.fft.ifft2(np.fft.fft2(h) * np.exp(-2 * (np.pi / N) ** 2 * ((fx * s) ** 2 + (fy * sy) ** 2))))
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def norme(h): return (h - h.mean()) / h.std()
def points(n, r0, r1, force=1.0, p=2.2, signe=False, plat=.5):
    """Calottes : grains, bulles, piqûres. Renvoie la hauteur et un numéro par grain (teinte)."""
    h = np.zeros((N, N)); q = np.full((N, N), .5); R = int(r1 * 1.7) + 2; yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
    for _ in range(n):
        r = r0 + (r1 - r0) * rng.random() ** p; m = int(r * 1.7) + 2; s = slice(R - m, R + m + 1); x, y = rng.integers(0, N, 2); e = np.clip(1 + .35 * rng.standard_normal(), .6, 1.6); a = rng.random() * 3.14; U, V = xx[s, s], yy[s, s]
        u = (U * np.cos(a) + V * np.sin(a)) / r; v = (-U * np.sin(a) + V * np.cos(a)) / (r * e); c = np.maximum(0, 1 - u * u - v * v) ** plat * r * force
        iy, ix = (y + V) % N, (x + U) % N; g = c > h[iy, ix]; h[iy, ix] = np.where(g, c, h[iy, ix]); q[iy, ix] = np.where(g, rng.random(), q[iy, ix])
    return h, q
def traits(n, l0, l1, a0=0, da=3.14, courbe=.0012, p=2, ep=.6, onde=0):
    """Rayures ou fibres : longueur en loi de puissance, angle a0 ± da / 2."""
    h = np.zeros((N, N))
    for _ in range(n):
        x, y, a, L = rng.random() * N, rng.random() * N, a0 + (rng.random() - .5) * da, l0 + rng.random() ** p * (l1 - l0); k = np.arange(0, L, .5); c = (rng.random() - .5) * courbe; o = onde * np.sin(k * .09 + a * 9)
        d = c * k * k + o; Xs = x + np.cos(a) * k - np.sin(a) * d; Ys = y + np.sin(a) * k + np.cos(a) * d; w = np.sin(np.pi * k / max(L, 1)) ** .5 * (.15 + rng.random() ** 2.4)
        i, j = np.floor(Xs).astype(int), np.floor(Ys).astype(int); u, v = Xs - i, Ys - j
        for di, dj, q in ((0, 0, (1 - u) * (1 - v)), (1, 0, u * (1 - v)), (0, 1, (1 - u) * v), (1, 1, u * v)): np.maximum.at(h, ((j + dj) % N, (i + di) % N), w * q)
    return flou(h, ep) * (1 + ep * 1.4)
def worley(n):
    """Distances aux deux germes les plus proches, numéro du plus proche. Chaque germe n'est comparé qu'à son voisinage."""
    p = rng.random((n, 2)) * N; a = np.full((N, N), 1e9, np.float32); b = a.copy(); num = np.zeros((N, N), int); R = int(min(N / 2 - 1, 5.5 * N / n ** .5)); V, U = np.mgrid[-R:R + 1, -R:R + 1]
    for i, (px, py) in enumerate(p):
        x, y = int(px), int(py); d = np.hypot(U + x - px, V + y - py).astype(np.float32); q = (y + V) % N, (x + U) % N; A = a[q]; g = d < A; b[q] = np.where(g, A, np.minimum(b[q], d)); num[q] = np.where(g, i, num[q]); a[q] = np.minimum(A, d)
    return a, b, num
def tordre(a, dx, dy):
    x, y = X + dx, Y + dy; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - x0, y - y0; g = lambda i, j: a[i % N, j % N]
    return (g(y0, x0) * (1 - u) + g(y0, x0 + 1) * u) * (1 - v) + (g(y0 + 1, x0) * (1 - u) + g(y0 + 1, x0 + 1) * u) * v
def uniforme(h): o = np.empty(N * N); o[np.argsort(h, axis=None)] = np.linspace(0, 1, N * N); return o.reshape(N, N)
def ecrire(nom, h, t, q=68, uni=False):
    """h : relief en pixels de haut ; ramené à un écart-type fixe, sauf champ uniforme."""
    H = h if uni else .5 + np.tanh(norme(h) * .5) * .5
    T = np.asarray(Image.fromarray(np.clip(t, 0, 1).astype(np.float32)).resize((512, 512), Image.BOX))
    im = np.zeros((N, 1536), np.uint8) + 128; im[:, :N] = np.clip(H * 255 + .5, 0, 255); im[:512, N:] = T * 255 + .5
    Image.fromarray(im, 'L').save(OUT + 'm_' + nom + '.webp', quality=q, method=6); import os; print(nom, os.path.getsize(OUT + 'm_' + nom + '.webp') // 1024, 'Ko')
def fissures(nb, l0, l1, virage=.07, ep=.8):
    h = np.zeros((N, N))
    for _ in range(nb):
        x, y, a = rng.random() * N, rng.random() * N, rng.random() * 6.28
        for i in range(int(l0 + rng.random() * (l1 - l0))): a += rng.standard_normal() * virage; x += np.cos(a); y += np.sin(a); h[int(y) % N, int(x) % N] = 1
    return np.clip(flou(h, ep) * 2.6, 0, 1)

def beton():  # laitance, sable qui affleure par plaques, bulles d'air, cheveux
    fin = bande(90, 420, .4); moyen = bande(18, 90, .9); large = bande(3, 12, .6); sable, qs = points(5200, 1.4, 4.2, .8); nu = 1 / (1 + np.exp(-(large - .5) * 3.2)); bulles, _ = points(230, 1.6, 15, 1, 5.5); tr = flou(bulles, .7); fis = fissures(4, 260, 960)
    ecrire('beton', flou(np.maximum(fin * .16 + moyen * .42 + sable * nu * .55 - tr * .85 - fis * 1.1, -6), .5), .5 + .05 * fin + .035 * moyen + nu * np.clip(sable, 0, 1) * (qs - .5) * .5 - .34 * np.clip(tr / 5, 0, 1) - .2 * fis + .03 * large)
def metal():  # tôle nue : rayures en tous sens, quelques-unes profondes, piqûres
    r = traits(640, 30, 640) + traits(26, 200, 1000, ep=1.1) * 1.6; piq, _ = points(420, 1.1, 4.5, 1, 4)
    ecrire('metal', bande(40, 300, .3) * .07 + bande(6, 30, 1) * .18 - r * 1.5 - piq * .4, .5 + r * .36 - np.clip(piq / 3, 0, 1) * .25 + bande(4, 40, .8) * .05)
def bois():  # fil selon x : cernes de bois d'été, pores couchés, fibres, fentes
    v = Y + 26 * bande(1, 5, 1.4, 4) + 5 * bande(3, 24, 1.2, 6); nb = 46; ph = v / N * nb + .9 * bande(1, 7, .6, 6); d = ph - np.floor(ph); ete = ss(.35, .93, d) * (1 - ss(.95, 1, d)); force = .55 + .45 * np.tanh(bande(1, 6, .5, 5)); cer = ete * force
    fib = bande(70, 500, .35, 22); fib2 = bande(24, 160, .7, 14); pores = traits(5200, 8, 70, 0, .05, 0, 2.4, .55); fente = traits(34, 120, 900, 0, .03, 0, 1.6, .7, .8)
    ecrire('bois', cer * 1.5 + fib * .30 + fib2 * .26 - pores * 1.6 - np.clip(fente * 1.6, 0, 1) * 4.2, .56 - .20 * cer + .055 * fib + .05 * fib2 - .30 * np.clip(pores, 0, 1) - .42 * np.clip(fente * 1.5, 0, 1) + .03 * bande(1, 5, 1, 3))
def peinture():  # peau d'orange tendue, grains de poussière pris dedans, micro-rayures, coulure légère
    peau = bande(22, 46, .2); long = bande(4, 12, .6); gr, _ = points(150, 1.2, 4.6, 1, 3, plat=1); r = traits(110, 20, 260, ep=.5) * .55
    ecrire('peinture', peau * .50 + long * .45 + bande(160, 420, .2) * .035 + gr * .75 - r * .85, .5 + r * .22 - np.clip(gr / 3, 0, 1) * .22 + bande(3, 30, 1) * .05 + bande(100, 400, .2) * .012)
def toile():  # armure toile, fils inégaux, boutons ; 64 fils par tuile
    n = 64; u = X / N * n + .16 * bande(2, 12, .8, 1, 3); v = Y / N * n + .16 * bande(2, 12, .8, 3, 1); iu, iv = np.floor(u), np.floor(v); a, b = u - iu, v - iv; dam = (iu + iv) % 2; gu, gv = rng.random(n) * .5 + .75, rng.random(n) * .5 + .75; Gu, Gv = gu[iu.astype(int) % n], gv[iv.astype(int) % n]
    ch = np.sqrt(np.maximum(0, 1 - ((a - .5) / (.47 * Gu)) ** 2)); tr = np.sqrt(np.maximum(0, 1 - ((b - .5) / (.47 * Gv)) ** 2)); hc = ch * (.55 + .45 * np.sin(np.pi * b)) * np.where(dam == 0, 1, .45); ht = tr * (.55 + .45 * np.sin(np.pi * a)) * np.where(dam == 0, .45, 1)
    h = np.maximum(hc, ht); tors = np.where(hc > ht, np.sin((b * 3 + a * 1.6) * 6.28), np.sin((a * 3 + b * 1.6) * 6.28)); duv = traits(900, 14, 90, 0, 6.28, .02, 2, .5, 1.2); q = np.where(hc > ht, Gu, Gv) - 1
    ecrire('toile', h * 5 + tors * h * .28 + bande(140, 460, .2) * .2 + duv * .9, .30 + .30 * h + .20 * q + tors * h * .035 + duv * .15 + .03 * bande(2, 9, .6))
def grain():  # minéral : grains serrés de toutes tailles, creux entre eux, mica
    h1, q1 = points(15000, 2.0, 6.5, 1, 1.4); h2, q2 = points(900, 6, 17, .62, 2.4); h = np.maximum(h1, h2); q = np.where(h2 > h1, q2, q1); w = ss(0, 2, h)
    ecrire('grain', flou(h, .5) + bande(120, 420, .3) * .28 + bande(6, 30, .8) * .7, .5 + (q - .5) * .62 * w - .20 * (1 - w) + bande(100, 420, .3) * .035)
def papier():  # feutrage de fibres, nuages de pâte
    f = traits(4200, 18, 150, 0, 6.28, .012, 1.4, .6, .8); g = traits(3000, 18, 110, 0, 6.28, .012, 1.4, .6, .8)
    ecrire('papier', f * 1.0 - g * .8 + bande(20, 120, .7) * .35 + bande(150, 460, .2) * .16, .5 + f * .10 - g * .12 + bande(8, 40, .7) * .035 + (points(130, .8, 2.4, 1)[0] > .6) * -.16)
def gomme():  # grain moulé : cellules bombées, sillons, usure brillante, poussière
    a, b, num = worley(1500); s = tordre(b - a, bande(20, 80, .5) * 1.6, bande(20, 80, .5) * 1.6); c = ss(0, 7, s); r = traits(170, 20, 300, ep=.6); po, _ = points(500, .9, 2.8, 1, 3)
    ecrire('gomme', c * 2.4 + bande(100, 420, .3) * .30 - r * 1.0 + po * .5, .44 + .08 * c + r * .16 + np.clip(po / 2, 0, 1) * .20 + bande(3, 40, .8) * .045)
def brosse():  # métal brossé selon x, traits très longs
    l = bande(60, 512, .15, 70); m = bande(12, 120, .5, 40); r = traits(90, 60, 700, 0, .35, .0004, 2, .6); ecrire('brosse', l * .5 + m * .3 - r * 1.1, .5 + l * .06 + m * .035 + r * .22)
def eclats():  # champ de seuil réparti de 0 à 1 : la peinture saute où le champ dépasse 1 - usure ; éclats anguleux, groupés, petits autour des grands
    a, b, num = worley(420); v = rng.random(420)[num]; a2, b2, n2 = worley(2600); v2 = rng.random(2600)[n2]; bord = np.minimum((b - a) / 14, 1); bord2 = np.minimum((b2 - a2) / 6, 1)
    h = 1.25 * norme(bande(3, 14, .7)) + .85 * norme(flou(v, 1.5)) + .28 * bord + .55 * norme(flou(v2, 1.0)) + .16 * bord2 + .22 * bande(50, 300, .6); h = tordre(h, bande(30, 160, .6) * 2, bande(30, 160, .6) * 2)
    ecrire('eclats', uniforme(flou(h, .6)), .5 + .13 * bande(6, 60, .7) + .08 * bande(80, 400, .2), 74, True)
TOUS = [beton, metal, bois, peinture, toile, grain, papier, gomme, brosse, eclats]
if __name__ == '__main__':
    for i, f in enumerate(TOUS):
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: rng = np.random.default_rng(70 + i); f()
