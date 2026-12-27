"""Maillage du visage : grille à boucles (paupières, lèvres, narines, oreilles) posée sur les volumes. Tout en numpy, en mm, moitié droite puis symétrie."""
import numpy as np
from volumes import *
NU, NV = 44, 79
OE = (2, 13, 50, 60); BO = (0, 9, 27, 39); NA = (1, 6, 41, 46); OR = (25, 33, 45, 61)   # colonnes, rangées des fenêtres
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def courbe(pts, n, ferme=False, t=None):
    """Catmull-Rom, réparti à longueur égale (ou aux paramètres t)."""
    P = np.asarray(pts, float); Q = np.vstack([P[-1], P, P[0], P[1]]) if ferme else np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); S = []
    for i in range(1, len(Q) - 2):
        u = np.linspace(0, 1, 40, endpoint=False)[:, None]; a, b, c, d = Q[i-1:i+3]; S.append(.5 * (2*b + (c-a)*u + (2*a-5*b+4*c-d)*u*u + (3*b-a-3*c+d)*u**3))
    S = np.vstack(S + [Q[-2][None]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]; L /= L[-1]; t = np.linspace(0, 1, n, endpoint=not ferme) if t is None else np.asarray(t); return np.stack([np.interp(t, L, S[:, k]) for k in range(S.shape[1])], -1)
def anneau(f, moitie=False):
    c0, c1, r0, r1 = f
    if moitie: return [(i, r0) for i in range(c0, c1)] + [(c1, j) for j in range(r0, r1)] + [(i, r1) for i in range(c1, c0 - 1, -1)]
    m = (r0 + r1) // 2; return [(c0, j) for j in range(m, r1)] + [(i, r1) for i in range(c0, c1)] + [(c1, j) for j in range(r1, r0, -1)] + [(i, r0) for i in range(c1, c0, -1)] + [(c0, j) for j in range(r0, m)]

class Forme:
    def __init__(s): s.P = []; s.Q = []; s.info = []; s.fixe = []; s.colle = []
    def pt(s, p, zone, k=0, t=0., fixe=False, colle=1.): s.P.append(np.asarray(p, float)); s.info.append((zone, k, t)); s.fixe.append(fixe); s.colle.append(colle); return len(s.P) - 1

def initiale():
    """Points de départ : rayons partant de l'axe du crâne."""
    j = np.arange(NV + 1.); i = np.arange(NU + 1.)
    KJ = [0, 13, 15, 17, 22, 27, 39, 41, 46, 50, 60, 69, 79]
    yoF = np.interp(j, KJ, [-25, 66, 95, 130, 130, 130, 170, 173, 183, 196, 240, 272, 276]); elF = np.interp(j, KJ, [0, 0, -22, -43, -17, -2, 0, 0, 0, 0, 0, 12, 90])
    yoB = np.interp(j, KJ, [-25, 50, 57, 64, 84, 105, 150, 156, 164, 176, 212, 246, 276]); elB = np.interp(j, KJ, [0] * 11 + [6, 90])
    th = np.zeros((NV + 1, NU + 1))
    for jj in range(NV + 1):
        nez = lisse(38, 42, jj) * (1 - lisse(47, 54, jj)); a = np.interp(i, [0, 2, 9, 13, 25, 33, 44], [0, 6.3, 27, 39, 86, 113, 180]); b = np.interp(i, [0, 1, 6, 7, 9, 13, 25, 33, 44], [0, 2, 9, 11.5, 18, 35, 86, 113, 180]); th[jj] = a + (b - a) * nez
    w = lisse(35, 125, th); yo = yoF[:, None] * (1 - w) + yoB[:, None] * w; el = np.radians(elF[:, None] * (1 - w) + elB[:, None] * w); t = np.radians(th)
    zax = 15 + 27 * (1 - lisse(40, 120, yo)); o = np.stack([0 * yo, yo, zax], -1).reshape(-1, 3); d = np.stack([np.sin(t) * np.cos(el), np.sin(el), -np.cos(t) * np.cos(el)], -1).reshape(-1, 3)
    return rayon(o, d).reshape(NV + 1, NU + 1, 3)

# ---------- paupières
CM, CL = A(15.6, 215.3, -64.4), A(44.4, 217.4, -59.4)
def pousse(p, R): d = p - OEIL; l = np.linalg.norm(d, axis=-1, keepdims=True); return OEIL + d * np.maximum(1, np.reshape(R, (-1, 1)) / l)
def marge(ouv=0.):
    """42 points du bord libre : canthus interne, paupière haute, canthus externe, paupière basse."""
    h = courbe([CM, (18.2, 217.0, -67.5), (23, 219.5, -69), (30, 220.7, -69.5), (37, 220.1, -68.5), (42, 218.6, -65), CL], 22); b = courbe([CL, (41.5, 214.7, -65), (36, 212.2, -68), (30, 211.6, -69), (23.5, 212.6, -68.5), (18.6, 214.1, -67), CM], 22); m = np.vstack([h[:-1], b[:-1]]); r = np.hypot(m[:, 0] - OEIL[0], m[:, 1] - OEIL[1]); zs = OEIL[2] - np.sqrt(np.maximum((R_OEIL + .25) ** 2 - r * r, 20)); m[:, 2] += (zs - m[:, 2]) * (1 - lisse(7.5, 13, r)); return pousse(m, R_OEIL + .25)
def boucles_oeil(bord):
    M = marge(); n = len(M); c = A(30.5, 216.6, 0); T = np.roll(M, -1, 0) - np.roll(M, 1, 0); N = np.stack([-T[:, 1], T[:, 0], 0 * T[:, 0]], -1); N /= np.linalg.norm(N, axis=1, keepdims=True)
    haut = np.zeros(n); haut[:22] = np.sin(np.linspace(0, np.pi, 22)); bas = np.zeros(n); bas[21:] = np.sin(np.linspace(0, np.pi, n - 21)); a = np.arange(n) / 21.; ext = np.clip(1 - np.abs(a - 1) * 2.2, 0, 1); it = np.clip(1 - np.minimum(a, 2 - a) * 2.2, 0, 1)
    # le canthus interne s'étire vers le nez, l'externe vers la tempe
    L = []; ex = np.clip((haut + bas) * 1.4 - .15, 0, 1)[:, None]
    def f(d, R, dz=0.): p = M + N * np.reshape(d, (-1, 1)) + A(0, 0, 1) * np.reshape(dz, (-1, 1)); v = p - OEIL; l = np.linalg.norm(v, axis=1, keepdims=True); R = np.broadcast_to(np.reshape(R, (-1, 1)), l.shape); L.append(OEIL + v / l * (np.maximum(l, R) * (1 - ex) + R * ex))
    u = lambda x, y, z: x * haut + y * bas + z * (1 - haut - bas)
    f(-0. + u(5, 5, 1.5), 11.6, u(0, 0, 5)); f(u(2.2, 2.2, .6), 12.1, u(0, 0, 2)); f(0 * a, 12.25)           # conjonctive, arête interne
    f(u(.25, .35, .2), 13.6, -u(0, 0, .8)); f(u(.9, 1.1, .8), 14.35, -u(0, 0, .9)); f(u(2.3, 2.8, 2.2), np.where(haut > 0, 14.75, 14.6), -u(0, 0, .6)); f(u(3.9, 5.0, 3.8), np.where(haut > 0, 14.9, 14.4), u(0, 0, .3))
    f(u(5.6, 7.2, 5.4), np.where(haut > 0, 14.3 + .6 * (1 - haut), 14.7), u(0, 0, 1.2))                     # pli de la paupière haute
    f(u(4.7, 9.4, 7.0), np.where(haut > 0, 16.2, 15.6), u(0, 0, 2.2)); f(u(6.2, 11.5, 8.8), np.where(haut > 0, 18.0, 16.8), u(0, 0, 3.2))
    wm = np.maximum(np.where(a <= 1, 1 - lisse(.08, .5, a), lisse(1.7, 2, a)), 0)[:, None]          # côté du nez : le pli meurt sur l'os
    for k, w in ((7, .35), (8, .7), (9, 1.)): L[k] += (poser(L[k], 4) - L[k]) * np.maximum(wm, (bas > 0)[:, None] * .75) * w
    im = np.maximum(lisse(0, .8, it), 0)[:, None]; v = M - OEIL + A(0, 0, -3.); v = OEIL + v / np.linalg.norm(v, axis=1, keepdims=True) * 11.8   # conjonctive et caroncule : du canthus au globe
    for k, w in ((0, 1.), (1, .5), (2, .10)): c = M + (v - M) * w; c[:, 2] -= 1.1 * np.sin(w * np.pi); L[k] = L[k] + (c - L[k]) * im
    return M, L, haut, bas

# ---------- lèvres
def boucles_bouche():
    """31 points du milieu du bas au milieu du haut, commissure au 16e. Le relief suit l'arcade dentaire (surface des volumes)."""
    s = np.abs(np.linspace(1, -1, 31)); q = 1 - s; basb = np.arange(31) <= 15; t = np.where(basb, np.arange(31) / 15., (30 - np.arange(31)) / 15.); X = 24.8 * np.sin(t * np.pi / 2) ** .92
    arc = lambda x, y: devant(x, y)[:, 2]
    xs = X; zs = np.interp(xs, [0, 6, 12, 18, 22, 26.5], [0, .5, 2.2, 5.6, 9.0, 14.2])        # recul le long de l'arcade
    corner = lisse(.55, 1, t); Y = lambda h, b: np.where(basb, b, h)
    def bande(yh, yb, zh, zb, xk=1.): return np.stack([xs * xk, Y(yh, yb), Y(zh, zb) + zs], -1)
    c = 1 - corner; ys = 152.1 - 1.5 * lisse(.45, 1, t) - .7 * np.exp(-(t / .16) ** 2) + .5 * np.exp(-((t - .33) / .16) ** 2); yc = 150.4
    bow = np.interp(xs, [0, 3, 6, 10, 16, 22, 26.5], [157.7, 158.9, 159.6, 158.8, 156.0, 152.7, 150.6]); low = np.interp(xs, [0, 5, 10, 16, 22, 26.5], [143.9, 144.0, 144.8, 146.6, 148.8, 150.2]); mil = ys
    m = lambda a, b, k: a + (b - a) * k
    L = [bande(ys + 5 * c, ys - 5 * c, -70 - 0 * t, -70 - 0 * t, .82), bande(ys + 3.4 * c + .3, ys - 3.4 * c - .3, -78 - 0 * t, -78 - 0 * t, .92), bande(ys + 1.2 * c, ys - 1.2 * c, -82.5 + 0 * t, -82.5 + 0 * t, .97),
         bande(ys + .10, ys - .10, -86.5 + 0 * t, -86.2 + 0 * t, .99), bande(ys + .25, ys - .25, -89.2 + 1.2 * corner, -88.6 + 1.0 * corner), bande(m(ys, bow, .28), m(ys, low, .25), -91.4 + 2.6 * corner, -90.4 + 2.0 * corner),
         bande(m(ys, bow, .62), m(ys, low, .6), -91.9 + 2.9 * corner, -90.4 + 2.2 * corner), bande(bow, low, -90.9 + 2.2 * corner, -87.0 + .2 * corner), ]
    return L, t, basb

# ---------- oreille : relief sculpté dans son plan
O0 = A(69.5, 202, 11); INC = np.radians(13); OUV = np.radians(18)
B_ = A(0, np.cos(INC), np.sin(INC)); A_ = A(np.sin(OUV), 0, 0) + np.cos(OUV) * A(0, -np.sin(INC), np.cos(INC)); N_ = np.cross(B_, A_); N_ /= np.linalg.norm(N_); N_ *= np.sign(N_[0])
CONT = [(-1, -27), (3, -33), (9, -34.5), (15, -31), (19, -24), (24, -14), (30, -2), (34, 11), (34, 22), (28, 30), (18, 33.5), (8, 31), (1, 24), (-2.5, 14), (-4, 4), (-4, -6), (-3, -17)]
def dseg(p, L):
    L = np.asarray(L, float); d = np.full(len(p), 1e9)
    for a, b in zip(L[:-1], L[1:]): ba = b - a; t = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1); d = np.minimum(d, np.linalg.norm(p - a - t[:, None] * ba, axis=1))
    return d
_c = courbe(CONT, 120, True); g_ = lambda d, r: np.exp(-(d / r) ** 2)
def relief_oreille(q):
    """q (n,2) dans le plan de l'oreille -> hauteur (mm) au-dessus du plan."""
    cc = np.vstack([_c, _c[:1]]); d = dseg(q, cc); av = lisse(2, -3, q[:, 0]) if False else 1 - lisse(-3, 3, q[:, 0]); lob = 1 - lisse(-26, -18, q[:, 1])
    h = 2.6 * g_(d - 2.6, 2.4) * (1 - av) * (1 - lob * .8)                                       # hélix
    h -= 2.6 * g_(d - 7.2, 2.6) * (1 - av) * (1 - lob)                                           # gouttière
    h += np.maximum(np.maximum(4.2 * g_(dseg(q, [(11, -17), (17, -10), (20.5, 0), (21, 9), (18, 17)]), 3.6), 3.0 * g_(dseg(q, [(18, 17), (17, 25)]), 3.0)), 3.2 * g_(dseg(q, [(18, 15), (9, 18.5)]), 2.6))   # anthélix
    h -= 11.5 * g_(np.linalg.norm((q - (8.5, -3.5)) / (1, 1.25), axis=1), 8.0) + 5 * g_(np.linalg.norm((q - (11, 9)) / (1.3, .8), axis=1), 5.5) + 4 * g_(np.linalg.norm(q - (5, -4), axis=1), 3.6)     # conque
    h += 5.0 * g_(np.linalg.norm((q - (-.5, -3)) / (.75, 1.2), axis=1), 4.6) + 4.2 * g_(np.linalg.norm(q - (8.5, -16.5), axis=1), 3.6)              # tragus, antitragus
    h += 4.0 * g_(dseg(q, [(0, 20), (2, 10), (8, 3.5)]), 2.5)                                   # racine de l'hélix
    return h + 1.2 * lob * (1 - av)
def plan_oreille(q, h): return O0 + q[:, :1] * A_ + q[:, 1:2] * B_ + h[:, None] * N_
def boucles_oreille(n):
    """Boucle racine puis dos, bord, avers jusqu'au conduit ; t = 0 au milieu de l'avant, en montant."""
    dep = CONT.index((-4, 4)); O = courbe((CONT[dep:] + CONT[:dep])[::-1], n, True); O = np.roll(O[::-1], 0, 0); 
    if O[2, 1] < O[0, 1]: O = np.vstack([O[:1], O[:0:-1]])
    av = 1 - lisse(-2, 9, O[:, 0]); C = A(7, -3.5); R = C + (O - C) * np.stack([.35 + .60 * av, .86 + .1 * av], -1); R[:, 0] = R[:, 0] * (1 - .0) + 1.0 * (1 - av)
    rac = plan_oreille(R, 0 * R[:, 0]); rac = poser(np.stack([rac[:, 0], rac[:, 1], rac[:, 2]], -1), 6)
    L = [rac]; f = lambda k, h: C + (O - C) * k
    bordh = relief_oreille(O); b1 = plan_oreille(O + (C - O) * .06, bordh * .3 - 3.2 * (1 - av)); L.append(rac + (b1 - rac) * .5 + N_ * (-1.2 * (1 - av))[:, None]); L.append(b1); L.append(plan_oreille(O, bordh - .2))
    E = [O]
    for k in (.955, .90, .84, .77, .69, .60, .50, .40, .29, .18, .08): q = f(k, 0); L.append(plan_oreille(q, relief_oreille(q))); E.append(q)
    return L, E, av

def construire(iters=140, bavard=True):
    F = Forme(); G = initiale(); ident = -np.ones((NV + 1, NU + 1), int); trou = np.zeros((NV, NU), bool); dedans = np.zeros((NV + 1, NU + 1), bool)
    for c0, c1, r0, r1 in (OE, BO, NA, OR): trou[r0:r1, c0:c1] = True; dedans[r0+1:r1, (c0 if c0 == 0 else c0 + 1):c1] = True
    for j in range(NV + 1):
        for i in range(NU + 1):
            if not dedans[j, i]: ident[j, i] = F.pt(G[j, i], 'peau', j, i / NU) if j < NV or i == 0 else ident[j, 0]
    F.grille = ident
    for j in range(NV):
        for i in range(NU):
            if not trou[j, i]: F.Q.append((ident[j, i], ident[j, i+1], ident[j+1, i+1], ident[j+1, i]))
    def ruban(a, b, ferme=True):
        n = len(a)
        for k in range(n if ferme else n - 1): m = (k + 1) % n; F.Q.append((a[k], a[m], b[m], b[k]))
    # --- œil
    ro = [ident[j, i] for i, j in anneau(OE)]; M, L, h, b = boucles_oeil(None); F.oeil = []; prev = ro
    B0 = np.array([F.P[k] for k in ro]); ext = L[-1]
    for w in (.75, .5, .25): p = poser(ext + (B0 - ext) * w); z = [F.pt(q, 'oeil', 20 + int(w * 4), k / 42) for k, q in enumerate(p)]; ruban(prev, z); prev = z; F.oeil.append(z)
    for k in range(len(L) - 1, -1, -1): z = [F.pt(q, 'oeil', k, m / 42, True) for m, q in enumerate(L[k])]; ruban(prev, z); prev = z; F.oeil.append(z)
    # --- bouche
    rb = [ident[j, i] for i, j in anneau(BO, True)]; L, t, basb = boucles_bouche(); F.bouche = []; prev = rb; B0 = np.array([F.P[k] for k in rb]); ext = L[-1]; ext2 = devant(ext[:, 0], ext[:, 1]); zd = np.clip(ext2[:, 2] , -99, -60)
    for w in (.72, .45, .2): p = poser(ext + (B0 - ext) * w); p[[0, -1], 0] = 0; z = [F.pt(q, 'bouche', 20 + int(w * 4), k / 30) for k, q in enumerate(p)]; ruban(prev, z, False); prev = z; F.bouche.append(z)
    for k in range(len(L) - 1, -1, -1): z = [F.pt(q, 'bouche', k, m / 30, True) for m, q in enumerate(L[k])]; ruban(prev, z, False); prev = z; F.bouche.append(z)
    # --- narine
    rn = [ident[j, i] for i, j in anneau((NA[0], NA[1], NA[2], NA[3]))]; nn = len(rn); a = np.pi - np.arange(nn) / nn * 2 * np.pi; prev = rn
    c = A(7.9, 0, -90.8); rx, rz = 4.5, 6.8; ang = np.radians(20); ex = np.cos(a) * rx; ez = -np.sin(a) * rz; x = c[0] + ex * np.cos(ang) + ez * np.sin(ang) * -1; z_ = c[2] + ex * np.sin(ang) * -1 + ez * np.cos(ang)
    p = np.stack([x, np.full(nn, 160.), z_], -1)
    p[:, 1] = 173.6 + (-85 - p[:, 2]) * .22 
    p = poser(p, 4); print('narine', p.min(0).round(1), p.max(0).round(1))
    F.narine = p; F.nar = []; R0 = np.array([F.P[k] for k in rn]); cn = p.mean(0)
    for w in (.62, .30): z = [F.pt(q, 'narine', 5, m / nn) for m, q in enumerate(poser(p + (R0 - p) * w, 2))]; ruban(prev, z); prev = z; F.nar.append(z)
    q = cn + (p - cn) * 1.16 + A(0, .5, 0); z = [F.pt(v, 'narine', 4, m / nn, True) for m, v in enumerate(q)]; ruban(prev, z); prev = z; F.nar.append(z)
    for e, dy, dz in ((1., 0., 0), (.86, 1.6, 0), (.74, 4.5, 1.5), (.66, 8.5, 4), (.4, 11, 6)): q = A(p[:, 0].mean(), 0, p[:, 2].mean()); r = p.copy(); r[:, 0] = q[0] + (p[:, 0] - q[0]) * e; r[:, 2] = q[2] + (p[:, 2] - q[2]) * e + dz; r[:, 1] = p[:, 1] * .6 + p[:, 1].mean() * .4 + dy; z = [F.pt(v, 'narine', 0, m / nn, True) for m, v in enumerate(r)]; ruban(prev, z); prev = z; F.nar.append(z)
    m = F.pt(np.mean([F.P[k] for k in prev], 0) + A(0, 1, 1), 'narine', 1, 0, True)
    for k in range(0, nn, 2): F.Q.append((prev[k], prev[(k+1) % nn], prev[(k+2) % nn], m))
    # --- oreille
    re = [ident[j, i] for i, j in anneau(OR)]; n = len(re); L, E, av = boucles_oreille(n); prev = re; F.oreille = []; F.eq = {}
    for m, k in enumerate(re): F.P[k] = L[0][m]; F.fixe[k] = True
    for k in range(1, len(L)):
        z = [F.pt(q, 'oreille', k, m / n, True) for m, q in enumerate(L[k])]; ruban(prev, z); prev = z; F.oreille.append(z)
        if k >= 3:
            for m, v in enumerate(z): F.eq[v] = E[k - 3][m]
    m = F.pt(np.mean([F.P[k] for k in prev], 0) - N_ * 2, 'oreille', 99, 0, True)
    for k in range(0, n, 2): F.Q.append((prev[k], prev[(k+1) % n], prev[(k+2) % n], m))
    # --- relâchement : arêtes égales, glissement sur les volumes
    P = np.array(F.P); fixe = np.array(F.fixe); Q = np.array(F.Q); e = np.unique(np.sort(np.vstack([Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]]), 1), axis=0); mil = np.abs(P[:, 0]) < 1e-6
    deg = np.bincount(e.ravel(), minlength=len(P)).astype(float); mob = ~fixe; idx = np.where(mob)[0]
    bas = np.zeros(len(P), bool); bas[ident[0]] = True
    for it in range(iters):
        S = np.zeros_like(P)
        w = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1) ** 1.3 + .02; deg = np.bincount(e[:, 0], w, len(P)) + np.bincount(e[:, 1], w, len(P))
        for k in range(3): S[:, k] = np.bincount(e[:, 0], w * P[e[:, 1], k], len(P)) + np.bincount(e[:, 1], w * P[e[:, 0], k], len(P))
        m = S / deg[:, None]; m[mil, 0] = 0; d = (m - P) * .5; d[bas, 1] = 0; P[idx] += d[idx]
        ps = poser(P[idx], 1); ps[mil[idx], 0] = 0; P[idx] = ps
    P[idx] = poser(P[idx], 4); P[mil & mob, 0] = 0
    F.P = P; F.Q = orienter(P, Q); F.fixe = fixe; return F
def orienter(P, Q):
    """Même sens partout, normales vers l'extérieur."""
    from collections import defaultdict, deque
    ar = defaultdict(list); Q = [tuple(int(v) for v in q) for q in Q]
    for k, q in enumerate(Q):
        for a, b in zip(q, q[1:] + q[:1]):
            if a != b: ar[min(a, b), max(a, b)].append((k, a < b))
    vu = {0: False}; f = deque([0])
    while f:
        k = f.popleft(); q = Q[k]
        for a, b in zip(q, q[1:] + q[:1]):
            for n, s in ar.get((min(a, b), max(a, b)), ()):
                if n not in vu: vu[n] = vu[k] ^ (s == (a < b)); f.append(n)
    a, b, c = (P[Q[0][i]] for i in range(3)); inv = np.dot(np.cross(b - a, c - a), (a + c) / 2 - A(0, a[1], 45)) < 0
    return np.array([q[::-1] if vu.get(k, False) ^ inv else q for k, q in enumerate(Q)])
def symetrie(F):
    """Moitié gauche ajoutée ; renvoie P, quads (normales sortantes), miroir (indice du point symétrique)."""
    P, Q = F.P, F.Q; n = len(P); mil = np.abs(P[:, 0]) < 1e-6; mir = np.arange(n); mir[~mil] = n + np.arange((~mil).sum()); P2 = np.vstack([P, P[~mil] * A(-1, 1, 1)]); Q2 = np.vstack([Q, mir[Q][:, ::-1]]); m2 = np.r_[mir, np.where(~mil)[0]]; return P2, Q2, m2
