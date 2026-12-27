"""Fin de planche : l'alpha devient la brillance, fibre du papier, bords prolongés, webp.   imprimes.py <dossier> <sortie.webp> <rectangles json>"""
import sys, json, re, numpy as np
from PIL import Image
D, OUT, R = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]); a = np.asarray(Image.open(D + '/planche.png').convert('RGBA')).copy(); S = a.shape[0]
src = open('tools/tex/imprimes.liste.mjs').read(); INF = {m[0]: (int(m[1]), m[2]) for m in re.findall(r"\['(\w+)', \d+, \d+, [\d.]+, (\d), '(\w)'", src)}; rn = np.random.default_rng(3); out = np.zeros_like(a)
gl = {0: 255, 1: 206, 2: 160}
for n, (x, y, w, h) in R.items():
    b, f = INF[n]; t = a[y:y + h, x:x + w].astype(np.float32); A = t[..., 3]
    if n == 'photo': al = np.asarray(Image.open(D + '/photo.png'))[..., 3].astype(np.float32) if t.any() else np.full((h, w), 255.)
    elif f == 'r': al = np.full((h, w), gl[b], np.float32)
    elif f == 'c': Y, X = np.mgrid[0:h, 0:w]; al = np.full((h, w), gl[b], np.float32)
    else: al = np.where(A > 110, gl[b], 0).astype(np.float32); m = A > 0; t[~m, :3] = t[m, :3].mean(0) if m.any() else 0
    if b == 0 and f == 'r': # fibre : grain doux du papier, à peine plus qu'un bit
        q = rn.normal(0, 1, (h // 2 + 1, w // 2 + 1)); q = np.asarray(Image.fromarray(q.astype(np.float32)).resize((w, h), Image.BICUBIC)); t[..., :3] += q[..., None] * 1.5
    t[..., 3] = al; out[y:y + h, x:x + w] = np.clip(t, 0, 255)
    p = 4; X0, Y0, X1, Y1 = max(0, x - p), max(0, y - p), min(S, x + w + p), min(S, y + h + p); iy = np.clip(np.arange(Y0, Y1), y, y + h - 1); ix = np.clip(np.arange(X0, X1), x, x + w - 1); e = out[iy][:, ix]; out[Y0:Y1, X0:X1] = e
Image.fromarray(out, 'RGBA').save(OUT, quality=60, method=6, alpha_quality=40, exact=True); import os; print(OUT, os.path.getsize(OUT) // 1024, 'ko'); Image.fromarray(out, 'RGBA').save(D + '/finale.png')
