# Assemble les captures d'un dossier : python3 dev/player/mosaique.py dossier sortie colonnes largeur [noms,...]
import sys, glob, os
from PIL import Image, ImageDraw
d, o, c, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); n = sys.argv[5].split(',') if len(sys.argv) > 5 else sorted(os.path.basename(x)[:-4] for x in glob.glob(d + '/*.jpg'))
h = w * 9 // 16; im = Image.new('RGB', (w * c, h * -(-len(n) // c))); g = ImageDraw.Draw(im)
for i, x in enumerate(n): im.paste(Image.open(f'{d}/{x}.jpg').resize((w, h), Image.LANCZOS), (i % c * w, i // c * h)); g.text((i % c * w + 6, i // c * h + 4), x, fill=(255, 240, 0))
im.save(o, quality=88)
