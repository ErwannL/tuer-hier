# Range les images des modèles dans une planche de 4 x 2 cases : <sortie>.webp (couleur) et <sortie>_n.webp (relief x, relief y, rugosité).
import sys, json, glob
from PIL import Image
src, out, L = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]); K = 1024
A = Image.new('RGB', (4 * K, 2 * K)); B = Image.new('RGB', (4 * K, 2 * K), (128, 128, 230))
def un(d, m): return Image.open(sorted(glob.glob(f'{src}/{d}/textures/*{m}*'))[0])
for d, _, x, y, t in L:
    z = (t * K, t * K); c = un(d, '_diff_').convert('RGB').resize(z, Image.LANCZOS); n = un(d, '_nor_gl_').convert('RGB').resize(z, Image.LANCZOS)
    arm = glob.glob(f'{src}/{d}/textures/*_arm_*'); r = Image.open(arm[0]).convert('RGB').split()[1] if arm else un(d, '_rough_'); r = (r.point(lambda v: v / 256).convert('L') if r.mode.startswith('I') else r.convert('L')).resize(z, Image.LANCZOS)
    A.paste(c, (x * K, y * K)); a, b, _ = n.split(); B.paste(Image.merge('RGB', (a, b, r)), (x * K, y * K))
A.save(out + '.webp', quality=82, method=6); B.save(out + '_n.webp', quality=88, method=6)
