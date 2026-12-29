# Ciels photo (Poly Haven, CC0) : moitié haute, astre rabattu (le jeu dessine le sien), réécrits en RGBE. python3 dev/polyhaven/ciels.py <téléchargements> <nom du jeu>=<ciel>…
import sys, re, numpy as np
src = open('dev/world/skies.py').read(); exec(src[:src.index('S=sys.argv')])
for a in sys.argv[2:]:
    nom, c = a.split('='); v = read(f'{sys.argv[1]}/{c}/{c}_2k.hdr'); h = v[:512]; l = h.mean(2); L = np.asarray([[l[max(0, y - 3):y + 4, max(0, x - 3):x + 4].mean() for x in range(4, 2048, 8)] for y in range(4, 512, 8)]); y, x = np.unravel_index(L.argmax(), L.shape)
    m = np.median(l); print(nom, c, 'astre u %.3f hauteur %.3f rad' % ((x * 8 + 4) / 2048, (1 - (y * 8 + 4) / 512) * np.pi / 2), 'médiane', h.reshape(-1, 3).mean(0).round(4), 'haut', h[:200].mean((0, 1)).round(4), 'bas', h[440:].mean((0, 1)).round(4), 'max', l.max().round(1))
    if '--voir' in sys.argv[0:1]: continue
    k = np.percentile(l, 99.3) * 1.3; f = np.where(l > k, k / np.maximum(l, 1e-6) * (1 + .15 * np.log(np.maximum(l / k, 1))), 1); write(f'public/assets/hdr/{nom}.hdr', h * f[..., None])
