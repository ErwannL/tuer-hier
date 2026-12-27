# Assemble les images de film.mjs en planches et trace les courbes : python3 dev/player/planche.py avant [apres]
import sys, glob, json, os
from PIL import Image, ImageDraw

for t in sys.argv[1:]:
    d = f'shots/film/{t}'
    for j in sorted(glob.glob(d + '/*.json')):
        n = os.path.basename(j)[:-5]; f = sorted(x for x in glob.glob(f'{d}/{n}_[0-9]*.jpg'))
        if not f: continue
        W, H, c = 480, 270, 4; r = -(-len(f) // c); im = Image.new('RGB', (W * c, H * r)); g = ImageDraw.Draw(im)
        for i, x in enumerate(f): im.paste(Image.open(x).resize((W, H), Image.LANCZOS), (i % c * W, i // c * H)); g.text((i % c * W + 8, i // c * H + 6), f"{t} {n} image {int(x[-7:-4])}", fill=(255, 255, 0))
        im.save(f'shots/film/{n}_{t}.jpg', quality=86)
def courbes():
    N = [x for x in ('hanche', 'visee', 'rafale', 'pistolet', 'rail') if all(os.path.exists(f'shots/film/{t}/{x}.json') for t in sys.argv[1:])]
    if not N: return
    C = [(1, 'recul visée (deg)'), (3, 'tangage caméra (deg)'), (7, 'arme z (mm)'), (8, 'arme tangage (deg)'), (9, 'champ (deg)')]
    w, h, col = 300, 170, [(200, 60, 40), (30, 110, 200)]; im = Image.new('RGB', (w * len(C), h * len(N)), 'white'); g = ImageDraw.Draw(im)
    for i, n in enumerate(N):
        for k, (c, nom) in enumerate(C):
            S = [[(x[0], x[c]) for x in json.load(open(f'shots/film/{t}/{n}.json'))] for t in sys.argv[1:]]; A = [y for s in S for _, y in s]; lo, hi = min(A), max(A); hi += (hi - lo < 1e-6); X = max(x for s in S for x, _ in s) or 1; ox, oy = k * w + 8, i * h + 18
            for s, cc in zip(S, col): P = [(ox + x / X * (w - 20), oy + (hi - y) / (hi - lo) * (h - 30)) for x, y in s]; g.line(P, fill=cc, width=2); [g.ellipse((x - 2, y - 2, x + 2, y + 2), fill=cc) for x, y in P]
            g.text((ox, i * h + 3), f'{n} : {nom} [{lo:.2f} ; {hi:.2f}]', fill='black')
    im.save('shots/film/courbes.png')
courbes()
