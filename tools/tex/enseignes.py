"""Enseignes, affiches, panneaux et cadrans de la ville basse : une planche RGBA de 4096 × 2048 dessinée en cotes de 2048 × 1024, et ses rectangles dans src/sites/ville/planche.js.
python3 tools/tex/enseignes.py   (depuis la racine du jeu ; les affiches viennent de la planche des imprimés, donc après imprimes.mjs)"""
import subprocess, math, json, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H, Z = 2048, 1024, 2; im = Image.new('RGBA', (W * Z, H * Z), (0, 0, 0, 0)); R = {}
class Crayon: # dessine en cotes de 2048, Z fois plus fin
    def __init__(s, t): s.d = ImageDraw.Draw(t)
    def __getattr__(s, n):
        def f(p, *a, **k):
            if 'width' in k: k['width'] = round(k['width'] * Z)
            if n == 'rounded_rectangle': a = (a[0] * Z,)
            q = [tuple(v * Z for v in e) if isinstance(e, (tuple, list)) else e * Z for e in p]
            if n in ('rectangle', 'rounded_rectangle', 'ellipse') and not isinstance(p[0], (tuple, list)): q[2] += Z - 1; q[3] += Z - 1
            return getattr(s.d, n)(q, *a, **k)
        return f
    def text(s, p, t, font, fill): s.d.text((p[0] * Z, p[1] * Z), t, font=font.f, fill=fill)
class Police:
    def __init__(s, f, t): s.f = ImageFont.truetype(f, round(t * Z))
    def getlength(s, t): return s.f.getlength(t) / Z
    def getbbox(s, t): return [v / Z for v in s.f.getbbox(t)]
d = Crayon(im)
LISTE = {n: [int(v) for v in r.split(',')[:4]] for n, r in re.findall(r'^  (\w+): \[([^\]]+)\]', open('src/level/imprimes.js').read(), re.M)}; IMP = Image.open('public/assets/tex/imprimes_c.webp').convert('RGB')
def imprime(n, src, x, y, w, h):
    a, b, c, e = LISTE[src]; im.paste(IMP.crop((a, b, a + c, b + e)).resize((w * Z, h * Z), Image.LANCZOS).convert('RGBA'), (x * Z, y * Z)); pose(n, x, y, w, h); rn = np.random.default_rng(5)
def trouve(q): return subprocess.check_output(['fc-match', '-f', '%{file}', q]).decode()
F = {k: trouve(q) for k, q in dict(serif='Caladea:style=Bold', serifi='Caladea:style=Bold Italic', sans='Inter Display:style=Black', fin='Inter:style=Medium', gras='Inter:style=Bold', carl='Carlito:style=Bold', char='Bitstream Charter:style=Bold', chari='Bitstream Charter:style=Bold Italic', mono='JetBrains Mono:style=Bold').items()}
def police(f, s): return Police(F[f], s)
def ecrit(x, y, w, h, t, f, col, marge=.12, esp=0, haut=.62, dy=0):
    s = int(h * haut * 1.35); t2 = t
    while s > 6:
        p = police(f, s); L = sum(p.getlength(c) + esp * s for c in t2) - esp * s if esp else p.getlength(t2); b = p.getbbox('H')
        if L < w * (1 - 2 * marge) and (b[3] - b[1]) < h * haut: break
        s -= 1
    p = police(f, s); b = p.getbbox('H'); X = x + (w - L) / 2; Yy = y + (h - (b[3] - b[1])) / 2 - b[1] + dy
    if esp:
        for c in t2: d.text((X, Yy), c, font=p, fill=col); X += p.getlength(c) + esp * s
    else: d.text((X, Yy), t2, font=p, fill=col)
def pose(n, x, y, w, h): R[n] = [x, y, w, h]
# ---------- bandeaux de boutique, 512 × 96
B = [('horloger', 'HORLOGERIE DU LAC', 'serif', (28, 44, 38), (226, 196, 120), .06), ('boulanger', 'Boulangerie Aubry', 'chari', (120, 38, 26), (247, 228, 188), 0), ('cafe', 'CAFÉ DE L’HORLOGE', 'serif', (92, 20, 22), (250, 226, 170), .05), ('pharmacie', 'PHARMACIE', 'sans', (18, 92, 58), (240, 250, 240), .08),
     ('librairie', 'Librairie des Cimes', 'char', (24, 40, 72), (236, 224, 196), 0), ('tabac', 'TABAC  PRESSE', 'sans', (150, 26, 22), (250, 244, 232), .04), ('cinema', 'CINÉMA LE BELVÉDÈRE', 'sans', (22, 20, 26), (255, 206, 96), .05), ('hotel', 'HÔTEL DES ALPES', 'serif', (34, 34, 38), (236, 214, 160), .1),
     ('banque', 'CRÉDIT ALPIN', 'char', (40, 56, 70), (228, 232, 232), .08), ('fleurs', 'Fleurs & Saisons', 'serifi', (58, 92, 60), (250, 236, 226), 0), ('poisson', 'POISSONNERIE DU PORT', 'carl', (18, 74, 104), (240, 246, 246), .04), ('coiffeur', 'Salon Mireille', 'chari', (178, 150, 142), (52, 26, 30), 0),
     ('optique', 'OPTIQUE LÉMANE', 'gras', (232, 232, 226), (24, 60, 96), .06), ('epicerie', 'Épicerie fine', 'serif', (196, 164, 88), (44, 26, 14), 0), ('quincaille', 'QUINCAILLERIE VUARNET', 'carl', (62, 60, 56), (244, 190, 60), .03), ('modiste', 'Maison Colombe', 'chari', (30, 26, 34), (238, 208, 206), 0),
     ('brasserie', 'BRASSERIE DU PORT', 'serif', (14, 58, 50), (250, 214, 130), .05), ('laverie', 'LAVERIE  7 h à 22 h', 'gras', (210, 222, 226), (20, 70, 120), .02), ('halles', 'HALLES CENTRALES', 'serif', (46, 62, 54), (232, 222, 196), .12), ('depot', 'DÉPÔT DES TRAMWAYS', 'carl', (72, 26, 22), (240, 228, 204), .06),
     ('gare', 'EMBARCADÈRE', 'sans', (18, 44, 78), (244, 244, 236), .12), ('passage', 'PASSAGE DE L’HORLOGE', 'serif', (40, 30, 24), (238, 200, 118), .08), ('garage', 'GARAGE DU LAC', 'sans', (204, 164, 40), (30, 28, 26), .05), ('metro', 'PLACE DE L’HORLOGE', 'gras', (16, 48, 104), (250, 250, 250), .05)]
for i, (n, t, f, fond, enc, esp) in enumerate(B):
    x, y = i % 4 * 512, i // 4 * 96; d.rectangle([x, y, x + 511, y + 95], fill=fond + (255,)); c = tuple(int(a * .55 + b * .45) for a, b in zip(fond, enc)); d.rectangle([x + 7, y + 7, x + 504, y + 88], outline=c + (255,), width=2); d.line([x + 1, y + 1, x + 510, y + 1], fill=tuple(int(v + (255 - v) * .22) for v in fond) + (255,), width=2); d.line([x + 1, y + 94, x + 510, y + 94], fill=tuple(int(v * .5) for v in fond) + (255,), width=2); ecrit(x + 1.6, y + 1.8, 512, 96, t, f, tuple(int(v * .45) for v in fond) + (255,), .07, esp, .46); ecrit(x, y, 512, 96, t, f, enc + (255,), .07, esp, .46); pose(n, x + 1, y + 1, 510, 94)
# ---------- cadran, 256
def cadran(x, y, s):
    d.ellipse([x + 2, y + 2, x + s - 3, y + s - 3], fill=(34, 30, 26, 255)); d.ellipse([x + 10, y + 10, x + s - 11, y + s - 11], fill=(244, 238, 220, 255)); c = s / 2
    for m in range(60): a = m * math.pi / 30; r0, r1 = s * .43, s * (.395 if m % 5 == 0 else .415); d.line([x + c + math.sin(a) * r0, y + c - math.cos(a) * r0, x + c + math.sin(a) * r1, y + c - math.cos(a) * r1], fill=(30, 28, 26, 255), width=4 if m % 5 == 0 else 1.2)
    for k, t in enumerate(['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']):
        g = Image.new('RGBA', (64 * Z, 64 * Z), (0, 0, 0, 0)); q = Crayon(g); p = police('serif', 27); q.text((32 - p.getlength(t) / 2, 16), t, font=p, fill=(26, 24, 24, 255)); g = g.rotate(-k * 30, Image.BICUBIC); im.alpha_composite(g, (int((x + c + math.sin(k * math.pi / 6) * s * .325 - 32) * Z), int((y + c - math.cos(k * math.pi / 6) * s * .325 - 32) * Z)))
cadran(0, 580, 256); pose('cadran', 0, 580, 256, 256)
# ---------- affiches, 160 × 224
for i, (n, src) in enumerate([('aff1', 'affLac'), ('aff2', 'affInstitut'), ('aff3', 'affBal'), ('aff4', 'affSecurite')]): imprime(n, src, 268 + i * 168, 584, 160, 224)
x, y = 268 + 4 * 168, 584; d.rectangle([x, y, x + 159, y + 223], fill=(240, 236, 224, 255)); ecrit(x, y + 6, 160, 26, 'AVIS', 'serif', (150, 24, 20, 255), .1, .1, .7)
def lignes(x, y, L, t, f, c, dy): 
    for k, l in enumerate(t): d.text((x, y + k * dy), l, font=police(f, L), fill=c)
lignes(x + 12, y + 38, 9.4, ['Le funiculaire ne monte plus', 'jusqu’à nouvel ordre.', '', 'Les personnes ayant vu leur', 'propre visage dans la rue', 'sont priées de passer au', 'poste, seules, avec l’heure', 'exacte de la rencontre.', '', 'Ne pas courir après.', 'Ne pas lui rendre son salut.'], 'fin', (52, 50, 48, 255), 13.2); d.line([x + 12, y + 190, x + 148, y + 190], fill=(150, 24, 20, 255), width=1); ecrit(x, y + 194, 160, 20, 'La mairie de la ville basse', 'serifi', (52, 50, 48, 255), .08, 0, .5)
pose('avis', x, y, 160, 224); x += 168; d.rectangle([x, y, x + 159, y + 223], fill=(28, 34, 30, 255)); d.rectangle([x + 3, y + 3, x + 156, y + 220], outline=(120, 84, 48, 255), width=6); ecrit(x, y + 14, 160, 30, 'Ce soir', 'chari', (240, 236, 220, 255), .12, 0, .7)
for k, t in enumerate(['Filets de perche', 'Tartiflette', 'Fondue aux cèpes', 'Tarte aux noix', 'Pichet de blanc']): ecrit(x, y + 56 + k * 30, 160, 24, t, 'serifi', (226, 222, 206, 255), .1, 0, .5)
pose('menu', x, y, 160, 224); x += 168; d.rectangle([x, y, x + 159, y + 223], fill=(244, 246, 246, 255)); d.rectangle([x, y, x + 159, y + 34], fill=(16, 48, 104, 255)); ecrit(x, y + 4, 160, 26, 'PLAN DES LIGNES', 'gras', (255, 255, 255, 255), .06, 0, .5)
for c, P in [((210, 40, 34), [(12, 200), (50, 150), (90, 150), (150, 80)]), ((20, 100, 170), [(14, 60), (60, 90), (90, 150), (120, 210)]), ((236, 160, 30), [(20, 120), (70, 110), (110, 120), (146, 180)])]:
    d.line([(x + a, y + b) for a, b in P], fill=c + (255,), width=6, joint='curve')
    for a, b in P: d.ellipse([x + a - 6, y + b - 6, x + a + 6, y + b + 6], fill=(255, 255, 255, 255), outline=(20, 20, 20, 255), width=2)
for a, b, t in [(16, 206, 'Brumes'), (96, 144, 'Horloge'), (112, 66, 'Dépôt'), (20, 52, 'Gare'), (66, 82, 'Rue Haute'), (24, 124, 'Tanneurs'), (98, 212, 'Port'), (104, 186, 'Cimes')]: d.text((x + a, y + b), t, font=police('gras', 9), fill=(26, 28, 32, 255))
pose('plan', x, y, 160, 224)
# ---------- panneaux ronds et carrés, 128
def rond(n, i, fond, bord, f=None):
    x, y = 1448 + (i % 4) * 134, 584 + (i // 4) * 134; d.ellipse([x, y, x + 127, y + 127], fill=bord + (255,)); d.ellipse([x + 14, y + 14, x + 113, y + 113], fill=fond + (255,)); f and f(x, y); pose(n, x, y, 128, 128)
rond('interdit', 0, (236, 236, 232), (190, 22, 20)); rond('stat', 1, (20, 62, 140), (190, 22, 20), lambda x, y: d.line([x + 26, y + 26, x + 102, y + 102], fill=(190, 22, 20, 255), width=13)); rond('trente', 2, (240, 240, 236), (190, 22, 20), lambda x, y: ecrit(x, y, 128, 128, '30', 'sans', (20, 20, 20, 255), .2, 0, .42))
x, y = 1448 + 3 * 134, 584; d.rounded_rectangle([x, y, x + 127, y + 127], 12, fill=(20, 76, 160, 255)); d.polygon([(x + 64, y + 18), (x + 110, y + 106), (x + 18, y + 106)], fill=(244, 244, 244, 255)); d.ellipse([x + 58, y + 40, x + 72, y + 54], fill=(20, 20, 20, 255)); d.line([x + 64, y + 54, x + 60, y + 78, x + 48, y + 98], fill=(20, 20, 20, 255), width=7); d.line([x + 60, y + 76, x + 76, y + 98], fill=(20, 20, 20, 255), width=7); d.line([x + 48, y + 66, x + 80, y + 64], fill=(20, 20, 20, 255), width=5); pose('passagep', x, y, 128, 128)
x, y = 1448, 718; d.ellipse([x + 2, y + 2, x + 125, y + 125], fill=(16, 48, 104, 255)); ecrit(x, y, 128, 128, 'M', 'sans', (255, 255, 255, 255), .12, 0, .5); pose('m', x, y, 128, 128)
x += 134; d.rounded_rectangle([x, y, x + 127, y + 127], 12, fill=(20, 76, 160, 255)); ecrit(x, y, 128, 128, 'P', 'sans', (255, 255, 255, 255), .12, 0, .6); pose('parking', x, y, 128, 128)
x += 134; d.rectangle([x + 40, y, x + 87, y + 127], fill=(20, 160, 84, 255)); d.rectangle([x, y + 40, x + 127, y + 87], fill=(20, 160, 84, 255)); d.rectangle([x + 50, y + 10, x + 77, y + 117], fill=(120, 255, 170, 255)); d.rectangle([x + 10, y + 50, x + 117, y + 77], fill=(120, 255, 170, 255)); pose('croix', x, y, 128, 128)
x += 134; d.polygon([(x + 64, y + 4), (x + 124, y + 64), (x + 64, y + 124), (x + 4, y + 64)], fill=(250, 178, 30, 255)); ecrit(x, y, 128, 128, 'TRAM', 'sans', (20, 20, 20, 255), .22, 0, .3); pose('arret', x, y, 128, 128)
# ---------- panneaux directionnels et plaques de rue
def plaque(n, x, y, w, h, t, fond, enc, f='gras', esp=0, bord=True): d.rounded_rectangle([x, y, x + w - 1, y + h - 1], 6, fill=fond + (255,)); bord and d.rounded_rectangle([x + 4, y + 4, x + w - 5, y + h - 5], 4, outline=enc + (255,), width=2); ecrit(x, y, w, h, t, f, enc + (255,), .07, esp, .5); pose(n, x, y, w, h)
for i, (n, t) in enumerate([('r1', 'PLACE DE L’HORLOGE'), ('r2', 'RUE HAUTE'), ('r3', 'RUE DES TANNEURS'), ('r4', 'BD DE LA GARE'), ('r5', 'QUAI DES BRUMES'), ('r6', 'MONTÉE DES CIMES'), ('r7', 'AV. DU LAC'), ('r8', 'RUE DU CLOCHER')]): plaque(n, i % 4 * 200, 852 + i // 4 * 58, 194, 52, t, (18, 58, 120), (244, 244, 244), 'gras')
plaque('dir1', 806, 852, 330, 78, 'CENTRE   LAC   ↓', (20, 96, 62), (246, 246, 246), 'gras'); plaque('dir2', 1142, 852, 330, 78, 'TUNNEL DES CIMES  FERMÉ', (206, 170, 32), (24, 22, 20), 'sans', 0); plaque('dir3', 1478, 860, 260, 64, 'INSTITUT LÉTÉ  9 km', (240, 240, 236), (20, 20, 20), 'gras'); plaque('dir4', 806, 936, 330, 60, 'ACCÈS AU QUAI  →', (16, 48, 104), (250, 250, 250), 'gras', 0, False)
plaque('num12', 1142, 936, 90, 60, '12', (30, 28, 26), (255, 176, 60), 'mono', 0, False); plaque('num7', 1238, 936, 90, 60, '7', (30, 28, 26), (255, 176, 60), 'mono', 0, False); plaque('terminus', 1334, 936, 330, 60, 'QUAI DES BRUMES', (30, 28, 26), (255, 176, 60), 'mono', 0, False); plaque('chantier', 1744, 852, 300, 78, 'CHANTIER INTERDIT AU PUBLIC', (236, 236, 230), (176, 24, 20), 'sans')
# deux vitrines de papier journal et une rangée de livres
x, y = 1670, 936; r = np.random.default_rng(3); X = x
while X < x + 374: w = int(6 + r.random() * 12); h = int(38 + r.random() * 20); c = [(120, 30, 26), (30, 60, 90), (190, 160, 90), (50, 84, 60), (214, 206, 188), (60, 40, 60)][r.integers(6)]; d.rectangle([X, y + 60 - h, min(X + w - 2, x + 377), y + 59], fill=c + (255,)); X += w
pose('livres', x, y, 376, 60)
a = np.asarray(im).astype(np.float32); g = np.random.default_rng(9).normal(0, 1, (H, W)); g = np.asarray(Image.fromarray(g.astype(np.float32)).resize((W * Z, H * Z), Image.BICUBIC)); a[..., :3] = np.clip(a[..., :3] * (1 + g[..., None] * .02), 0, 255)
Image.fromarray(a.astype(np.uint8), 'RGBA').save('public/assets/tex/enseignes_c.webp', quality=72, alpha_quality=70, method=6)
open('src/sites/ville/planche.js', 'w').write('// Généré par tools/tex/enseignes.py : rectangles [x, y, l, h] en cotes de 2048 × 1024 dans assets/tex/enseignes_c.webp (4096 × 2048).\nexport const PLANCHE = ' + json.dumps(R).replace('"', '').replace('], ', '],\n  ') + ';\n')
