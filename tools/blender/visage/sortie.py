"""Écrit public/assets/visage/visage.bin : en-tête JSON puis tampons (peau, formes, poils, dents, œil)."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np; from cuire import *; import formes, poils, dents
E = {k: v for k, v in np.load(TR + 'etape.npz').items()}; P, Q, quv = E['P'], E['Q'].astype(int), E['quv']; n = len(P)
D, noms, mach, rl, tete = formes.formes(E)
# sommets dédoublés aux coutures
cle = {}; F = np.zeros_like(Q); ori = []; UV = []
for i in range(len(Q)):
    for c in range(4):
        u, v = quv[i, c]; k = (int(Q[i, c]), round(u * 8192), round(v * 8192))
        if k not in cle: cle[k] = len(ori); ori.append(k[0]); UV.append((u, v))
        F[i, c] = cle[k]
# les n premiers indices restent ceux des sommets d'origine : on réordonne
ori = np.array(ori); UV = np.array(UV); _, prem = np.unique(ori, return_index=True); reste = np.setdiff1d(np.arange(len(ori)), prem); assert len(prem) == n; ordre = np.r_[prem, reste]; inv = np.empty(len(ordre), int); inv[ordre] = np.arange(len(ordre)); F = inv[F]; UV = UV[ordre]; dup = ori[reste]
T = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); o3 = np.r_[np.arange(n), dup][T]; T = T[(o3[:, 0] != o3[:, 1]) & (o3[:, 1] != o3[:, 2]) & (o3[:, 0] != o3[:, 2])]
B = []; H = {'n': n, 'dup': len(dup), 'blocs': []}
def bloc(nom, a, t): a = np.asarray(a).astype(t); b = a.tobytes(); b += b'\0' * (-len(b) % 4); H['blocs'].append([nom, a.dtype.str, a.size, len(b)]); B.append(b)
def quant(nom, X): lo, hi = X.min(0), X.max(0); H[nom + '_b'] = [*map(float, lo), *map(float, hi)]; bloc(nom, np.round((X - lo) / (hi - lo + 1e-9) * 65535), np.uint16)
quant('pos', P); bloc('uv', np.clip(UV, 0, 1) * 65535, np.uint16); bloc('tri', T, np.uint16); bloc('dup', dup, np.uint16); bloc('tete', tete * 255, np.uint8); bloc('mach', mach.clip(0, 1) * 255, np.uint8); bloc('rl', np.round(rl * 1000), np.uint16)
H['formes'] = []
for q in noms:
    d = D[q]; m = np.linalg.norm(d, axis=1); i = np.where(m > .03)[0]; s = np.abs(d).max() / 127; H['formes'].append([q, len(i), float(s)]); bloc('i', np.diff(i, prepend=0) if len(i) else i, np.uint16); bloc('d', np.round(d[i] / s), np.int8)
print(H['formes'])
H['poils'] = []
for S in poils.poils(E):
    m = len(S['l']); r = np.random.default_rng(3).permutation(m); S = {k: (v[r] if isinstance(v, np.ndarray) else v) for k, v in S.items()}; H['poils'].append([S['genre'], m]); dec = S['p'] - P[S['v']]; bloc('pv', S['v'], np.uint16); bloc('po', np.round(dec * 100).clip(-32767, 32767), np.int16); bloc('pd', np.round(np.column_stack([S['d'] / np.linalg.norm(S['d'], axis=1, keepdims=True), S['g'] * 2 - 1]) * 127), np.int8); bloc('pc', np.round(np.column_stack([S['c'], S['w'] * 4]).clip(-1, 1) * 127), np.int8); bloc('pl', np.round(S['l'] * 1000), np.uint16)
H['yeux'] = [[float(v) for v in gauchir(OEIL * (s, 1, 1))] for s in (1, -1)]; H['pivot'] = [float(v) for v in formes.PIVOT]
z, k, t = E['zone'], E['k'], E['t']
for s in (1, -1): i = np.where((z == 'oeil') & (k == 2) & (np.sign(E['repos'][:, 0]) == s))[0]; bloc('bord', i[np.argsort(t[i])], np.uint16)
for nom, (V, I, C) in dents.tout().items(): H.setdefault('pieces', []).append([nom, len(V), len(I)]); quant('m_' + nom, V); bloc('mi', I, np.uint16); bloc('mc', C.clip(0, 1) * 255, np.uint8)
h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); open(SORT + 'visage.bin', 'wb').write(len(h).to_bytes(4, 'little') + h + b''.join(B)); print('sommets', n, len(dup), 'triangles', len(T), 'octets', 4 + len(h) + sum(map(len, B)))
