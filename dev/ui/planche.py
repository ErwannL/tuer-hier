# Assemble les quatre tailles d'un écran sur une planche.
import sys; from PIL import Image
out, names, sizes = sys.argv[1:4]; W = [s.split('x')[0] for s in sizes.split(',')]
for n in names.split(','):
    ims = []
    for w in W:
        try: ims.append(Image.open(f'{out}/{n}-{w}.jpg'))
        except OSError: pass
    c = 2 if len(ims) > 1 else 1; H = [round(960 * i.height / i.width) for i in ims]; rows = [max(H[k:k + c]) for k in range(0, len(ims), c)]
    P = Image.new('RGB', (960 * c + 8 * (c - 1), sum(rows) + 8 * (len(rows) - 1)), 'magenta')
    y = 0
    for k, i in enumerate(ims):
        P.paste(i.resize((960, H[k]), Image.LANCZOS), ((k % c) * 968, y))
        if k % c == c - 1: y += rows[k // c] + 8
    P.save(f'{out}/P-{n}.jpg', quality=85)
