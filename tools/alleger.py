"""Recompresse sur place les images de public/assets qui pèsent trop pour ce qu'elles montrent. À relancer après l'ajout de textures : python3 tools/alleger.py [image…]
La qualité est calée image par image, à la mesure : la plus basse qui garde une ressemblance de structure (SSIM, trois couleurs) d'au moins 0,975 et 33 dB d'écart moyen, sans dépasser 86 (couleurs) ou 81 (normales, occlusion et rugosité).
Une image déjà passée (art/allege.json garde les empreintes), ou qui ne gagnerait pas 12 %, reste telle quelle : jamais deux pertes de suite. Avec des noms (tex/rock_c), seules ces images sont reprises, même déjà passées."""
import glob, hashlib, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
R = 'public/assets/'; J = 'art/allege.json'; vu = json.load(open(J)) if os.path.exists(J) else {}; force = set(sys.argv[1:])
sha = lambda b: hashlib.sha1(b).hexdigest()[:10]; voir = lambda im: np.asarray(im.convert('RGB'), np.float32)
def flou(a, k=8):
    for x in (0, 1):
        c = np.cumsum(np.concatenate([np.zeros_like(a.take([0], x)), a], x), x, dtype=np.float64); a = (c.take(range(k, c.shape[x]), x) - c.take(range(0, c.shape[x] - k), x)) / k
    return a
def ssim(x, y):
    s = []
    for c in range(3): a, b = x[..., c], y[..., c]; ma, mb = flou(a), flou(b); s.append((((2 * ma * mb + 6.5) * (2 * (flou(a * b) - ma * mb) + 58.5)) / ((ma * ma + mb * mb + 6.5) * (flou(a * a) - ma * ma + flou(b * b) - mb * mb + 58.5))).mean())
    return float(np.mean(s))
psnr = lambda x, y: float(10 * np.log10(65025 / max(1e-9, ((x - y) ** 2).mean())))
def passe(f):
    b = open(f, 'rb').read(); k = f[len(R):]
    if k[:-5] not in force if force else vu.get(k) == sha(b): return k, vu.get(k), 0
    im = Image.open(io.BytesIO(b)); im.load(); S = voir(im); donnees = f.endswith(('_n.webp', '_orm.webp')) or '/world/' in f or 'detail_' in f or '/vfx/smoke' in f
    def essai(q): o = io.BytesIO(); im.save(o, 'webp', quality=q, method=6, exact=True, alpha_quality=90); n = o.getvalue(); X = voir(Image.open(io.BytesIO(n))); return n, ssim(X, S), psnr(X, S)
    lo, hi = 50, 81 if donnees else 86; bon = None
    while lo <= hi:
        q = (lo + hi) // 2; e = essai(q)
        if e[1] >= .975 and e[2] >= 33: bon = q, e; hi = q - 1
        else: lo = q + 1
    if not bon or len(bon[1][0]) > .88 * len(b): print(k, len(b), 'reste'); return k, sha(b), 0
    q, (n, s, p) = bon; print(f'{k} {len(b)} -> {len(n)}, qualité {q}, SSIM {s:.3f}, {p:.1f} dB', flush=True); open(f, 'wb').write(n); return k, sha(n), len(b) - len(n)
F = [f for d in ('tex', 'actors', 'vfx', 'world', 'player') for f in sorted(glob.glob(f'{R}{d}/*.webp'))]
with ThreadPoolExecutor(2) as ex: L = list(ex.map(passe, F))
json.dump({k: s for k, s, _ in L if s}, open(J, 'w'), separators=(',', ':')); print('gagné', sum(x[2] for x in L) / 1e6, 'Mo')
