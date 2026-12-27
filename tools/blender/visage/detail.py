"""Peau : relief fin (mm) et couleur, peints par zones dans l'espace du visage au repos. p (n,3) en mm, z = zones {nom: poids}."""
import numpy as np
from volumes import *; from forme import courbe, lisse; from maille import bruit, cellules
g = lambda d, r: np.exp(-(d / r) ** 2)
def trait(p, L, coupe=14):
    """Distance à une ligne sculptée donnée en (x, y) de face (z pris sur la peau) et abscisse 0..1 ; inf ailleurs."""
    L = np.asarray(L, float); C = courbe(L, max(12, len(L) * 6)); C = np.column_stack([C, devant(np.abs(C[:, 0]), C[:, 1])[:, 2]]) if C.shape[1] == 2 else C; d = np.full(len(p), 1e3, np.float32); t = np.zeros(len(p), np.float32); lo, hi = C.min(0) - coupe, C.max(0) + coupe; k = np.where(((p > lo) & (p < hi)).all(1))[0]
    if not len(k): return d, t
    q = p[k]; D = np.full(len(k), 1e3); T = np.zeros(len(k)); n = len(C) - 1
    for i, (a, b) in enumerate(zip(C[:-1], C[1:])): ba = b - a; s = np.clip(((q - a) @ ba) / (ba @ ba), 0, 1); e = np.linalg.norm(q - a - s[:, None] * ba, axis=1); m = e < D; D = np.where(m, e, D); T = np.where(m, (i + s) / n, T)
    d[k] = D; t[k] = T; return d, t
R = np.random.default_rng(38)
def deux(L, j=.8): return [np.asarray(L, float) * (s, 1) + R.normal(0, j, (len(L), 2)) * (1, .6) for s in (1, -1)]
RIDES = []   # (ligne, profondeur, largeur)
for y, dp, a in ((257, .17, 1), (265.5, .24, 1), (274, .17, .8)): RIDES += [([(-44 * a, y - 6 + R.normal(0, 1)), (-30 * a, y + 1.5), (-15 * a, y + 1), (0, y - 1.5 + R.normal(0, .8)), (15 * a, y + 1.5), (31 * a, y + 1), (45 * a, y - 6)], dp, 1.7)]
RIDES += [([(-6.8, 226), (-6.0, 233), (-7.4, 242)], .30, 1.5), ([(5.4, 227), (5.6, 233), (7.4, 240)], .22, 1.4), ([(-5, 221.5), (0, 220.2), (5, 221.8)], .30, 1.0)]
for L, dp, w in (([(49, 219.5), (55, 222.5), (61, 227)], .20, .9), ([(49.5, 217), (56, 217.8), (63, 219.5)], .23, .9), ([(49, 214.5), (55, 212.8), (62, 210.5)], .19, .9), ([(48, 212), (53, 208.8), (59, 204)], .14, .8),
                 ([(20, 210.6), (27, 206.8), (36, 206.4), (44, 209.5)], .22, .7), ([(19.5, 208), (26, 203.6), (35, 202.6), (43, 205)], .26, .9), ([(23, 211.8), (30, 208.9), (38, 209.3)], .16, .6), ([(17.5, 211.5), (20, 205), (27, 199.5), (35, 196.8)], .22, 2.2),
                 ([(21.5, 184), (26, 176), (31.5, 167), (34, 158)], .40, 2.0), ([(33, 147.5), (34.5, 140), (33, 131)], .20, 1.8), ([(29.8, 150), (33, 147.6), (34.6, 144)], .35, .9), ([(38, 178), (43, 168), (44, 157)], .14, 1.4),
                 ([(12, 134.5), (0, 136.2)], .25, 1.6)): RIDES += [(l, dp * R.uniform(.8, 1.2), w) for l in deux(L, .5)]
RIDES += [([(-34, 79), (-18, 73), (0, 71.5), (18, 73.5), (36, 80)], .32, 1.8), ([(-40, 50), (-20, 43), (0, 41), (22, 43.5), (42, 51)], .30, 1.9), ([(-30, 60), (-12, 56), (6, 57)], .25, 1.3)]
CIC = [(-41.0, 243.5), (-39.6, 238), (-37.4, 232), (-36.8, 226.5)]   # cicatrice au sourcil gauche
SOURCIL = [(9.5, 228.6), (16, 231.6), (26, 234.8), (37, 235.8), (45, 233.4), (52.5, 227.2)]
def zones(p, zl, loeil, poil):
    """Poids doux par région. zl : 0 hors lèvre .. 1 vermillon ; loeil : distance au bord libre (mm)."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; b = bruit(p, 14, 1) * .5 + bruit(p, 6, 2) * .3; e = lambda c, r: np.exp(-(((np.stack([x, y, z], -1) - c) / r) ** 2).sum(-1)); Z = {}
    Z['joue'] = e((44, 186, -58), (22, 17, 24)); Z['nez'] = np.clip(e((0, 183, -103), (13, 11, 13)) + e((14, 178, -86), (8, 9, 10)), 0, 1); Z['front'] = lisse(238, 256, y) * (1 - lisse(-40, 0, z)); Z['menton'] = e((0, 117, -80), (20, 13, 16)); Z['oreille'] = lisse(66.5, 71, x) * lisse(165, 172, y) * (1 - lisse(236, 242, y)) * lisse(2, 10, z)
    moust = lisse(2.0, 5.0, x) * 0 + 1; h = lisse(26, 34, x)                                       # barbe : moustache, menton, mâchoire, dessous
    haut = 171 - 1.5 * lisse(4, 18, x) - 3 * lisse(16, 30, x) + 9 * lisse(38, 62, x) + 30 * lisse(58, 66, x) * lisse(-34, 0, z); B = 1 - lisse(-3.5, 4.0, y - haut + b * 5); B *= lisse(66, 84, y + b * 5 + 14 * lisse(30, 60, x)); B *= 1 - lisse(2, 11, z + b * 4 - .18 * (y - 165) * lisse(160, 190, y)); B *= 1 - zl
    creux = e((25, 160, -78), (6.5, 7, 12)) * .55 + e((14, 137, -84), (5.5, 4.5, 9)) * .55 + e((46, 158, -52), (9, 11, 14)) * .5; Z['barbe'] = np.clip(B * (1 - creux), 0, 1)
    Z['crane'] = poil; Z['levre'] = zl; Z['cerne'] = np.clip(e((29, 206.5, -64), (13, 6.5, 14)) + .7 * e((19, 210, -66), (5, 7, 8)), 0, 1); Z['paup'] = np.exp(-np.maximum(loeil, 0) / 5.5); Z['cou'] = 1 - lisse(84, 104, y - .25 * np.maximum(z + 40, 0)); return Z
def relief(p, Z, pli, loeil):
    """Relief fin en mm (positif vers l'extérieur)."""
    n = len(p); h = np.zeros(n, np.float32); w1 = bruit(p, 5, 3); tr = np.clip(.75 + .9 * bruit(p, 8, 4), .1, 1.6)
    for L, dp, w in RIDES: d, t = trait(p, L); f = np.sin(3.1415 * np.clip(t, 0, 1)) ** .6; dd = d + .5 * w1 * (d < 9); h += (-dp * g(dd, w * .55) + dp * .42 * (g(dd - w * 1.5, w * 1.2))) * f * tr
    d, t = trait(p, CIC); h += (-.30 * g(d, .75) + .16 * g(d - 1.3, .7)) * np.sin(3.1415 * np.clip(t, 0, 1)) ** .4; Z['cic'] = g(d, 1.0) * np.sin(3.1415 * np.clip(t, 0, 1)) ** .4
    # pores : gros et ronds sur le nez et les joues, fins ailleurs ; réseau de lignes entre eux
    np_ = np.clip(1 - .9 * Z['levre'] - .8 * Z['paup'] - .75 * Z['cerne'] - .6 * Z['oreille'], .05, 1); gros = np.clip(.25 + 1.0 * Z['nez'] + .8 * Z['joue'] + .45 * Z['front'] + .5 * Z['menton'], 0, 1.3) * np_
    a, b, c = cellules(p, 1.15, 1); h -= .095 * gros * g(a, .26) * (.35 + c); a, b, c = cellules(p, .62, 2); h -= .030 * np_ * g(a, .33) * (.4 + c); h -= .022 * np_ * g(b - a, .13)
    q = p * (1, 1, 1); q = np.stack([p[:, 0] + p[:, 1] * .6, p[:, 1] - p[:, 0] * .5, p[:, 2]], -1); a, b, c = cellules(q * (.55, 1.25, .8), .95, 3); h -= .035 * (.35 + .9 * Z['cerne'] + .8 * Z['paup'] + .8 * Z['cou'] + .3 * Z['front']) * g(b - a, .12) * (1 - Z['levre'])      # maille allongée : paupières, cou
    a, b, c = cellules(p * (1, .22, 1), .85, 4); h -= .16 * Z['levre'] * g(b - a, .20) * (.6 + .5 * w1); h += .05 * Z['levre'] * bruit(p, 1.3, 5)      # gerçures des lèvres
    h += .07 * bruit(p, 3.4, 6) * (1 - Z['levre']) * (1 - .5 * Z['paup']) + .045 * bruit(p, 1.7, 7) * np_ + .10 * Z['joue'] * bruit(p, 5.2, 8)
    a, b, c = cellules(p, 9.5, 5); m = (c > .80) * g(a, .085 + .05 * c) * (1 - Z['levre']) * (1 - Z['paup']); h += .22 * m; Z['grain'] = m                      # petits boutons
    a, b, c = cellules(p, .95, 6); h += .055 * Z['barbe'] * g(a, .30) * (c > .3)                                        # follicules
    if pli is not None: h -= .5 * g(pli, .55)
    return h
S = lambda *c: np.array(c, np.float32) / 255
def melange(c, k, w): w = np.clip(w, 0, 1)[:, None]; return c * (1 - w) + k * w
def couleur(p, Z, h, loeil, dedans):
    """Couleur sRGB 0..1, rugosité. dedans : 0 peau, 1 bouche, 2 conjonctive, 3 narine."""
    n = len(p); b1, b2, b3, b4 = bruit(p, 26, 11), bruit(p, 9, 12), bruit(p, 3.2, 13), bruit(p, 1.3, 14); c = np.ones((n, 1), np.float32) * S(180, 143, 117)
    c = melange(c, S(187, 150, 118), Z['front'] * .7); c = melange(c, S(174, 110, 92), Z['joue'] * (.34 + .25 * b2 + .22 * b3)); c = melange(c, S(170, 104, 86), Z['nez'] * (.40 + .2 * b3)); c = melange(c, S(202, 118, 102), Z['oreille'] * .42); c = melange(c, S(184, 120, 100), Z['menton'] * .35)
    c = melange(c, S(172, 127, 104), Z['cou'] * (.42 + .3 * b1)); c = melange(c, S(140, 96, 88), Z['cerne'] * (.60 + .15 * b2)); c = melange(c, S(160, 112, 98), Z['paup'] * .5); c = melange(c, S(140, 100, 104), Z['cerne'] * g(np.abs(p[:, 0]) - 20, 6) * .35)
    c *= 1 + (.035 * b1 + .035 * b2 + .030 * b3 + .022 * b4)[:, None]; c = melange(c, S(188, 114, 96), np.clip(b2 * .5 + b3 * .5 - .18, 0, 1) * .45); c = melange(c, S(196, 166, 128), np.clip(bruit(p, 12, 15) - .25, 0, 1) * .4)
    a, q, k = cellules(p, 6.5, 21); m = (k > .62) * g(a, .10 + .09 * k) * (.35 + .65 * Z['front'] + .6 * Z['joue'] + .4 * Z['nez']); c = melange(c, S(150, 102, 78), m * .55)                         # éphélides
    a, q, k = cellules(p, 21, 22); m = (k > .72) * g(a + .05 * b3, .13); c = melange(c, S(148, 98, 74), m * .5); a, q, k = cellules(p, 34, 24); c = melange(c, S(88, 54, 42), (k > .80) * (1 - lisse(.026, .040, a)) * .85)     # taches, grains de beauté
    v = np.abs(bruit(p, 4.2, 23) + .5 * bruit(p, 1.9, 24)); c = melange(c, S(178, 62, 58), g(v, .055) * (np.clip(Z['nez'] * 1.1 + Z['joue'] * .8, 0, 1)) * .42)                                 # couperose
    v = np.abs(bruit(p, 15, 25) + .35 * bruit(p, 6, 26)); t = np.exp(-(((np.abs(p[:, 0]) - 60) / 12) ** 2 + ((p[:, 1] - 244) / 16) ** 2)) + .7 * Z['paup'] * (p[:, 1] > 217) + .5 * Z['cou']; c = melange(c, S(142, 134, 142), g(v, .06) * np.clip(t, 0, 1) * .30)  # veines
    B = Z['barbe']; c = melange(c, S(132, 116, 112), B * (.46 + .12 * b2)); a, q, k = cellules(p, .80, 27); c = melange(c, S(58, 50, 50), B * g(a, .27) * (.55 + .4 * k))                          # barbe sous la peau
    c = melange(c, S(112, 92, 82), Z['crane'] * .72); a, q, k = cellules(p, .85, 28); c = melange(c, S(52, 44, 40), Z['crane'] * g(a, .32) * .7)
    d, t = trait(p * (1, 1, 1), CIC); c = melange(c, S(222, 178, 164), Z['cic'] * .75)
    x = np.abs(p[:, 0]); dso, _ = trait(np.column_stack([x, p[:, 1:]]), SOURCIL); c = melange(c, S(120, 92, 80), g(dso, 3.4) * .42 * (1 - Z['cic']))
    L = Z['levre']; cl = melange(np.ones((n, 1), np.float32) * S(162, 112, 100), S(144, 92, 84), .5 + .5 * b3); cl = melange(cl, S(196, 134, 122), np.clip(b4 * .6 + b2 * .4, 0, 1) * .5); c = melange(c, cl, L * .80)
    creux = np.clip(-h / .30, 0, 1); c *= 1 - .11 * creux[:, None] * S(205, 255, 262); c = melange(c, S(190, 100, 88), Z['grain'] * .55)
    c = melange(c, S(196, 104, 96), g(loeil, .9) * .26)
    c = np.where((dedans == 1)[:, None], S(74, 30, 29), c); c = np.where((dedans == 2)[:, None], S(204, 152, 136), c); c = np.where((dedans == 3)[:, None], S(104, 48, 40), c)
    r = .60 - .12 * Z['nez'] - .10 * Z['front'] * (.7 + .5 * b2) - .05 * Z['joue'] - .05 * Z['menton'] - .08 * Z['paup'] + .05 * Z['cou'] + .06 * Z['oreille'] - .06 * L + .05 * B + .06 * b3 + .04 * b4 + .22 * creux - .06 * Z['cic']; r = np.where(dedans == 1, .28, np.where(dedans == 2, .18, r)); return np.clip(c, 0, 1), np.clip(r, .12, .95)
