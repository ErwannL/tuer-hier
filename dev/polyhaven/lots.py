# Planche d'un lot (lots.mjs) : couleur (occlusion douce comprise) + alpha (découpe ou métal), relief x y + rugosité. Un modèle à plusieurs matières range ses images côte à côte dans sa case.
import sys, json, glob, io, os, struct, re, numpy as np
from PIL import Image
src, out, C = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]); K = C['px']; W, H = C['L'] * K, C['H'] * K; PW, PH = (W // 4) * 4, (H // 4) * 4
A = np.zeros((H, W, 4), np.uint8); A[..., 3] = 0 if not C['decoupe'] else 255; B = np.zeros((H, W, 3), np.uint8); B[:] = (128, 128, 200)
CLAIR = {'wild_rooibos_bush': 1.9, 'othonna_cerarioides': 1.15, 'searsia_lucida': 1.2, 'searsia_burchellii': 1.25}
def gris(i): return Image.fromarray((np.asarray(i).astype(np.float32) / 257).astype(np.uint8)) if i.mode.startswith('I') else i.convert('L')
def modele(d):
    f = [x for x in glob.glob(f'{src}/{d}/*.gl*') if x.endswith(('.gltf', '.glb'))][0]; b = open(f, 'rb').read(); binaire = b''
    if f.endswith('.glb'): n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); binaire = b[28 + n:]
    else: j = json.loads(b)
    def image(t):
        if t is None: return None
        i = j['images'][j['textures'][t['index']].get('source', 0)]
        if 'uri' in i: return Image.open(f'{src}/{d}/' + i['uri'])
        v = j['bufferViews'][i['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(binaire[o:o + v['byteLength']]))
    def nomimage(t):
        if t is None: return ''
        i = j['images'][j['textures'][t['index']].get('source', 0)]; return os.path.basename(i.get('uri') or i.get('name', ''))
    return {m['name']: (image(m['pbrMetallicRoughness'].get('baseColorTexture')), image(m.get('normalTexture')), image(m['pbrMetallicRoughness'].get('metallicRoughnessTexture')), m, nomimage(m['pbrMetallicRoughness'].get('baseColorTexture'))) for m in j['materials']}
for e in C['m']:
    M = modele(e['dos'])
    for k, nom in enumerate(e['mats']):
        c, n, r, m, ni = M[nom]; w = int(e['w'] * K) // len(e['mats']); h = int(e['h'] * K); x = int(e['x'] * K) + k * w; y = int(e['y'] * K); z = (w, h); f = m['pbrMetallicRoughness']
        col = np.asarray((c.convert('RGB') if c else Image.new('RGB', (8, 8), tuple(int(255 * v ** .4545) for v in f.get('baseColorFactor', [1, 1, 1])[:3]))).resize(z, Image.LANCZOS)).astype(np.float32)
        nor = np.asarray((n.convert('RGB') if n else Image.new('RGB', (8, 8), (128, 128, 255))).resize(z, Image.LANCZOS)); rg = None if r is None else np.asarray(r.convert('RGB').resize(z, Image.LANCZOS))
        col *= CLAIR.get(e['dos'], 1); rug = np.full((h, w), int(255 * f.get('roughnessFactor', 1)), np.uint8) if rg is None else rg[..., 1]; met = np.full((h, w), int(255 * f.get('metallicFactor', 0)), np.uint8) if rg is None else rg[..., 2]
        if e['dos'] == 'barrel_03': # peinture bleue rendue grise : la teinte vient du décor (couleur de sommet)
            l = col.mean(2, keepdims=True); p = np.clip((col[..., 2:3] - col[..., 0:1] - 12) / 40, 0, 1); col = col * (1 - p) + np.clip(l / np.median(l[p > .5]) * 175, 0, 235) * p
        arm = glob.glob(f"{src}/{e['dos']}/textures/*arm*")
        if arm and len(e['mats']) == 1: ao = np.asarray(Image.open(arm[0]).convert('RGB').resize(z, Image.LANCZOS))[..., :1].astype(np.float32) / 255; col *= .55 + .45 * ao
        al = met
        if C['decoupe']: al = np.asarray(gris(Image.open(f"{src}/{e['dos']}/{e['alpha']}")).resize(z, Image.LANCZOS)) if e['alpha'] and (len(e['mats']) == 1 or ni.startswith(re.sub(r'_(alpha|opacity).*', '', os.path.basename(e['alpha'])) + '_diff')) else np.full((h, w), 255, np.uint8)
        A[y:y + h, x:x + w] = np.dstack([np.clip(col, 0, 255), al]).astype(np.uint8); B[y:y + h, x:x + w] = np.dstack([nor[..., 0], nor[..., 1], rug])
Image.fromarray(A, 'RGBA').save(out + '.webp', quality=82 if C['decoupe'] else 76, alpha_quality=85 if C['decoupe'] else 40, method=6, exact=True); Image.fromarray(B).save(out + '_n.webp', quality=86, method=6); print(out, [os.path.getsize(out + s) for s in ('.webp', '_n.webp', '.bin')])
