"""Volumes du visage : champ de distance (mm). Repère du jeu : x droite du personnage, y haut, visage vers -z, origine au creux du cou.
Tout est écrit à la main d'après des proportions courantes d'homme adulte (tête 232 mm, largeur 153, zygomas 140, nez 50, étage inférieur 70)."""
import numpy as np
A = lambda *v: np.array(v, float)
def rot(rx=0, ry=0, rz=0):
    a, b, c = np.radians([rx, ry, rz]); X = np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); Y = np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]); Z = np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]); return Z @ Y @ X
def ell(p, c, r, R=None):
    q = p - np.asarray(c, p.dtype)
    if R is not None: q = q @ np.asarray(R, p.dtype)
    r = np.asarray(r, p.dtype); k0 = np.sqrt(((q / r) ** 2).sum(-1)) + 1e-6; k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1)) + 1e-9; return k0 * (k0 - 1) / k1
def cap(p, a, b, ra, rb=None):
    a = np.asarray(a, p.dtype); b = np.asarray(b, p.dtype); rb = ra if rb is None else rb; ba = b - a; t = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1); return np.sqrt(((p - a - t[..., None] * ba) ** 2).sum(-1)) - (ra + (rb - ra) * t)
def su(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def sc(a, b, k): h = np.maximum(k - np.abs(a + b), 0) / k; return np.maximum(a, -b) + h * h * k * .25   # a moins b
OEIL = A(32, 216.6, -56.2); R_OEIL = 12.0
def champ(P, nez=True):
    """P : (n,3) en mm, symétrique en x."""
    p = P.copy(); x2 = p[..., 0] ** 2; p[..., 0] = np.sqrt(x2 + 49) - 7 * np.exp(-x2 / 98); fin = p.copy(); fin[..., 0] = np.sqrt(x2 + 4) - 2 * np.exp(-x2 / 8)      # |x| arrondi : pas d'arête au milieu
    # --- crâne
    d = ell(p, (0, 256, 17), (75.5, 77, 96))
    d = su(d, ell(p, (27, 259, -40), (35, 38, 38)), 24)
    d = su(d, ell(p, (0, 222, 62), (62, 52, 50)), 26)
    # --- massif facial
    f = ell(p, (0, 186, -20), (52, 60, 58))
    f = su(f, ell(p, (0, 158, -45), (33, 34, 43.5)), 16)                    # maxillaire, arcade dentaire
    f = su(f, ell(p, (45.5, 195, -43), (17.5, 12.5, 18), rot(0, -38, 8)), 24)    # pommette
    f = su(f, cap(p, (52, 199, -40), (62, 203, 6), 7.5, 6.5), 28)                 # arcade zygomatique
    f = su(f, ell(p, (33.5, 164, -43), (19.5, 26, 23), rot(0, -25, 0)), 24)        # joue
    # --- mandibule
    f = su(f, cap(p, (12, 113, -62), (38, 130, -4), 10, 9.5), 24)
    f = su(f, cap(p, (40, 131, -2), (56, 188, 10), 9, 8), 24)
    f = su(f, ell(p, (0, 115.5, -65), (20, 14.5, 19.5)), 11)                # menton
    f = su(f, ell(p, (38, 163, -12), (11, 30, 21), rot(-14, -10, 8)), 28)   # masséter
    f = su(f, ell(p, (0, 122, -30), (31, 21, 42)), 20)
    d = su(d, f, 14)
    # --- arcades sourcilières
    d = su(d, cap(p, (7, 229, -73.5), (30, 236, -69.5), 8, 7.5), 10)
    d = su(d, cap(p, (30, 236, -69.5), (50, 232, -53), 7.5, 7), 10)
    d = su(d, cap(p, (50, 232, -53), (53, 212, -45), 7, 6.5), 9)
    # --- orbites
    d = sc(d, ell(p, (33.5, 219.0, -80), (16.5, 9.5, 9.5)), 12)
    # --- tempes creusées
    d = sc(d, ell(p, (91, 238, -42), (22, 28, 36)), 30)
    # --- cou : colonne, sterno-cléido-mastoïdiens, larynx, trapèzes
    n = cap(p, (0, -40, 66), (0, 140, 26), 57, 47)
    n = su(n, cap(p, (62, 188, 34), (13, 4, 9), 10, 7.5), 13)
    n = su(n, cap(p, (22, 214, 62), (21, 70, 64), 33, 33), 20)
    n = su(n, cap(p, (58, 196, 34), (50, 150, 34), 12, 14), 18)
    n = su(n, ell(p, (0, 66, -11), (11, 16, 11), rot(12)), 13)
    n = su(n, cap(p, (0, 48, -4), (0, 10, 10), 9, 9), 14)
    n = su(n, cap(p, (22, 85, 66), (130, -30, 58), 22, 24), 40)
    n = su(n, cap(p, (22, -14, 6), (130, 2, 34), 9, 9), 22)
    d = su(d, n, 20)
    if not nez: return d
    # --- nez
    p = fin
    z = cap(p, (0, 224, -71.5), (0, 205, -84), 6.2, 6.6)
    z = su(z, cap(p, (0, 205, -84), (0, 187, -95), 6.6, 7.8), 8)
    z = su(z, ell(p, (0, 195, -72.5), (15.5, 27, 16.5)), 16)
    z = su(z, su(ell(p, (2.8, 183.8, -96.6), (6.6, 6.9, 8.6)), ell(p, (0, 183.4, -97.4), (6.6, 6.6, 8.4)), 5), 7)
    z = su(z, ell(p, (11.4, 179.8, -87.8), (5.6, 7.4, 11.4), rot(6, -27, 0)), 8)
    z = su(z, cap(p, (0, 176, -99), (0, 172.5, -88), 3.4, 4.2), 5)
    d = su(d, z, 6.5)
    d = sc(d, cap(p, (15.2, 189.5, -84.5), (20.6, 184, -80.5), 1.5, 1.9), 4.5); d = sc(d, cap(p, (20.6, 184, -80.5), (20.8, 175, -78.5), 1.9, 1.6), 4)       # sillon de l'aile
    d = sc(d, cap(p, (0, 169, -96.5), (0, 161, -98), 4.0, 4.6), 5)          # philtrum
    # --- sillons : nasogénien, marionnette, sous-labial
    for a, b, r, k in ((( 20, 183, -80.5), (31, 168, -81), 6.2, 9), ((31, 168, -81), (36, 151, -76.5), 5.6, 11), ((31, 143, -78), (30, 128, -76), 5.5, 9), ((0, 133.5, -93.5), (16, 131.5, -88.5), 6.6, 10), ((23, 203, -80), (39, 193, -80), 6.5, 11)): d = sc(d, cap(p, a, b, r), k)
    return d
def normale(p, e=.35, f=champ):
    g = np.empty_like(p); 
    for i in range(3): q = p.copy(); q[..., i] += e; r = p.copy(); r[..., i] -= e; g[..., i] = f(q) - f(r)
    return g / (np.linalg.norm(g, axis=-1, keepdims=True) + 1e-9)
def poser(p, n=4, f=champ):
    p = p.copy()
    for _ in range(n): p -= np.clip(f(p), -8, 8)[..., None] * .9 * normale(p, .5, f)
    return p
def rayon(o, d, t0=210, f=champ, pas=70):
    """Depuis l'extérieur vers l'origine o, le long de -d."""
    t = np.full(len(o), float(t0))
    for _ in range(pas): t -= np.clip(f(o + d * t[:, None]), -6, 40) * .8
    return o + d * t[:, None]
def devant(x, y, z0=-150, f=champ):
    p = np.stack([x, y, np.full_like(x, z0)], -1)
    for _ in range(70): p[:, 2] += np.clip(f(p), -4, 30) * .75
    return p
