"""Versions allégées des images (moitié de taille ; quart pour les matières en 2048) et ciels HDR compactés, rangés dans art/petit. Appelé par tools/build.mjs avec la liste des sources à refaire."""
import io, os, sys
import numpy as np
from PIL import Image

def image(src, dst):
    im = Image.open(src); r = 4 if '/tex/' in src and im.width >= 2048 and 'decals' not in src and 'imprimes' not in src and 'enseignes' not in src else 2; im = im.resize((im.width // r, im.height // r), Image.LANCZOS if im.mode == 'RGB' else Image.BOX)
    im.save(dst, 'webp', quality=38 if src.endswith(('_n.webp', '_orm.webp')) else 52, method=6, exact=True, alpha_quality=85)

def hdr(b):
    i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); _, H, _, W = b[i:j].split(); H, W = int(H), int(W); i = j + 1; o = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        i += 4
        for c in range(4):
            x = 0
            while x < W:
                n = b[i]; i += 1
                if n > 128: o[y, x:x + n - 128, c] = b[i]; i += 1; x += n - 128
                else: o[y, x:x + n, c] = np.frombuffer(b, np.uint8, n, i); i += n; x += n
    return o[..., :3] * (2.0 ** (o[..., 3].astype(int) - 136))[..., None]

def ciel(src, dst, B=16):
    """valeur = (webp / 255)² × M ; M : maximum local en log2 par case de 16 pixels, lissé (bilinéaire, bouclé en x). Fichier : W/16, H/16 (u16), M (u8), webp."""
    v = hdr(open(src, 'rb').read()); m = v.max(2); H, W = m.shape; h, w = H // B, W // B; g = m.reshape(h, B, w, B).max((1, 3))
    p = np.pad(g, ((1, 1), (0, 0)), 'edge'); p = np.concatenate([p[:, -1:], p, p[:, :1]], 1); g = np.max([p[1 + a:h + 1 + a, 1 + b:w + 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)], 0)
    q = np.ceil((np.log2(np.maximum(g, 1e-4)) + 14) * 8.5).clip(0, 255).astype(np.uint8); G = 2 ** (q / 8.5 - 14)
    y, x = (np.arange(H) + .5) / B - .5, (np.arange(W) + .5) / B - .5; a, c = np.floor(y).astype(int), np.floor(x).astype(int); fy, fx = (y - a)[:, None], (x - c)[None]
    L = lambda i, j: G[i.clip(0, h - 1)][:, j % w]; M = (L(a, c) * (1 - fx) + L(a, c + 1) * fx) * (1 - fy) + (L(a + 1, c) * (1 - fx) + L(a + 1, c + 1) * fx) * fy
    o = io.BytesIO(); Image.fromarray((np.sqrt((v / M[..., None]).clip(0, 1)) * 255 + .5).astype(np.uint8)).save(o, 'webp', quality=94, method=6)
    open(dst, 'wb').write(np.array([w, h], '<u2').tobytes() + q.tobytes() + o.getvalue())

for a in sys.argv[1:]:
    src, dst = a.split('>'); os.makedirs(os.path.dirname(dst), exist_ok=True); (ciel if src.endswith('.hdr') else image)(src, dst)
