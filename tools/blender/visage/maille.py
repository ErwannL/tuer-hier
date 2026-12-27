"""Outils de maillage : Catmull-Clark avec suivi des carreaux, normales, dépliage harmonique, tir de points dans l'atlas."""
import numpy as np
def normales(P, Q):
    d1 = P[Q[:, 2]] - P[Q[:, 0]]; d2 = P[Q[:, 3]] - P[Q[:, 1]]; f = np.cross(d1, d2); N = np.zeros_like(P)
    for k in range(4): 
        for a in range(3): N[:, a] += np.bincount(Q[:, k], f[:, a], len(P))
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def subdiviser(X, Q, lisse=None):
    """X (n,c) attributs, lisse : nombre de premières colonnes lissées (Catmull-Clark), le reste linéaire. Carreau k -> 4k+m, coin m en tête."""
    n, m = len(X), len(Q); lisse = X.shape[1] if lisse is None else lisse; F = X[Q].mean(1); h = np.stack([Q, np.roll(Q, -1, 1)], -1).reshape(-1, 2); u, inv = np.unique(np.sort(h, 1), axis=0, return_inverse=True); inv = inv.reshape(-1); ne = len(u); cnt = np.bincount(inv, minlength=ne); fk = np.repeat(np.arange(m), 4)
    E = X[u].mean(1); Es = E.copy(); s = np.stack([np.bincount(inv, F[fk, c], ne) for c in range(X.shape[1])], -1); it = cnt == 2; Es[it] = (X[u[it]].sum(1) + s[it]) / 4; E2 = E.copy(); E2[:, :lisse] = Es[:, :lisse]
    V = X.copy(); val = np.bincount(u.ravel(), minlength=n).astype(float); fq = np.bincount(Q.ravel(), minlength=n).astype(float); bord = np.zeros(n, bool); bord[u[~it].ravel()] = True
    SF = np.stack([sum(np.bincount(Q[:, k], F[:, c], n) for k in range(4)) for c in range(lisse)], -1) / np.maximum(fq, 1)[:, None]; SE = np.stack([np.bincount(u[:, 0], E[:, c], n) + np.bincount(u[:, 1], E[:, c], n) for c in range(lisse)], -1) / np.maximum(val, 1)[:, None]
    vv = np.maximum(val, 3)[:, None]; W = (SF + 2 * SE + (vv - 3) * X[:, :lisse]) / vv; b = u[~it]; SB = np.stack([np.bincount(b[:, 0], X[b[:, 1], c], n) + np.bincount(b[:, 1], X[b[:, 0], c], n) for c in range(lisse)], -1) / 8 + .75 * X[:, :lisse]
    V[:, :lisse] = np.where(bord[:, None], SB, W); e = n + inv.reshape(m, 4); f = n + ne + np.arange(m); Q2 = np.stack([Q, e, np.repeat(f[:, None], 4, 1), np.roll(e, 1, 1)], -1).reshape(-1, 4); return np.vstack([V, E2, F]), Q2
def grilles(m, niv):
    """Indices (m, 2^niv+1, 2^niv+1) des sommets fins de chaque carreau grossier ; a = vers le coin 1, b = vers le coin 3. Q : liste des niveaux."""
    def f(Qs):
        n = len(Qs) - 1; R = 2 ** n + 1; G = np.zeros((m, R, R), int)
        def rec(k, lv, i0, j0, i1, j1, i3, j3, r):   # coin 0 en (i0,j0), coin 1 en (i1,j1), coin 3 en (i3,j3)
            if lv == n:
                q = Qs[n]; c2 = (i1 + i3 - i0, j1 + j3 - j0)
                for c, (i, j) in enumerate(((i0, j0), (i1, j1), c2, (i3, j3))): G[:, i, j] = q[k, c]
                return
            c = [(i0, j0), (i1, j1), (i1 + i3 - i0, j1 + j3 - j0), (i3, j3)]
            for t in range(4): a = c[t]; nx = c[(t + 1) % 4]; pv = c[(t - 1) % 4]; rec(4 * k + t, lv + 1, *a, (a[0] + nx[0]) // 2, (a[1] + nx[1]) // 2, (a[0] + pv[0]) // 2, (a[1] + pv[1]) // 2, r)
        rec(np.arange(m), 0, 0, 0, R - 1, 0, 0, R - 1, R); return G
    return f
def harmonique(n, e, c, fixe, val, x0, it=900):
    """Résout le réseau de ressorts (gradient conjugué préconditionné) : conductances c, valeurs imposées."""
    lib = ~fixe; x = np.where(fixe, val, x0); diag = np.bincount(e[:, 0], c, n) + np.bincount(e[:, 1], c, n) + 1e-12; L = lambda v: diag * v - np.bincount(e[:, 0], c * v[e[:, 1]], n) - np.bincount(e[:, 1], c * v[e[:, 0]], n)
    r = -L(x) * lib; z = r / diag; p = z.copy(); rz = r @ z
    for _ in range(it):
        Ap = L(p) * lib; a = rz / (p @ Ap + 1e-30); x += a * p; r -= a * Ap; z = r / diag; r2 = r @ z
        if r2 < 1e-18 * n: break
        p = z + r2 / rz * p; rz = r2
    return x
def h31(i, j, k):
    x = (i.astype(np.uint32) * np.uint32(374761393) + j.astype(np.uint32) * np.uint32(668265263) + k.astype(np.uint32) * np.uint32(2147483647 - 1003)) & 0xffffffff; x = (x ^ (x >> 13)) * np.uint32(1274126177); return ((x ^ (x >> 16)) & np.uint32(0xffffff)).astype(np.float32) / np.float32(0xffffff)
def bruit(p, s, g=0):
    """Bruit de valeur 3D, période s (mm), -1..1."""
    q = (p / s + 100.37 + g * 17.1).astype(np.float32); i = np.floor(q).astype(np.int32); f = q - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + h31(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c) * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return r * 2 - 1
def cellules(p, s, g=0):
    """Worley 3D : distances aux deux plus proches (en unités de cellule) et hasard de la cellule."""
    q = (p / s + 50.7 + g * 9.3).astype(np.float32); i = np.floor(q).astype(np.int32); f = q - i; d1 = np.full(q.shape[:-1], 9, np.float32); d2 = d1.copy(); h = np.zeros_like(d1)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                I, J, K = i[..., 0] + a, i[..., 1] + b, i[..., 2] + c; d = (a + h31(I, J, K) * .8 + .1 - f[..., 0]) ** 2 + (b + h31(I + 71, J, K) * .8 + .1 - f[..., 1]) ** 2 + (c + h31(I, J + 113, K) * .8 + .1 - f[..., 2]) ** 2; m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); h = np.where(m, h31(I + 5, J + 9, K + 3), h); d1 = np.where(m, d, d1)
    return np.sqrt(d1), np.sqrt(d2), h
