# Matières scannées (Poly Haven, CC0) -> public/assets/tex, en 2048. python3 dev/polyhaven/matieres.py <dossier des téléchargements> <anciennes images 1024>
# « neuf » : la matière remplace l'ancienne, ramenée à la même teinte moyenne ; « grain » : l'ancienne garde joints et taches (le décor s'y cale), le scan apporte son grain, ses rayures et son relief.
import sys, numpy as np
from PIL import Image, ImageFilter
S, V, T, N = sys.argv[1], sys.argv[2], 'public/assets/tex/', 2048
def lis(p): return np.asarray(Image.open(p).convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float32)
def ph(m, c): return lis(f'{S}/{m}/{m}_{c}_2k.jpg')
def sauve(a, nom, q): Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8)).save(T + nom + '.webp', 'webp', quality=q, method=6); print(nom)
def flou(a, r): return np.asarray(Image.fromarray(np.clip(np.pad(a, ((r * 3,) * 2, (r * 3,) * 2, (0, 0)), 'wrap'), 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)))[r * 3:-r * 3, r * 3:-r * 3].astype(np.float32)
for nom, m, tein in [('d_croute', 'mud_cracked_dry_03', .55), ('d_cailloux', 'rocky_trail', .9)]:
    c = ph(m, 'diff'); v = lis(f'{V}/{nom}_c.webp'); c *= (1 - tein) + tein * v.mean((0, 1)) / c.mean((0, 1)); c *= v.mean() / c.mean(); sauve(c, nom + '_c', 80)
    n = ph(m, 'nor_gl'); h = ph(m, 'disp')[..., 0]; vh = lis(f'{V}/{nom}_n.webp')[..., 2]; h = (h - h.mean()) / h.std() * vh.std() * .8 + vh.mean(); sauve(np.dstack([n[..., 0], n[..., 1], h]), nom + '_n', 84)
for nom, m, f in [('asphalt', 'clean_asphalt', 1.5), ('concrete', 'concrete_floor_worn_001', 1.5), ('concrete_floor', 'concrete_floor_worn_001', 1.7), ('d_bitume', 'clean_asphalt', 1.4)]:
    c = ph(m, 'diff'); g = c.mean(2, keepdims=True); g = 1 + (g / np.maximum(flou(np.repeat(g, 3, 2), 60)[..., :1], 1) - 1) * f; sauve(lis(f'{V}/{nom}_c.webp') * g, nom + '_c', 80)
    n = lis(f'{V}/{nom}_n.webp'); s = ph(m, 'nor_gl'); a = n.copy(); a[..., :2] = n[..., :2] + (s[..., :2] - s[..., :2].mean((0, 1))) * .9
    if not nom.startswith('d_'): x = (a[..., 0] - 127.5) / 127.5; y = (a[..., 1] - 127.5) / 127.5; a[..., 2] = 127.5 + 127.5 * np.sqrt(np.clip(1 - x * x - y * y, .05, 1))
    sauve(a, nom + '_n', 84)
    if not nom.startswith('d_'): o = lis(f'{V}/{nom}_orm.webp'); r = ph(m, 'arm'); o[..., 1] += (r[..., 1] - r[..., 1].mean()) * .8; o[..., 0] *= .5 + .5 * r[..., 0] / r[..., 0].mean(); sauve(o, nom + '_orm', 78)
