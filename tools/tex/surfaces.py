"""Textures tuilables du site (python3 tools/tex/surfaces.py). 1024 px = 4 m sauf mention contraire."""
from lib import *

# ---------- Béton banché ----------
r = np.random.default_rng(1907)
edges = np.cumsum(np.r_[0, r.uniform(.8, 1.25, 26)]); edges = (edges / edges[-1] * N).astype(int)
h = np.zeros((N, N), np.float32); tone = h.copy(); gr = h.copy(); fin = h.copy()
grain_a, grain_b = noise(r, 1.0, 4, 420, 1, .06), noise(r, .7, 12, 512, 1, .035)
grain_a = warp(grain_a, 0, noise(r, 1.8, 2, 30) * 7)
for i in range(26):
    a, b = edges[i], edges[i + 1]; cuts = np.sort(r.integers(0, N, r.integers(1, 3)))
    sx, sy = r.integers(0, N, 2); s = slice(a, b)
    seg = np.searchsorted(cuts, np.arange(N)) % len(cuts)
    lev, tn = r.normal(0, .9, len(cuts)), r.normal(0, 1, len(cuts))
    rr = (np.arange(a, b)[:, None] + sy) % N; cc = (np.arange(N)[None] + sx + seg * 331) % N
    gr[s] = (grain_a[rr, cc] * .7 + grain_b[rr, cc] * .45) * r.uniform(.5, 1.25); h[s] = lev[seg]; tone[s] = tn[seg]
    t = (np.arange(a, b) - a) / (b - a); h[s] += (r.normal(0, .8) * (t - .5))[:, None]
    fin[a] = 1; fin[(a + 1) % N] = .6
    for c in cuts: fin[s, c] = .8
fin *= ss(-1.1, .4, noise(r, 1, 4, 60))
fin = blur(fin, .8) * 1.8
holes = [(256, 256), (768, 256), (256, 768), (768, 768)]
hole = np.zeros((N, N), np.float32); ring = hole.copy(); drip = hole.copy(); vs = noise(r, 1.0, 6, 300, .5, 14)
for x, y in holes:
    d = np.hypot(X - x, Y - y); hole = np.maximum(hole, 1 - ss(8.5, 11, d)); ring = np.maximum(ring, np.exp(-((d - 15) / 3.5) ** 2))
    dy = (Y - y) % N; w = 5 + dy * .018
    drip = np.maximum(drip, np.exp(-((X - x + noise(r, 2, 1, 8) * 2) / w) ** 2) * ss(4, 26, dy) * np.exp(-dy / 210))
low, mid, fine = noise(r, 1.7, 1, 12), noise(r, 1.2, 4, 80), noise(r, .35, 40, 512)
dens = ss(-.4, 1.8, noise(r, 1.5, 2, 24)) * .9 + .08
bub = np.maximum(pits(r, 1500, .9, 4.2, dens), pits(r, 6000, .6, 1.4))
groove = np.maximum(1 - ss(2.0, 4.5, np.minimum(Y, N - Y)), 1 - ss(1.2, 3.2, np.minimum(X, N - X)))
chip = ss(.9, 1.5, noise(r, 1.1, 8, 120)) * (1 - ss(6, 22, np.minimum(Y, N - Y)))
H = h * .9 + gr * .75 + fin * 1.6 - bub * 2.6 - hole * 11 + ring * .8 - groove * 5 - chip * 3 + fine * .22 + mid * .35
streak = ss(.2, 2.4, vs + low * .4)
base = rgb(150, 148, 142) * np.ones((N, N, 3), np.float32)
L = 1 + low * .045 + mid * .03 + tone * .042 + gr * .03 + fine * .018
def beton(L, ex=0): 
    c = base * L[..., None]
    c = mix(c, rgb(118, 112, 102), np.clip(low * .25 + .1, 0, .4) * .7)
    c = mix(c, rgb(84, 80, 74), np.clip(streak * .34 + drip * .5, 0, .8))
    c = mix(c, rgb(196, 194, 188), ss(1.1, 2.6, noise(np.random.default_rng(5), 1.1, 5, 160, .6, 5)) * .35)
    c = mix(c, rgb(72, 69, 65), np.clip(bub * .5 + groove * .6 + chip * .25, 0, .9))
    c = mix(c, rgb(30, 29, 28), hole * .9); c = mix(c, rgb(170, 168, 162), ring * .35)
    return mix(c, rgb(178, 175, 168), np.clip(fin * .35, 0, .5))
rough = .80 + fine * .025 - gr * .015 + bub * .1 - ss(.8, 2, low) * .06
save('concrete', beton(L), H, rough)

# ---------- Le même, vieilli : mêmes planches, donc mélangeable au pixel près ----------
r = np.random.default_rng(77)
ck = cracks(r, 9, 5, 26) * ss(-.6, .5, noise(r, 1.4, 1, 10)); ck2 = cracks(r, 60, 2.6, 14) * ss(.3, 1.2, noise(r, 1.4, 1, 14))
near = ss(.05, .5, blur(ck, 22) * 6)
spn = noise(r, 1.35, 3, 200) + near * .8; spall = ss(1.55, 1.75, spn); spedge = ss(1.3, 1.55, spn) - spall
rubble = noise(r, .8, 10, 300)
H2 = H * (1 - spall * .8) - ck * 9 - ck2 * 3 - spall * (9 + rubble * 2.2) + fine * .2
soot = ss(-.3, 1.7, noise(r, 1.2, 3, 260, .55, 9) + noise(r, 1.8, 1, 8) * .7)
mossm = ss(.55, 1.7, noise(r, 1.25, 2, 260) + near * .6 + ck * .6 + groove * 1.2 - spall * .4) ; mf = noise(r, .3, 30, 512)
rust = ss(1.9, 2.8, noise(r, 1.1, 3, 200, .5, 9) + spall * .8)
c = beton(L * .93)
c = mix(c, rgb(66, 63, 58), soot * .62)
c = mix(c, rgb(150, 143, 130) * (1 + rubble[..., None] * .12), spall * .85); c = mix(c, rgb(186, 182, 172), spedge * .3)
c = mix(c, rgb(118, 66, 34), rust * .55)
c = mix(c, rgb(72, 73, 50) * (1 + mf[..., None] * .22), mossm * .62)
c = mix(c, rgb(28, 26, 24), np.clip(ck * .95 + ck2 * .6, 0, 1))
save('concrete_dirty', c, H2 + mossm * (2 + mf * 1.1), rough + mossm * .12 + spall * .1 - soot * .04)

# ---------- Dallage : dalles de 2 m désactivées ----------
r = np.random.default_rng(404)
f1, f2 = worley(r, 3600); peb = 1 - ss(1, 7, f1); pid = noise(r, .1, 60, 300)
jx, jy = np.minimum(X % 512, 512 - X % 512), np.minimum(Y % 512, 512 - Y % 512); jd = np.minimum(jx, jy); joint = 1 - ss(2.5, 4.5, jd); bev = 1 - ss(4, 11, jd)
low, mid, fine = noise(r, 1.7, 1, 12), noise(r, 1.1, 5, 120), noise(r, .3, 40, 512)
st = np.zeros((N, N), np.float32)
for i in range(2):
    for j in range(2): st[i * 512:(i + 1) * 512, j * 512:(j + 1) * 512] = r.normal(0, 1)
ck = cracks(r, 7, 3.2, 26) * ss(.35, .9, noise(r, 1.5, 1, 6))
expo = ss(-.2, 1.3, noise(r, 1.2, 2, 60))
H = peb * expo * 1.5 + fine * .3 + mid * .4 - joint * 8 - bev * 1.6 - ck * 5 - pits(r, 2200, .8, 3) * 1.8
c = rgb(136, 134, 128) * (1 + low * .05 + mid * .035 + st * .035 + fine * .03 + peb * expo * pid * .13)[..., None]
c = mix(c, rgb(78, 74, 68), ss(.4, 2.4, noise(r, 1.4, 2, 120)) * .5)
c = mix(c, rgb(66, 63, 57), np.clip(bev * .3 + joint * .85 + ck * .85, 0, .95))
c = mix(c, rgb(82, 86, 54), joint * ss(.2, 1.2, mid) * .7)
save('concrete_floor', c, H, .78 + fine * .03 - expo * .03 + joint * .1 - ss(.9, 2, low) * .14)

# ---------- Bardage de panneaux d'acier peints, rivets (4 m) ----------
r = np.random.default_rng(88)
Hh, c = np.zeros((N, N), np.float32), np.ones((N, N, 3), np.float32) * rgb(122, 128, 128); jm = Hh.copy(); riv = Hh.copy(); tn = Hh.copy()
pw, ph = 512, 256
for row in range(4):
    off = (row % 2) * 256; x = (X - off) % pw; y = Y - row * ph; inr = (y >= 0) & (y < ph)
    d = np.minimum(np.minimum(x, pw - x), np.minimum(y, ph - y)); jm = np.where(inr, 1 - ss(1.5, 3.2, d), jm)
    for k in range(2): tn = np.where(inr & (((X - off) % N) // pw == k), r.normal(0, 1), tn)
    gx, gy = (x - 16 + 26.67) % 53.33 - 26.67 if False else np.abs((x - 16) % 53.333 - 26.667) - 26.667, np.minimum(np.abs(y - 13), np.abs(y - ph + 13))
    dr = np.hypot(np.abs(gx), gy); gx2, gy2 = np.minimum(np.abs(x - 13), np.abs(x - pw + 13)), np.abs((y - 13) % 57.5 - 28.75) - 28.75
    dr = np.minimum(dr, np.hypot(gx2, np.abs(gy2))); riv = np.where(inr, np.maximum(riv, np.sqrt(np.clip(1 - (dr / 5.2) ** 2, 0, 1))), riv)
low, mid, fine = noise(r, 1.7, 1, 10), noise(r, 1.1, 6, 160), noise(r, .4, 40, 512); vs = noise(r, 1.0, 5, 300, .5, 14)
scr = ss(2.2, 3.2, noise(r, .7, 20, 512, 9, .5)) * .8 + ss(2.4, 3.3, noise(r, .7, 20, 512, .5, 9)) * .4
wear = ss(1.35, 1.65, noise(r, 1.1, 5, 300) + blur(jm, 5) * 1.6 + blur(riv, 3) * .7); redge = ss(1.05, 1.35, noise(r, 1.1, 5, 300) * 0 + blur(wear, 3) * 2.2)
rs = np.clip(blur(wear, 1) * ss(.2, 1.6, mid + .8), 0, 1); run = ss(.8, 2.3, vs + blur(jm, 14) * 2.4)
Hh = low * 1.4 + riv * 4 - jm * 6 + fine * .09 - wear * .8 + rs * mid * .5 - scr * .4
c *= (1 + low * .035 + tn * .05 + mid * .02 + fine * .012)[..., None]
c = mix(c, rgb(78, 74, 68), run * .42); c = mix(c, rgb(118, 118, 114), wear * .8); c = mix(c, rgb(112, 62, 34) * (1 + mid[..., None] * .16), rs * .85)
c = mix(c, rgb(160, 162, 160), scr * .4); c = mix(c, rgb(24, 24, 24), jm * .9)
save('panel', c, Hh, .46 + low * .03 + mid * .03 + run * .16 + rs * .35 - scr * .1, np.clip(.25 + wear * .55 - rs * .7 + scr * .4, 0, 1))

# ---------- Tôle nervurée (2 m, 8 ondes), presque blanche : teintée par couleur de sommet ----------
r = np.random.default_rng(31)
u = (X % 128) / 128; prof = ss(.08, .22, u) * (1 - ss(.58, .72, u))
low, mid, fine = noise(r, 1.7, 1, 10), noise(r, 1.1, 6, 200), noise(r, .4, 40, 512); vs = noise(r, 1.0, 5, 300, .5, 14)
edge = np.exp(-((u - .22) / .03) ** 2) + np.exp(-((u - .58) / .03) ** 2)
wear = ss(1.7, 2.0, noise(r, 1.0, 6, 360) + edge * .55); run = ss(.9, 2.4, vs + blur(wear, 16) * 3)
c = rgb(214, 212, 206) * (1 + low * .03 + fine * .015 + mid * .02)[..., None]
c = mix(c, rgb(120, 104, 86), run * .45); c = mix(c, rgb(108, 60, 34) * (1 + mid[..., None] * .2), wear * .9); c = mix(c, rgb(150, 146, 140), (1 - prof) * .18)
save('corrug', c, prof * 22 + low * 1.2 + fine * .08 - wear * .7, .5 + mid * .03 + wear * .35 + run * .12, np.clip(.12 - wear * .1, 0, 1), ao=.72 + prof * .28)

# ---------- Caillebotis (1 m, alpha) ----------
r = np.random.default_rng(12)
bx = np.abs(X % 64 - 32); by = np.abs(Y % 256 - 128); a1 = 1 - ss(6.5, 8.5, bx); a2 = 1 - ss(5.5, 7.5, by); al = np.maximum(a1, a2)
al = np.maximum(al, np.maximum(1 - ss(9, 11, np.minimum(X, N - X)), 1 - ss(9, 11, np.minimum(Y, N - Y))))
mid = noise(r, 1.1, 5, 200); rs = ss(.9, 1.8, mid)
c = mix(rgb(112, 114, 114) * (1 + mid * .05)[..., None], rgb(108, 62, 36), rs * .7); c = mix(c, rgb(170, 172, 172), np.exp(-(bx / 2.5) ** 2) * .35)
save('grating', c, np.maximum(a1 * (1 - (bx / 9) ** 2 * .5), a2 * .6) * 7, .5 + rs * .3, .8 - rs * .6, ao=.55 + .45 * al, alpha=al)

# ---------- Enrobé ----------
r = np.random.default_rng(65)
f1, f2 = worley(r, 5200); st = 1 - ss(1, 7.5, f1); pid = noise(r, .1, 60, 300); low, mid, fine = noise(r, 1.7, 1, 10), noise(r, 1.1, 5, 160), noise(r, .2, 60, 512)
ck = np.maximum(cracks(r, 10, 4, 26) * ss(-.1, .9, noise(r, 1.4, 1, 8)), cracks(r, 130, 3, 9) * ss(1.2, 1.7, noise(r, 1.5, 1, 9)))
pat = 0 * mid
H = st * 1.5 * (1 - pat * .6) + fine * .5 + mid * .5 - ck * 6 + pat * 1.4
c = rgb(70, 70, 71) * (1 + low * .06 + mid * .05 + fine * .07 + st * pid * .16)[..., None]
c = mix(c, rgb(48, 48, 50), pat * .55); c = mix(c, rgb(104, 98, 88), ss(.7, 2.3, noise(r, 1.3, 2, 100)) * .4); c = mix(c, rgb(22, 21, 20), ck * .85)
save('asphalt', c, H, .84 + fine * .03 - pat * .08)
