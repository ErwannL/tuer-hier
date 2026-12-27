"""Recompresse sur place les images de public/assets qui pèsent trop pour ce qu'elles montrent. À relancer après l'ajout de textures : python3 tools/alleger.py
Couleurs : qualité 86 ; normales et occlusion/rugosité : 81. Une image déjà passée (art/allege.json garde les empreintes), ou qui ne gagnerait pas 12 %, reste telle quelle : jamais deux pertes de suite."""
import glob, hashlib, io, json, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
R = 'public/assets/'; J = 'art/allege.json'; vu = json.load(open(J)) if os.path.exists(J) else {}
sha = lambda b: hashlib.sha1(b).hexdigest()[:10]
def passe(f):
    b = open(f, 'rb').read(); k = f[len(R):]
    if vu.get(k) == sha(b): return k, vu[k], 0
    im = Image.open(io.BytesIO(b)); o = io.BytesIO(); donnees = f.endswith(('_n.webp', '_orm.webp')) or '/world/' in f or 'detail_' in f or '/vfx/smoke' in f
    im.save(o, 'webp', quality=81 if donnees else 86, method=6, exact=True, alpha_quality=90); n = o.getvalue()
    if len(n) > .88 * len(b): return k, sha(b), 0
    open(f, 'wb').write(n); return k, sha(n), len(b) - len(n)
F = [f for d in ('tex', 'actors', 'vfx', 'world', 'player') for f in sorted(glob.glob(f'{R}{d}/*.webp'))]
with ThreadPoolExecutor(2) as ex: L = list(ex.map(passe, F))
json.dump({k: s for k, s, _ in L}, open(J, 'w'), separators=(',', ':')); print('gagné', sum(x[2] for x in L) / 1e6, 'Mo')
