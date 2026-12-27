"""Expressions : déplacements (mm) par forme, écrits comme des muscles. Utilise l'étape de cuire.py."""
import numpy as np
from volumes import *; from forme import lisse; from maille import harmonique
PIVOT = A(0, 199, 9)     # axe des condyles
def formes(E):
    X = E['repos']; x, y, z = X.T; ax = np.abs(x); sg = np.sign(x); zone, k, t = E['zone'], E['k'], E['t']; n = len(X); D = {}
    bou = (zone == 'bouche'); lev = bou & (k <= 7); tt = np.where(t <= .5, t * 2, 2 - 2 * t); coin = lisse(.72, 1, tt); inf = np.where(t <= .5, 1., 0.); inf = inf * (1 - coin) + .5 * coin
    yl = 152 - 1.8 * lisse(8, 26, ax); ip = 1 - lisse(-4 - .5 * np.maximum(ax - 26, 0), 4 + .5 * np.maximum(ax - 26, 0), y - yl); inf = np.where(bou, inf, ip); sup = 1 - inf; ear = lisse(4, 16, z)
    e = lambda c, r: np.exp(-(((np.stack([ax, y, z], -1) - np.array(c)) / r) ** 2).sum(-1)); V = lambda a=0, b=0, c=0: np.stack([np.broadcast_to(np.asarray(q, float), (n,)) for q in (a, b, c)], -1)
    dl = np.where(lev, 0, np.hypot(np.maximum(ax - 24, 0), np.maximum(np.abs(y - 151) - 6.5, 0))); pres = np.exp(-(dl / 10) ** 2) * (z < -40)       # proximité des lèvres
    prof = np.where(bou & (k <= 2), .6, 1.)
    # --- mâchoire : poids harmonique, mou au menton, nul au-dessus et à la base du cou
    Q = E['Q'].astype(int); ed = np.unique(np.sort(np.vstack([Q[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); ed = ed[ed[:, 0] != ed[:, 1]]; L = np.linalg.norm(X[ed[:, 0]] - X[ed[:, 1]], axis=1) + .1
    un = ((ax < 24) & (y < 133) & (y > 98) & (z < -52)) | ((ax < 48) & (np.abs(y - (116 + .22 * (z + 60))) < 7) & (z < -18) & (z > -66)); ze = (y > 178) | (y < 48) | (z > 14) | ((ax < 20) & (y > 165) & (z < -60)); mi = lev; ml = np.where(t <= .5, 1 - .56 * tt ** 2.6, .44 * tt ** 2.6)
    w = harmonique(n, ed, 1 / L, un | ze | mi, np.where(mi, ml, np.where(un, 1., 0.)), np.zeros(n)); D['_mach'] = w
    a = np.radians(24); r = X - PIVOT; c, s = np.cos(a), np.sin(a); rr = np.stack([r[:, 0], r[:, 1] * c + r[:, 2] * s, -r[:, 1] * s + r[:, 2] * c], -1); d = (rr - r) + V(0, 0, -3.); D['machoire'] = d * w[:, None] + V(-sg * 2.6 * e((40, 150, -55), (16, 24, 24))) + V(-sg * 5.5 * lisse(.35, 1, tt) * lev - sg * 4.0 * np.exp(-(np.hypot(ax - 27, y - 150) / 13) ** 2) * (~lev) * (z < -40), 0, 0)
    # --- lèvres
    D['levres'] = V(0, (sup * 3.2 - inf * 3.6) * pres * (1 - coin * lev) * np.exp(-(ax / 22) ** 2), -.6 * pres) * prof[:, None]
    D['pince'] = V(0, (-sup * np.interp(k, [3, 7], [.2, 1.7]) * lev + inf * np.interp(k, [3, 7], [.2, 2.4]) * lev) + (~lev) * pres * (inf * 1.8 - sup * 1.0), np.where(lev, np.interp(k, [3, 5, 7], [1.2, 2.8, 1.4]), .7 * pres)) * np.where(lev | bou | True, 1, 0)[..., None]
    D['mord'] = V(0, inf * pres * 4.6 + sup * pres * 1.2, inf * np.where(lev, np.interp(k, [3, 7], [5.2, 2.2]), pres * 1.4)) * prof[:, None]
    m = np.exp(-(np.hypot(np.maximum(ax - 20, 0) * .8, np.maximum(np.abs(y - 151) - 8, 0)) / 14) ** 2) * (z < -30)
    D['avance'] = V(-sg * m * np.minimum(ax, 40) * .36, m * (sup * 1.4 - inf * 1.4) * np.exp(-(ax / 16) ** 2), -m * (5.5 + 1.5 * (lev & (k >= 5))) - m * 5 * np.exp(-((ax - 24) / 10) ** 2))
    co = lambda r=15: np.exp(-(np.hypot(ax - 27, (y - 150.5)) / r) ** 2) * (z < -30) * np.where(lev, .55 + .45 * lisse(.2, 1, tt), 1)
    D['etire'] = V(sg * 5.2 * co(17) , .4 * co(17), 3.2 * co(17)) + V(0, (inf * .8 - sup * .8) * pres * .8, 0)
    def cotes(nom, d): g = lisse(-5, 5, x)[:, None]; D[nom + 'D'] = d * g; D[nom + 'G'] = d * (1 - g)
    jo = e((44, 184, -60), (17, 17, 22)); ng = e((29, 172, -80), (8, 14, 12))
    cotes('sourire', V(sg * (5.0 * co(16) + 1.6 * jo), 5.6 * co(15) + 5.2 * jo + 2.4 * ng + 1.4 * e((33, 206, -66), (16, 6, 14)), 3.0 * co(17) - 2.8 * jo + 1.2 * ng))
    cotes('coin_bas', V(sg * 1.4 * co(13), -4.6 * co(13) - 1.8 * e((32, 138, -76), (9, 12, 14)), .8 * co(13)))
    D['menton'] = V(0, 3.4 * e((0, 126, -84), (22, 13, 16)) + inf * pres * 2.6 * np.exp(-(ax / 20) ** 2), -1.4 * inf * pres * np.exp(-(ax / 16) ** 2) - .8 * e((0, 122, -86), (12, 8, 12)))
    nn = zone == 'narine'; al = np.maximum(e((14, 178, -86), (6.5, 8, 10)), nn * .9)
    D['narines'] = V(sg * 1.5 * al, .3 * al, 0); D['renifle'] = V(sg * .8 * al, 2.8 * al + 3.0 * e((20, 185, -80), (9, 14, 12)) + 2.2 * pres * sup * np.exp(-((ax - 14) / 9) ** 2), .5 * al - .7 * e((14, 196, -78), (8, 10, 10)))
    # --- sourcils
    oe = zone == 'oeil'; tam = np.where(oe & (k <= 6), .12, np.where(oe & (k == 7), .3, np.where(oe & (k <= 9), .55, 1.)))
    si, sm_, se = e((13, 236, -80), (12, 15, 20)), e((30, 238, -74), (13, 14, 20)), e((47, 235, -62), (12, 14, 20)); fr = e((22, 256, -78), (26, 14, 26))
    cotes('sourcil_int', (V(sg * .5 * si, 5.6 * si + 2.0 * sm_ + 2.6 * e((14, 254, -80), (18, 13, 24)), .8 * si)) * tam[:, None]); cotes('sourcil_ext', V(0, 2.0 * sm_ + 5.6 * se + 1.6 * fr, .8 * se) * tam[:, None])
    cotes('fronce', V(-sg * (3.0 * si + 1.8 * sm_), -3.8 * si - 3.0 * sm_ - .8 * se, -1.6 * si - .6 * sm_) * tam[:, None])
    # --- paupières : la haute rejoint la basse en suivant le globe
    M = E['marge']; nm = 42; idx = np.round(t * nm).astype(int) % nm; ho = oe & (idx > 0) & (idx < 21); ba = oe & (idx > 21); cible = np.vstack([M, M[:1]]); pk = np.interp(k, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 20, 21, 22, 23, 24], [1, 1, 1, 1, 1, .95, .86, .62, .30, .15, 0, .03, .06, .10, 0])
    H = np.zeros((n, 3)); B = np.zeros((n, 3)); i = np.where(ho)[0]; m0 = M[idx[i]]
    bx = M[21:][::-1]; bas = np.stack([np.interp(m0[:, 0], np.r_[M[0, 0], bx[1:, 0]], np.r_[M[0, c], bx[1:, c]]) for c in range(3)], -1); H[i] = (bas - m0 + A(0, .15, 0)) * pk[i][:, None]; H[:, 0] *= sg
    i = np.where(ba)[0]; m0 = M[idx[i]]; hx = M[:22]; hau = np.stack([np.interp(m0[:, 0], hx[:, 0], hx[:, c]) for c in range(3)], -1); B[i] = (hau - m0) * (pk[i] * .34)[:, None]; B[:, 0] *= sg; ps = e((30, 203, -66), (17, 7, 16)) * (~oe)
    cotes('ferme', H); cotes('plisse', B + V(-sg * .8 * ps, 2.6 * ps + 1.6 * jo, -1.2 * ps) - V(0, 1.2 * se * tam, 0)); cotes('ouvre', -H * .24)
    # --- cou
    la = np.exp(-((x / 13) ** 2 + ((y - 66) / 17) ** 2)) * (z < 20); D['avale'] = V(0, 0, 0) + V(0, 0, 1) * (3.4 * np.exp(-((x / 12) ** 2 + ((y - 62) / 9) ** 2)) - 4.4 * np.exp(-((x / 12) ** 2 + ((y - 78) / 9) ** 2)))[:, None] * (z < 20)[:, None] + V(0, 1.6 * e((0, 96, -40), (24, 12, 24)), 0)
    ten = np.exp(-((ax - 24 - .27 * (y - 20)) / 7) ** 2) * lisse(-10, 20, y) * (1 - lisse(110, 150, y)) * (z < 45); D['tendu'] = V(0, 0, -1) * (2.0 * ten - 1.6 * np.exp(-((ax - 8) / 8) ** 2) * lisse(0, 8, y) * (1 - lisse(20, 40, y)))[:, None]
    nom = [q for q in D if q != '_mach']
    # les poids suivent la dissymétrie du visage ; côté du personnage : D = +x
    rl = np.where(oe & (k <= 9), np.linalg.norm(np.stack([ax, y, z], -1) - OEIL, axis=1), 0); tete = lisse(52, 128, y + .55 * np.minimum(z, 60) * lisse(-20, 60, z)); return D, nom, w, rl, tete
