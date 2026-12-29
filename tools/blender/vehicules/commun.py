# Trousse des véhicules : lofts, booléens, pièces ; occlusion par rayons, niveaux de détail, export compact (public/assets/vehicules/<type>.bin), aperçu Cycles.
# Repère du jeu : x droite, y haut, avant vers -z. Dans Blender on garde ces axes tels quels (y haut), seul l'aperçu tourne la caméra.
import bpy, bmesh, math, json, struct, os, sys
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
# matières : l'ordre est celui de src/vehicles/modele.js
MAT = {k: i for i, k in enumerate('peinture peinture2 chrome noir gomme jante tissu cuir tableau phare stop cligno recul cadran bache dessous plaque alu miroir verre chaine rouille'.split())}
CORPS, AVG, AVD, ARG, ARD, VOLANT, FOURCHE = range(7)
PIECES = []

def vide():
    PIECES.clear(); bpy.ops.wm.read_factory_settings(use_empty=True)

def objet(V, F, mat, part=CORPS, nom='p', lisse=35, lod=2, mats=None, sym=False, uv=None):
    """V : sommets, F : faces, mat : nom ou liste par face. lod : dernier niveau où la pièce existe. sym : copie en miroir."""
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.update()
    for i in range(len(MAT)): me.materials.append(None)
    if isinstance(mat, str): ids = np.full(len(me.polygons), MAT[mat])
    else: ids = np.array([MAT[m] if isinstance(m, str) else m for m in mat])
    me.polygons.foreach_set('material_index', ids.astype(np.int32))
    if uv is not None:
        L = me.uv_layers.new(name='uv'); co = np.array([uv[l.vertex_index] for l in me.loops]).ravel(); L.data.foreach_set('uv', co)
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); o['part'] = part; o['lisse'] = lisse; o['lod'] = lod; PIECES.append(o); soigne(o)
    if sym: miroir(o)
    return o

def soigne(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()

SYM = {CORPS: CORPS, AVG: AVD, AVD: AVG, ARG: ARD, ARD: ARG, VOLANT: VOLANT, FOURCHE: FOURCHE}
def miroir(o):
    c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); bm = bmesh.new(); bm.from_mesh(c.data)
    for v in bm.verts: v.co.x = -v.co.x
    bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(c.data); bm.free(); c['part'] = SYM[o['part']]; PIECES.append(c); return c

def bouge(o, dx=0, dy=0, dz=0, rx=0, ry=0, rz=0, s=1, autour=None):
    M = Matrix.Translation((dx, dy, dz)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ (Matrix.Scale(s, 4) if np.isscalar(s) else Matrix.Diagonal((*s, 1)))
    if autour: M = Matrix.Translation(autour) @ M @ Matrix.Translation([-a for a in autour])
    o.data.transform(M); o.data.update(); return o

def oriente(o, f):
    """Coque ouverte : le calcul des normales y choisit un côté au hasard. f(centre de face) → direction voulue ; toute la pièce se retourne d'un bloc."""
    s = sum(p.area * p.normal.dot(Vector(f(p.center))) for p in o.data.polygons)
    if s < 0: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o

def _mod(o, m):
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name)

def biseau(o, w, seg=2, angle=40):
    m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle); m.use_clamp_overlap = True; m.material = -1; _mod(o, m); return o
def lisser(o, n=1):
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = n; m.render_levels = n; _mod(o, m); return o
def epaisseur(o, e, dedans=None):
    m = o.modifiers.new('e', 'SOLIDIFY'); m.thickness = e; m.offset = -1; m.use_even_offset = True
    if dedans: m.material_offset = 0
    n0 = len(o.data.polygons); _mod(o, m)
    if dedans:
        for p in o.data.polygons[n0:2 * n0]: p.material_index = MAT[dedans]
    return o
def creuse(o, *outils, op='DIFFERENCE'):
    """Booléen exact ; l'outil disparaît, ses faces gardent leur matière."""
    for t in outils:
        if t in PIECES: PIECES.remove(t)
        m = o.modifiers.new('c', 'BOOLEAN'); m.object = t; m.operation = op; m.solver = 'EXACT'; m.material_mode = 'INDEX'; _mod(o, m); bpy.data.objects.remove(t)
    soigne(o); return o

# ---------- formes ----------
def boite(c, t, mat, b=.01, seg=2, **k):
    x, y, z = [a / 2 for a in t]; V = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    r = {a: k.pop(a, 0) for a in ('rx', 'ry', 'rz')}; o = objet(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, sym=False, **{q: v for q, v in k.items() if q != 'sym'})
    if b: biseau(o, min(b, .45 * min(t)), seg)
    bouge(o, *c, **r)
    if k.get('sym'): miroir(o)
    return o
def tour(P, mat, n=32, axe='x', c=(0, 0, 0), ferme=False, mats=None, **k):
    """Solide de révolution : P = [(r, h)...] ; mats : matière par segment."""
    V, F, M = [], [], []; m = len(P)
    for i in range(n):
        a = 2 * math.pi * i / n
        for r, h in P:
            u, v = r * math.cos(a), r * math.sin(a); V.append({'x': (h, u, v), 'y': (u, h, v), 'z': (u, v, h)}[axe])
    for i in range(n):
        j = (i + 1) % n
        for q in range(m - 1 + (1 if ferme else 0)):
            a, b, d, e = i * m + q, i * m + (q + 1) % m, j * m + (q + 1) % m, j * m + q; F.append((a, b, d, e)); M.append((mats[q] if mats else mat))
    sym = k.pop('sym', False); r = {a: k.pop(a, 0) for a in ('rx', 'ry', 'rz')}; o = objet(V, F, M, **k); bouge(o, *c, **r)
    if sym: miroir(o)
    return o
def disque(r, e, mat, axe='z', n=20, b=.0, **k): return tour([(0, -e / 2), (r - b, -e / 2), (r, -e / 2 + b), (r, e / 2 - b), (r - b, e / 2), (0, e / 2)] if b else [(0, -e / 2), (r, -e / 2), (r, e / 2), (0, e / 2)], mat, n, axe, **k)
def tore(R, r, mat, axe='z', n=40, m=10, sx=1, **k): return tour([(R + r * sx * math.cos(2 * math.pi * i / m), r * math.sin(2 * math.pi * i / m)) for i in range(m)], mat, n, axe, ferme=True, **k)
def courbe(P, n=6, ferme=False):
    """Catmull-Rom à travers les points."""
    P = [np.array(p, float) for p in P]; N = len(P); R = []
    for i in range(N if ferme else N - 1):
        a, b, c, d = [P[(i + j) % N] if ferme else P[min(max(i + j, 0), N - 1)] for j in (-1, 0, 1, 2)]
        for q in range(n): t = q / n; R.append(b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))))
    if not ferme: R.append(P[-1])
    return R
def tube(P, r, mat, m=8, lis=0, ferme=False, bouts=True, plat=1, **k):
    """Tube le long de P ; r : rayon ou liste ; plat : aplatissement vertical de la section."""
    if lis: P = courbe(P, lis, ferme)
    P = [np.array(p, float) for p in P]; N = len(P); rr = [r] * N if np.isscalar(r) else np.interp(np.linspace(0, 1, N), np.linspace(0, 1, len(r)), r); V, F = [], []; u = None
    for i in range(N):
        t = (P[(i + 1) % N] - P[i - 1]) if ferme else P[min(i + 1, N - 1)] - P[max(i - 1, 0)]; t /= np.linalg.norm(t) + 1e-12
        if u is None: u = np.cross(t, [0, 1, 0]) if abs(t[1]) < .9 else np.cross(t, [1, 0, 0])
        u = u - t * np.dot(u, t); u /= np.linalg.norm(u); w = np.cross(t, u)
        for j in range(m): a = 2 * math.pi * j / m; V.append(P[i] + rr[i] * (u * math.cos(a) + w * math.sin(a) * plat))
    for i in range(N if ferme else N - 1):
        for j in range(m): a, b = i * m + j, i * m + (j + 1) % m; c, d = ((i + 1) % N) * m + (j + 1) % m, ((i + 1) % N) * m + j; F.append((a, b, c, d))
    if bouts and not ferme: F += [tuple(range(m))[::-1], tuple((N - 1) * m + j for j in range(m))]
    return objet(V, F, mat, **k)
def nappe(G, mat, ferme_u=False, bouts=(False, False), mats=None, **k):
    """Grille de points G[i][j] ; mats(i, j) : matière d'une maille. ferme_u : la dimension j se referme."""
    G = np.asarray(G, float); n, m = G.shape[:2]; V = G.reshape(-1, 3); F, M = [], []
    for i in range(n - 1):
        for j in range(m if ferme_u else m - 1): F.append((i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j)); M.append(mats(i, j) if mats else mat)
    if bouts[0]: F.append(tuple(range(m))[::-1]); M.append(mat)
    if bouts[1]: F.append(tuple((n - 1) * m + j for j in range(m))); M.append(mat)
    return objet(V, F, M, **k)
def pch(x, X, Y):
    """Interpolation monotone (pas de bosse entre les points)."""
    X, Y = np.asarray(X, float), np.asarray(Y, float); h = np.diff(X); d = np.diff(Y) / h; m = np.zeros(len(X)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(X) - 1): m[i] = 0 if d[i - 1] * d[i] <= 0 else (h[i - 1] + h[i]) * 3 / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])
    x = np.clip(np.asarray(x, float), X[0], X[-1]); i = np.clip(np.searchsorted(X, x, side='right') - 1, 0, len(X) - 2); t = (x - X[i]) / h[i]
    return (1 + 2 * t) * (1 - t) ** 2 * Y[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * Y[i + 1] + t * t * (t - 1) * h[i] * m[i + 1]

def anneau_section(P, n):
    """Rééchantillonne une demi-section [(x, y)…] (bas centre → haut centre) en n points régulièrement espacés, lissée, puis la referme en miroir."""
    P = np.array(P, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s = np.linspace(0, L[-1], n); D = np.c_[np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1])]; return D
def arrondi(P, r, k=4):
    """Arrondit les coins d'une ligne brisée ; r : rayon par coin intérieur."""
    P = [np.array(p, float) for p in P]; R = [P[0]]
    for i in range(1, len(P) - 1):
        a, b, c = P[i - 1], P[i], P[i + 1]; ri = r if np.isscalar(r) else r[i - 1]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); q = min(ri, lu * .49, lv * .49); A, C = b + u / lu * q, b + v / lv * q
        for t in np.linspace(0, 1, k + 1): R.append((1 - t) ** 2 * A + 2 * t * (1 - t) * b + t * t * C)
    R.append(P[-1]); return R
def coque(Z, section, mat, bout=.12, n=26, nb=5, crane=0, **k):
    """Coque fermée le long de z. section(z) → demi-section [(x, y)…] du bas centre au haut centre, toujours le même nombre de points. Bouts arrondis de rayon `bout` (avant, arrière)."""
    ba, br = (bout, bout) if np.isscalar(bout) else bout; G = []
    def cadre(z, inset):
        D = anneau_section(section(z), n); y0, y1 = D[:, 1].min(), D[:, 1].max(); w = D[:, 0].max(); cy = (y0 + y1) / 2; hh = (y1 - y0) / 2; D = D.copy(); D[:, 0] *= max(0, w - inset) / w; D[:, 1] = cy + (D[:, 1] - cy) * max(0, hh - inset) / hh; return D
    z0, z1 = Z[0], Z[-1]
    def plein(D, z): G.append(np.r_[np.c_[D[:, 0], D[:, 1], np.full(len(D), z)], np.c_[-D[::-1][1:-1, 0], D[::-1][1:-1, 1], np.full(len(D) - 2, z)]])
    for bz, br_, sg in ((z0, ba, -1), (z1, br, 1)):
        A = []
        for q in (.0, .45, .8): D = cadre(bz - sg * br_, br_); cy = D[:, 1].mean(); A.append((np.c_[D[:, 0] * q, cy + (D[:, 1] - cy) * q], bz + sg * crane * (1 - q * q)))
        for a in np.linspace(math.pi / 2, 0, nb): A.append((cadre(bz - sg * br_, br_ * (1 - math.cos(a))), bz - sg * br_ + sg * br_ * math.sin(a)))
        if sg < 0:
            for D, z in A: plein(D, z)
            for z in Z: 
                if z0 + ba + .01 < z < z1 - br - .01: plein(cadre(z, 0), z)
        else:
            for D, z in A[::-1]: plein(D, z)
    return nappe(G, mat, ferme_u=True, **k)

# ---------- roue ----------
def roue(c, r, larg, style, part, cote, jante='jante', crampons=0, n=40, rj=None, pneu2=None):
    """c : centre ; cote : +1 face visible vers +x."""
    x, y, z = c; rj = rj or r * .62; w = larg / 2; h = r - rj; K = dict(part=part, lod=2); e = cote; ax = lambda *_: (e, 0, 0); creux = lambda q: (0, y - q.y, z - q.z)
    # pneu : talon, flanc à cordon de protection et anneau en relief, épaule ; bande lisse rainurée s'il n'a pas de crampons
    flanc = [(rj, -w * .72), (rj + h * .12, -w * .94), (rj + h * .20, -w * .95), (rj + h * .46, -w * 1.03), (rj + h * .50, -w * 1.055), (rj + h * .55, -w * 1.03), (rj + h * .80, -w * .97), (r - h * .05, -w * .80), (r, -w * .64)]; dos = [(rj, -w * .72), (rj + h * .14, -w * .94), (rj + h * .5, -w * 1.03), (r - h * .08, -w * .82), (r, -w * .64)]
    bande = [(r, -w * .40), (r - .008, -w * .38), (r - .008, -w * .31), (r, -w * .29), (r, -w * .06), (r - .008, -w * .04)] if not crampons else [(r, -w * .1)]
    av = [(a, -q * e) for a, q in flanc + bande]; ar = [(a, q * e) for a, q in dos + bande]; P = av + ar[::-1]; o = tour(P, 'gomme', min(n, 36), 'x', c, lisse=42, **K); o['net'] = 1
    if crampons:
        for i in range(crampons):
            a = 2 * math.pi * i / crampons
            for s in ((-.55, .3), (0, .3), (.55, .3)) if larg < .16 else ((-.70, .40), (-.23, .36), (.23, .36), (.70, .40)):
                aa = a + (math.pi / crampons if abs(s[0]) < .5 else 0); t = 2 * math.pi * r / crampons * .52; hh = .02 + r * .025; q = larg * s[1] / 2; ch = t * .30 * (1 if s[0] > 0 else -1) # pavé à flancs fuyants, taillé en biais ; ceux du bord descendent sur l'épaule
                V = [(sx * q * k, sy * hh / 2 - (.35 * hh if abs(s[0]) > .5 and sx * s[0] > 0 and sy > 0 else 0), (sz * t / 2 + ch * sx * .5) * k) for sy, k in ((-1, 1.10), (1, .88)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                b = objet(V, [(4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], 'gomme', part=part, lod=0, lisse=20); oriente(b, lambda q: (q.x, q.y + 1, q.z)); bouge(b, s[0] * w, r + .003, 0); b.data.transform(Matrix.Translation(c) @ Matrix.Rotation(aa, 4, 'X'))
    # jante : baquet, bord roulé, voile. Coques ouvertes : le sens des faces est donné, sinon le voile disparaît vu de dehors
    prof = [(rj + .014, w * .71), (rj + .018, w * .745), (rj + .010, w * .765), (rj - .004, w * .70), (rj - .012, w * .6), (rj - .03, w * .2), (rj - .03, -w * .62), (rj - .008, -w * .66), (rj + .012, -w * .74)]
    b = tour([(a, q * e) for a, q in prof], jante if style != 'baton' else 'jante', max(24, n - 8), 'x', c, lisse=40, **K); oriente(b, creux); f = w * .42 * e
    if style != 'baton' and style != 'nu': tube([(x + f * .9, y + rj - .034, z), (x + f * 1.45, y + rj - .05, z), (x + f * 1.65, y + rj - .052, z)], .0045, 'gomme', m=6, part=part, lod=0) # valve
    if style == 'tole': # tôle emboutie : voile bombé, ajours, enjoliveur
        v = tour([(rj - .028, f * .6), (rj * .84, f * .30), (rj * .78, f * .25), (rj * .62, f * .95), (rj * .56, f * 1.02), (rj * .4, f * 1.0), (rj * .34, f * .7), (0, f * .7)], jante, 36, 'x', c, lisse=40, **K); oriente(v, ax)
        for i in range(10): a = 2 * math.pi * i / 10; disque(rj * .075, .01, 'noir', 'x', 10, part=part, lod=0, c=(x + f * .66, y + math.cos(a) * rj * .74, z + math.sin(a) * rj * .74))
        for i in range(4): a = 2 * math.pi * (i + .5) / 4; disque(.0095, .016, 'alu', 'x', 6, part=part, lod=0, c=(x + f * 1.02 + e * .006, y + math.cos(a) * rj * .47, z + math.sin(a) * rj * .47))
        oriente(tour([(rj * .355, f * .95), (rj * .36, f * 1.06), (rj * .33, f * 1.22), (rj * .24, f * 1.50), (rj * .22, f * 1.50), (rj * .20, f * 1.60), (0, f * 1.68)], 'chrome', 28, 'x', c, lisse=40, part=part, lod=1), ax)
    elif style == 'etoile': # alliage à branches
        disque(rj * .3, .05, jante, 'x', 20, b=.008, part=part, lod=1, c=(x + f * .75, y, z)); disque(rj * .13, .02, 'noir', 'x', 14, b=.004, part=part, lod=0, c=(x + f * .75 + e * .032, y, z))
        for i in range(5):
            for d in (-.16, .16):
                b = boite((0, 0, 0), (.034, rj * .82, rj * .13), jante, b=.008, seg=1, part=part, lod=1); bouge(b, f * .62, rj * .55, 0); b.data.transform(Matrix.Translation(c) @ Matrix.Rotation(2 * math.pi * i / 5 + d, 4, 'X'))
        for i in range(5): a = 2 * math.pi * (i + .5) / 5; disque(.011, .02, 'chrome', 'x', 6, part=part, lod=0, c=(x + f * .75 + e * .026, y + math.cos(a) * rj * .2, z + math.sin(a) * rj * .2))
    elif style == 'camion': # disque embouti, moyeu, écrous sur leurs goujons, ajours bordés
        oriente(tour([(rj - .028, f * .2), (rj * .90, -f * .12), (rj * .74, -f * .2), (rj * .66, f * .35), (rj * .6, f * .8), (rj * .57, f * .88), (rj * .42, f * .9), (rj * .41, f * 1.0), (rj * .40, f * 1.8), (rj * .37, f * 2.0), (rj * .3, f * 2.12), (rj * .28, f * 2.05), (0, f * 2.05)], jante, 32, 'x', c, lisse=36, **K), ax)
        for i in range(8):
            a = 2 * math.pi * i / 8; q = (y + math.cos(a) * rj * .5, z + math.sin(a) * rj * .5); disque(.030, .012, jante, 'x', 14, b=.003, part=part, lod=0, c=(x + f * .92 + e * .004, *q)); disque(.021, .034, 'alu', 'x', 6, b=.003, part=part, lod=0, c=(x + f * .95 + e * .012, *q)); disque(.009, .058, 'alu', 'x', 7, part=part, lod=0, c=(x + f * .95 + e * .022, *q))
            a += .39; q = (y + math.cos(a) * rj * .76, z + math.sin(a) * rj * .76); disque(rj * .1, .012, 'noir', 'x', 14, part=part, lod=0, c=(x + f * -.10, *q)); tore(rj * .102, .004, jante, 'x', 14, 4, part=part, lod=0, c=(x + f * -.10 + e * .005, *q))
        for i in range(6): a = 2 * math.pi * i / 6; disque(.008, .010, 'alu', 'x', 6, part=part, lod=0, c=(x + f * 2.05 + e * .003, y + math.cos(a) * rj * .2, z + math.sin(a) * rj * .2))
    elif style == 'baton': # moto : moyeu, rayons croisés
        tour([(.035, -.075), (.05, -.07), (.05, -.05), (.032, -.04), (.032, .04), (.05, .05), (.05, .07), (.035, .075)], 'alu', 18, 'x', c, lisse=40, **K)
        for i in range(28): a = 2 * math.pi * i / 28; s = 1 if i % 2 else -1; q = a + (.42 if i % 4 < 2 else -.42); tube([(x + s * .055, y + .048 * math.cos(a), z + .048 * math.sin(a)), (x + s * .008, y + (rj - .02) * math.cos(q), z + (rj - .02) * math.sin(q))], .0022, 'chrome', m=3, part=part, lod=1, bouts=False)
        disque(.135, .004, 'alu', 'x', 28, part=part, lod=1, c=(x - .07, y, z)); disque(.07, .012, 'noir', 'x', 16, part=part, lod=0, c=(x - .072, y, z))
        for i in range(16): a = 2 * math.pi * i / 16; q = .095 + .018 * (i % 2); disque(.006, .0055, 'noir', 'x', 7, part=part, lod=0, c=(x - .07, y + q * math.cos(a), z + q * math.sin(a))) # trous du disque
    if style in ('etoile', 'tole'): disque(rj * .72, .012, 'alu', 'x', 28, part=part, lod=0, c=(x - f * .3, y, z))
    return o

# ---------- occlusion, niveaux, export ----------
def triangles(objs):
    V, N, I, MT, PT, UV = [], [], [], [], [], []; at = 0
    for o in objs:
        me = o.data; me.calc_loop_triangles(); nl = len(me.loops)
        if not len(me.loop_triangles): continue
        me.shade_smooth() if hasattr(me, 'shade_smooth') else None
        me.set_sharp_from_angle(angle=math.radians(o['lisse'])); nor = np.zeros(nl * 3, np.float32); me.corner_normals.foreach_get('vector', nor); nor = nor.reshape(-1, 3)
        vi = np.zeros(nl, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        nt = len(me.loop_triangles); tl = np.zeros(nt * 3, np.int32); me.loop_triangles.foreach_get('loops', tl); tp = np.zeros(nt, np.int32); me.loop_triangles.foreach_get('polygon_index', tp); pm = np.zeros(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', pm); m = np.repeat(pm[tp], 3)
        if me.uv_layers: uv = np.zeros(nl * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[tl]
        else: uv = np.zeros((nt * 3, 2), np.float32)
        V.append(co[vi[tl]]); N.append(nor[tl]); MT.append(m); PT.append(np.full(nt * 3, o['part'])); UV.append(uv)
    return [np.concatenate(a) for a in (V, N, MT, PT, UV)]
def souder(V, N, M, P, UV, box):
    q = np.round((V - box[0]) / (box[1] - box[0]) * 65535).clip(0, 65535).astype(np.int64); n = np.round(N * 127).clip(-127, 127).astype(np.int64); u = np.round(UV * 255).clip(0, 255).astype(np.int64)
    k = np.c_[q, np.round(N * 24).astype(np.int64), M, P, u]; _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); T = inv.reshape(-1, 3); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    return q[i], n[i], M[i], P[i], u[i], T, V[i], N[i]
def ordre(T, nv):
    """Renumérote les sommets dans l'ordre d'usage (fichier plus compact, cache de la carte)."""
    T = T[np.lexsort((T[:, 0], T.min(1) // 64))]; vu = np.full(nv, -1); s = T.ravel(); _, i = np.unique(s, return_index=True); o = s[np.sort(i)]; vu[o] = np.arange(len(o)); return vu[T], o
def occlusion(P, N, bvh, n=56, dist=1.3):
    rng = np.random.default_rng(3); u = (np.arange(n) + .5) / n; ph = np.pi * (1 + 5 ** .5) * np.arange(n); r = np.sqrt(u); D = np.c_[r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - u)]; A = np.zeros(len(P))
    for i in range(len(P)):
        w = N[i] / (np.linalg.norm(N[i]) + 1e-9); a = np.array([0, 1, 0]) if abs(w[1]) < .9 else np.array([1, 0, 0]); t = np.cross(a, w); t /= np.linalg.norm(t); b = np.cross(w, t); o = Vector(P[i] + w * .004); s = 0
        for d in D @ np.stack([t, b, w]):
            h = bvh.ray_cast(o, Vector(d), dist)
            if h[0] is None: s += 1 if d[1] > -.15 else .72
            else: s += min(1, h[3] / dist) ** 1.5 * .7
        A[i] = s / n
    return A
def exporter(nom, meta, cibles=(28000, 5400, 1200), sans=('verre',)):
    lods = []; allV = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in PIECES]); box = np.array([allV.min(0) - .001, allV.max(0) + .001]); arb = None
    for l, cible in enumerate(cibles):
        objs = [o for o in PIECES if o['lod'] >= l]; pese = lambda L: sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in L); tot = pese(objs); fixe = pese([o for o in objs if l == 0 and o.get('net')]); k = min(1, (cible - fixe) / max(1, tot - fixe)) if l else max(.36, min(1, (cible - fixe) / max(1, tot - fixe))); print(nom, 'lod', l, 'avant allègement', tot, 'dont nets', fixe, 'part gardée', round(k, 2)); copies = []
        for o in objs:
            c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); nt = sum(len(p.vertices) - 2 for p in o.data.polygons)
            if k < .97 and nt > 24 and not (l == 0 and (o.get('part') == VOLANT and nt < 900 or o.get('net'))): m = c.modifiers.new('d', 'DECIMATE'); m.ratio = max(k * (.8 if nt > 800 else 1.25), 12 / nt); m.use_collapse_triangulate = True; _mod(c, m)
            copies.append(c)
        V, N, M, P, UV = triangles(copies)
        if arb is None: arb = BVHTree.FromPolygons([tuple(v) for v, m in zip(V, M) if True], [(i, i + 1, i + 2) for i in range(0, len(V), 3) if M[i] != MAT['verre']])
        q, n, M2, P2, u, T, vf, nf = souder(V, N, M, P, UV, box); T, o = ordre(T, len(q)); ao = occlusion(vf[o], nf[o], arb, 56 if l == 0 else 24); q, n, M2, P2, u = q[o], n[o], M2[o], P2[o], u[o]
        vit = M2[T[:, 0]] == MAT['verre']; T = np.r_[T[~vit], T[vit]]; lods.append(dict(nv=len(q), nt=len(T), opaque=int((~vit).sum()), q=q, n=n, a=np.c_[M2, np.round(ao * 255).clip(0, 255), u].astype(np.uint8), p=P2, T=T))
        for c in copies: bpy.data.objects.remove(c)
        print(nom, 'lod', l, len(q), 'sommets', len(T), 'triangles')
    e = json.dumps(dict(box=[round(float(x), 5) for x in box.ravel()], lods=[[L['nv'], L['nt'], L['opaque']] for L in lods], **meta), separators=(',', ':')).encode(); e += b' ' * (-len(e) % 4); out = [struct.pack('<I', len(e)), e]
    for L in lods:
        pos = np.c_[L['q'], L['p']].astype(np.uint16); d = pos.copy()
        out += [pos.T.tobytes(), np.c_[L['n'], np.zeros(len(L['n']))].astype(np.int8).T.tobytes()[:len(pos) * 3], L['a'].T.tobytes(), L['T'].astype(np.uint16).T.tobytes()]; s = sum(map(len, out)); out.append(b'\0' * (-s % 4)) # rangé par composante : le paquet le comprime mieux
    b = b''.join(out); D = os.path.join(RACINE, 'public/assets/vehicules'); os.makedirs(D, exist_ok=True); open(os.path.join(D, nom + '.bin'), 'wb').write(b); import zlib; print(nom, len(b) // 1024, 'ko,', len(zlib.compress(b, 9)) // 1024, 'ko comprimés')

# ---------- aperçu ----------
COUL = {'peinture': (.36, .03, .02, .25, 0), 'peinture2': (.5, .48, .43, .3, 0), 'chrome': (.8, .8, .8, .12, 1), 'noir': (.012, .012, .013, .5, 0), 'gomme': (.018, .018, .018, .85, 0), 'jante': (.55, .55, .56, .35, .9), 'tissu': (.06, .055, .05, .9, 0), 'cuir': (.16, .07, .035, .55, 0), 'tableau': (.025, .025, .027, .6, 0), 'phare': (.8, .8, .75, .1, .3), 'stop': (.35, .01, .01, .2, 0), 'cligno': (.7, .2, .01, .2, 0), 'recul': (.7, .7, .7, .2, 0), 'cadran': (.01, .01, .01, .3, 0), 'bache': (.12, .13, .08, .9, 0), 'dessous': (.02, .02, .02, .9, 0), 'plaque': (.7, .7, .6, .5, 0), 'alu': (.5, .5, .5, .4, 1), 'miroir': (.8, .8, .8, .03, 1), 'verre': (.02, .03, .03, .02, 0), 'chaine': (.1, .1, .1, .4, 1), 'rouille': (.2, .08, .03, .9, 0)}
def apercu(nom, vues, res=(640, 400), ech=24, sans=()):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = ech; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = 'AgX'
    ms = []
    for k, i in MAT.items():
        m = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF'); c = COUL[k]; b.inputs['Base Color'].default_value = (*c[:3], 1); b.inputs['Roughness'].default_value = c[3]; b.inputs['Metallic'].default_value = c[4]
        if k == 'verre': b.inputs['Alpha'].default_value = .28
        if k.startswith('peinture'): b.inputs['Coat Weight'].default_value = 1
        ms.append(m)
    for o in PIECES:
        for i, m in enumerate(ms): o.data.materials[i] = m
        o.data.shade_smooth() if hasattr(o.data, 'shade_smooth') else None; o.data.set_sharp_from_angle(angle=math.radians(o['lisse']))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; g = nt.nodes.new('ShaderNodeTexGradient'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); mp.inputs['Rotation'].default_value = (0, 0, math.pi / 2); mp.inputs['Location'].default_value = (0, 0, 0); nt.links.new(mp.outputs[0], g.inputs[0]); nt.links.new(g.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0]); r.color_ramp.elements[0].color = (.12, .13, .14, 1); r.color_ramp.elements[1].color = (.75, .85, 1, 1); bg.inputs[1].default_value = .8
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.2; l.angle = .05; lo = bpy.data.objects.new('s', l); sc.collection.objects.link(lo); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector((.5, .8, -.45)).to_track_quat('Z', 'Y')
    sol = bpy.data.meshes.new('sol'); sol.from_pydata([(-30, 0, -30), (30, 0, -30), (30, 0, 30), (-30, 0, 30)], [], [(3, 2, 1, 0)]); so = bpy.data.objects.new('sol', sol); sc.collection.objects.link(so); mm = bpy.data.materials.new('sol'); mm.use_nodes = True; mm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.16, .16, .16, 1); sol.materials.append(mm)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.rotation_mode = 'QUATERNION'; d = os.path.join(RACINE, 'shots/blender'); os.makedirs(d, exist_ok=True)
    for v, (p, t, foc) in vues.items():
        cam.lens = foc; cam.clip_start = .02; co.location = p; z = (Vector(p) - Vector(t)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); co.rotation_quaternion = Matrix((x, y, z)).transposed().to_quaternion(); sc.render.filepath = os.path.join(d, f'{nom}-{v}.png'); bpy.ops.render.render(write_still=True)
