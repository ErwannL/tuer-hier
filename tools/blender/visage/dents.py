"""Dents, gencives, langue, fond de bouche : petites pièces à couleurs par sommet."""
import numpy as np
from volumes import A
def arc(x, haut): return -79.6 + (0 if haut else 2.4) + (np.abs(x) / 25) ** 2.6 * 36        # arcade : z en fonction de x
def arcade(haut):
    L = [8.4, 6.6, 7.7, 7.0, 6.8, 10.0, 9.6] if haut else [5.4, 6.0, 6.9, 7.0, 7.2, 10.8, 10.2]; Ht = [10.2, 8.8, 10.0, 8.4, 7.6, 7.2, 6.8] if haut else [8.8, 9.0, 10.0, 8.6, 8.0, 7.4, 7.0]; EP = [6.6, 6.2, 7.6, 8.4, 8.8, 10.6, 10.4]; V, I, C = [], [], []; s = 1 if haut else -1; yb = 149.8 if haut else 150.6; rg = np.random.default_rng(4 + haut)
    xs = np.linspace(0, 26, 2000); zz = arc(xs, haut); S = np.r_[0, np.cumsum(np.hypot(np.diff(xs), np.diff(zz)))]
    for c in (1, -1):
        d = .05
        for k, l in enumerate(L):
            m = d + l / 2; d += l + .12
            if m > S[-1] - .3: break
            x = np.interp(m, S, xs); z = arc(x, haut); e = .05; tx = np.array([np.interp(m + e, S, xs) - np.interp(m - e, S, xs), arc(np.interp(m + e, S, xs), haut) - arc(np.interp(m - e, S, xs), haut)]); tx /= np.linalg.norm(tx); nx = np.array([tx[1], -tx[0]]); nu, nv = 14, 9; b = len(V); rot = rg.normal(0, .035)
            for j in range(nv):
                f = j / (nv - 1); y = f * Ht[k] * 1.12; w = l * (.97 - .24 * f ** 1.5); ep = EP[k] * (.34 + .66 * min(1, f * 1.6) ** .8) if k < 3 else EP[k] * (.86 + .14 * f); r = .90 if j == 0 else 1.
                for i in range(nu):
                    a = i / nu * 2 * np.pi; ca, sa = np.cos(a), np.sin(a); q = .42; px = np.sign(ca) * abs(ca) ** q * w / 2 * r; pn = np.sign(sa) * abs(sa) ** .6 * ep / 2 * r - EP[k] * .5 + (.5 * np.sin(np.pi * min(f * 1.1, 1)) if sa > 0 else 0); bord = (.9 if k == 2 else .35 if k < 2 else .8 * (abs(ca) - .5) ) * (abs(px) / w * 2) ** 2 if j < 2 else 0
                    ux = tx * (px + rot * pn) + nx * pn; V.append((c * (x + ux[0]), yb + s * (y + (bord if k == 2 else bord * .8) * (1 - j)), z + ux[1])); g = np.clip((f - .72) * 9 + .25 * ca * ca, 0, 1); em = np.array([.54, .45, .325]) * (1 - .12 * f) * (1 - .02 * k) * rg.uniform(.985, 1.0); em = em * (.93 if abs(ca) > .85 else 1) + np.array([.0, .01, .03]) * (j == 0); C.append(em * (1 - g) + np.array([.40, .14, .13]) * g)
            for j in range(nv - 1):
                for i in range(nu): a_, b_, c_, d_ = b + j * nu + i, b + j * nu + (i + 1) % nu, b + (j + 1) * nu + (i + 1) % nu, b + (j + 1) * nu + i; I += [a_, b_, c_, a_, c_, d_]
            o = len(V); V.append(tuple(np.mean([V[b + i] for i in range(nu)], 0))); C.append(C[b])
            for i in range(nu): I += [b + (i + 1) % nu, b + i, o]
    # gencive : ruban festonné
    b = len(V); n = 60; m = 7
    for i in range(n):
        x = np.linspace(-24, 24, n)[i]; z = arc(x, haut); tz = 2.4 * 30 / 25.5 * (abs(x) / 25.5) ** 1.4 * np.sign(x); nn = np.array([tz, -1]) / np.hypot(tz, 1)
        for j in range(m): a = j / (m - 1); y = 8.6 + 7 * a + .6 * np.cos(x * 2 * np.pi / 7.4); o = .3 + .9 * np.sin(a * np.pi * .8) - 1.5 * a - 7.5 * (j == m - 1); V.append((x + nn[0] * o, yb + s * y, z + nn[1] * o)); C.append(np.array([.42, .15, .14]) * (1 - .3 * a))
    for i in range(n - 1):
        for j in range(m - 1): a_, b_, c_, d_ = b + i * m + j, b + (i + 1) * m + j, b + (i + 1) * m + j + 1, b + i * m + j + 1; I += [a_, b_, c_, a_, c_, d_]
    return np.array(V), np.array(I), np.array(C)
def langue():
    V, I, C = [], [], []; n, m = 26, 16
    for i in range(n):
        f = i / (n - 1); w = 19 * np.sin(np.pi * (.12 + .5 * f)) ** .6 * (1 if f < .8 else np.sqrt(max(0, 1 - ((f - .8) / .2) ** 2)) + .02); h = 6.5 * (1 - .55 * f) * (1 if f < .85 else np.sqrt(max(.02, 1 - ((f - .85) / .15) ** 2))); zc = -22 - 55 * f; yc = 145 + 5 * np.sin(np.pi * f * .9)
        for j in range(m): a = j / m * 2 * np.pi; x = np.cos(a) * w; y = np.sin(a) * h; y -= (1.6 * np.exp(-(x / 3) ** 2)) * (np.sin(a) > 0); V.append((x, yc + y, zc)); C.append(np.array([.36, .125, .115]) * (.8 + .2 * np.sin(a)))
    for i in range(n - 1):
        for j in range(m): a_, b_, c_, d_ = i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j; I += [a_, b_, c_, a_, c_, d_]
    return np.array(V), np.array(I), np.array(C)
def fond():
    V, I, C = [], [], []; n, m = 14, 20
    for i in range(n):
        f = i / (n - 1); a = f * np.pi * .5
        for j in range(m): b = j / m * 2 * np.pi; V.append((np.cos(b) * 22 * np.cos(a) , 152 + np.sin(b) * 17 * np.cos(a), -66 + 56 * np.sin(a))); C.append(np.array([.30, .10, .09]) * (1 - .7 * f))
    for i in range(n - 1):
        for j in range(m): a_, b_, c_, d_ = i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j; I += [a_, c_, b_, a_, d_, c_]
    return np.array(V), np.array(I), np.array(C)
def sens(p, vers):
    """Faces tournées vers l'extérieur de leur morceau (vers=None) ou vers un point."""
    V, I, C = p; T = I.reshape(-1, 3).copy(); par = np.arange(len(V))
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for a, b, c in T: par[f(a)] = f(b); par[f(c)] = f(b)
    g = np.array([f(a) for a in T[:, 0]]); n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); m = V[T].mean(1)
    for k in np.unique(g):
        i = g == k; ferme = len(np.unique(T[i])) < 160; c = m[i].mean(0); s = (n[i] * (m[i] - c)).sum() if vers is None or ferme else (n[i] * (np.array(vers) - m[i])).sum()
        if s < 0: T[i] = T[i][:, ::-1]
    return V, T.ravel(), C
def tout(): return {'haut': sens(arcade(True), (0, 150, -200)), 'bas': sens(arcade(False), (0, 150, -200)), 'langue': sens(langue(), None), 'fond': sens(fond(), (0, 152, -66))}
