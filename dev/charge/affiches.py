"""Écrit les affiches choisies : python3 dev/charge/affiches.py averse=place soir=quai … (1280 × 720, webp, comme les cinq premières)."""
import os, sys
from PIL import Image
for a in sys.argv[1:]:
    e, v = a.split('='); d = f'public/assets/affiche/{e}.webp'; im = Image.open(f'shots/jeu/affiche-{e}-{v}.png').convert('RGB').crop((16, 9, 1264, 711)).resize((1280, 720), Image.LANCZOS)
    for q in range(84, 40, -4):
        im.save(d, 'webp', quality=q, method=6)
        if os.path.getsize(d) < 140000: break
    print(d, q, os.path.getsize(d))
