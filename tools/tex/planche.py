"""Planche de contrôle : range des captures du musée en grille. python3 tools/tex/planche.py sortie.jpg colonnes largeur image1 image2 …"""
import sys
from PIL import Image
out, n, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L = [Image.open(f).convert('RGB') for f in sys.argv[4:]]; h = w * L[0].height // L[0].width
G = Image.new('RGB', (n * w, (len(L) + n - 1) // n * h))
for i, im in enumerate(L): G.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
G.save(out, quality=88)
