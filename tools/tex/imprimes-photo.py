"""La photo du Site 12 : scène entière dans Blender (camion du jeu, Irène de dos, tour au loin), rendue par Cycles en lumière linéaire.
/home/claude/bl/bin/python tools/tex/imprimes-photo.py <sortie> [largeur] [échantillons]   puis imprimes-tirage.py développe le tirage."""
import bpy, math, json, struct, os, sys, numpy as np
from mathutils import Vector, Matrix, noise as mn
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.abspath(ICI + '/../..'); SORT = sys.argv[1]; LARG = int(sys.argv[2]) if len(sys.argv) > 2 else 700; ECH = int(sys.argv[3]) if len(sys.argv) > 3 else 24
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rn = np.random.default_rng(12)
def lie(me, nom='o', mat=None, doux=True):
    o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if doux: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    return o
def maille(V, F, nom='m', mat=None, doux=True): me = bpy.data.meshes.new(nom); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.update(); return lie(me, nom, mat, doux)
def applique(o, t, **k):
    m = o.modifiers.new('x', t); [setattr(m, a, b) for a, b in k.items()]; bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name)
# ---------- matières : un petit langage de nœuds
BRUME = (.66, .60, .52)
def matiere(nom, c, r=.8, metal=0, tache=None, ech=3., relief=0, rech=60., brume=True, vc=False, coat=0, poudre=0, subs=0):
    m = bpy.data.materials.new(nom); m.use_nodes = True; T = m.node_tree; N = T.nodes; L = T.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    tc = N.new('ShaderNodeNewGeometry'); src = None
    rgb = N.new('ShaderNodeRGB'); rgb.outputs[0].default_value = (*c, 1); src = rgb.outputs[0]
    if vc: a = N.new('ShaderNodeVertexColor'); a.layer_name = 'c'; src = a.outputs[0]
    def bruit(e, d=6): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = e; n.inputs['Detail'].default_value = d; L.new(tc.outputs['Position'], n.inputs['Vector']); return n.outputs[0]
    def melange(f, A, B):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(f, x.inputs[0]); L.new(A, x.inputs[6]); 
        if isinstance(B, tuple): x.inputs[7].default_value = (*B, 1)
        else: L.new(B, x.inputs[7])
        return x.outputs[2]
    def rampe(f, a, b2, h=1.): x = N.new('ShaderNodeMapRange'); L.new(f, x.inputs[0]); x.inputs[1].default_value = a; x.inputs[2].default_value = b2; x.inputs[4].default_value = h; return x.outputs[0]
    if tache: src = melange(rampe(bruit(ech), .42, .66, .85), src, tache)
    if poudre: # sable posé sur ce qui regarde le ciel, et en bas
        s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Normal'], s.inputs[0]); p = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Position'], p.inputs[0]); h = rampe(p.outputs[2], 1.9, .2, .75); a = N.new('ShaderNodeMath'); a.operation = 'MAXIMUM'; L.new(rampe(s.outputs[2], .3, 1., .75), a.inputs[0]); L.new(h, a.inputs[1]); q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(a.outputs[0], q.inputs[0]); L.new(rampe(bruit(9), .25, .7, poudre), q.inputs[1]); src = melange(q.outputs[0], src, (.50, .34, .20))
    L.new(src, b.inputs['Base Color'])
    if relief: u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = min(1, relief * 8); u.inputs['Distance'].default_value = relief; L.new(bruit(rech, 8), u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    if brume: # l'air du désert blanchit le lointain
        cd = N.new('ShaderNodeCameraData'); f = N.new('ShaderNodeMath'); f.operation = 'DIVIDE'; L.new(cd.outputs['View Distance'], f.inputs[0]); f.inputs[1].default_value = -1500; g = N.new('ShaderNodeMath'); g.operation = 'EXPONENT'; L.new(f.outputs[0], g.inputs[0]); i = N.new('ShaderNodeMath'); i.operation = 'SUBTRACT'; i.inputs[0].default_value = 1; L.new(g.outputs[0], i.inputs[1])
        e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*BRUME, 1); e.inputs[1].default_value = 4.3; x = N.new('ShaderNodeMixShader'); L.new(i.outputs[0], x.inputs[0]); L.new(b.outputs[0], x.inputs[1]); L.new(e.outputs[0], x.inputs[2]); L.new(x.outputs[0], N['Material Output'].inputs[0])
    return m
# ---------- relief
def fbm(x, y, e, o=5, g=0.): return sum(mn.noise(Vector((x * e * 2 ** i + g, y * e * 2 ** i, g))) * .5 ** i for i in range(o))
def sol(x, y): return .22 * fbm(x, y, .05, 4) + .035 * fbm(x, y, .5, 3, 7.) + .25 * max(0, y - 30) / 60
PNEU = lambda x, y: sum(math.exp(-((x - a) / .17) ** 2) for a in (XC - .98 + .14 * math.sin(y * .22), XC + .98 + .14 * math.sin(y * .22)))
CAM = Vector((0, 0, 1.52)); XC, YC, AC = 2.15, 13.2, math.radians(-127) # camion : position, cap (0 = avant vers +y)
def grille(us, vs, f, mat, vc=None):
    V = [f(u, v) for v in vs for u in us]; n = len(us); F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(vs) - 1) for i in range(n - 1)]; o = maille(V, F, 'grille', mat)
    if vc: a = o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array([(*vc(*v), 1) for v in V], np.float32).ravel())
    return o
SABLE = matiere('sable', (.56, .37, .215), .95, tache=(.47, .295, .165), ech=1.3, relief=.012, rech=38)
vs = np.concatenate([np.arange(1.2, 26, .055), np.geomspace(26, 420, 60)])
c, s = math.cos(AC), math.sin(AC)
def fsol(u, v):
    x = u * (v * .62 + .8); y = v; z = sol(x, y) + .012 * math.sin((x * .8 + y * 2.1) * 6 + 3 * fbm(x, y, .4, 2)) * max(0, 1 - y / 40)
    # traces de pneus : derrière le camion, dans son axe
    dx, dy = x - XC, y - YC; av = -s * dx + c * dy; la = c * dx + s * dy
    if av < 3 and y < 90:
        la += .0018 * min(0, av + 3) ** 2
        for t in (-.98, .98): k = math.exp(-((la - t) / .17) ** 4); z -= k * (.045 + .012 * math.sin(av * 38)); z += .03 * math.exp(-((abs(la - t) - .27) / .07) ** 2)
    return x, y, z
grille(np.linspace(-1, 1, 620), vs, fsol, SABLE)
# pierres et touffes
PIERRE = [matiere('p%d' % i, c, .9, relief=.01, rech=30) for i, c in enumerate([(.40, .26, .17), (.46, .34, .24), (.30, .20, .14)])]
def caillou(x, y, r, i):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4 if r > .12 else 3, radius=1); o = bpy.context.object; V = np.array([v.co for v in o.data.vertices]); g = rn.random() * 90; q = np.array([1 + .45 * mn.noise(Vector(v * 1.1) + Vector((g, 0, 0))) + .16 * mn.noise(Vector(v * 3.3) + Vector((0, g, 0))) for v in V]); V = V * q[:, None] * [1, .7 + .4 * rn.random(), .55] * r; a = rn.random() * 6.3; V = V @ np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); V += [x, y, sol(x, y) + r * .12]
    o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); o.data.update(); o.data.materials.append(PIERRE[i % 3]); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool))
for i in range(260):
    y = 2.6 + 45 * rn.random() ** 1.6; x = rn.uniform(-1, 1) * (y * .55 + .5); r = .012 + .16 * rn.random() ** 7
    if abs(x + 1.25) < .5 and abs(y - 8.6) < .6: continue
    caillou(x, y, r, i)
HERBE = matiere('herbe', (.42, .36, .17), .9, tache=(.30, .27, .12), ech=30)
def touffe(x, y, h, n):
    V, F = [], []; z = sol(x, y)
    for _ in range(n):
        a = rn.random() * 6.3; l = h * rn.uniform(.5, 1); p = np.array([x, y, z]) + [math.cos(a) * .04, math.sin(a) * .04, 0]; d = np.array([math.cos(a) * rn.uniform(.2, .9), math.sin(a) * rn.uniform(.2, .9), 1.]); w = .0028; pr = np.array([-math.sin(a), math.cos(a), 0]) * w
        for k in range(5): t = k / 4; q = p + d * l * t - np.array([0, 0, .5 * l * t * t * np.hypot(d[0], d[1])]); b = len(V); V += [q - pr * (1 - t * .9), q + pr * (1 - t * .9)]; F += [(b - 2, b - 1, b + 1, b)] if k else []
    maille(V, F, 'h', HERBE)
for _ in range(34): y = 5 + 60 * rn.random(); touffe(rn.uniform(-1, 1) * y * .5, y, rn.uniform(.15, .5), 90)
touffe(-3.4, 6.4, .42, 240); touffe(1.6, 5.2, .22, 120); touffe(4.6, 9.2, .5, 200)
# mesas : falaises à strates, talus au pied
def strates(x, y, z):
    h = z + 6 * mn.noise(Vector((x * .004, y * .004, 0))); b = mn.noise(Vector((0, 0, h * .11))) + .6 * mn.noise(Vector((3, 0, h * .37))); t = min(1, max(0, .5 + b)); return tuple(a * (1 - t) + q * t for a, q in zip((.42, .20, .115), (.60, .42, .28)))
ROCHE = matiere('roche', (1, 1, 1), .95, vc=True, relief=.8, rech=.09)
def mesa(x0, y0, L, P, H, g, n=230):
    def f(u, v):
        x, y = u * L * 1.5, v * P * 1.5; r = math.hypot(u, v) ; r = (abs(u) ** 3 + abs(v) ** 3) ** (1 / 3) * 1.5; r += .20 * fbm(u * 3, v * 3, 1., 5, g) + .05 * abs(mn.noise(Vector((u * 16, v * 16, g))))
        k = 1 / (1 + math.exp((r - .74) * 62)); k2 = 1 / (1 + math.exp((r - .70) * 70)); t = max(0, 1 - max(0, r - .7) / .62); return x0 + x, y0 + y, H * (.38 * t ** 1.7 + .40 * k + .22 * k2) + 2.2 * fbm(u * 9, v * 9, 1., 3, g) - 2
    grille(np.linspace(-1, 1, n), np.linspace(-1, 1, n), f, ROCHE, strates)
mesa(-330, 860, 210, 120, 118, 1.); mesa(150, 1250, 420, 170, 150, 4.); mesa(-40, 1900, 700, 200, 190, 9., 170); mesa(-760, 1300, 260, 170, 175, 14.); mesa(690, 1000, 190, 150, 160, 21.)
# le site au loin : tour en treillis, hangars en demi-cylindre, poteaux
ACIER = matiere('acier', (.30, .28, .26), .6, .4); TOLE = matiere('tole', (.52, .50, .46), .5, .5)
def barre(a, b, r, mat, n=6):
    a, b = Vector(a), Vector(b); d = b - a; bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=d.length, location=(a + b) / 2); o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.data.materials.append(mat); return o
TX, TY, Z0 = -47, 210, sol(-47, 210); N = 9
for i in range(N):
    h0, h1 = Z0 + i * 5.2, Z0 + (i + 1) * 5.2; r0, r1 = 7.5 - i * .62, 7.5 - (i + 1) * .62
    for q in range(8):
        a, b = q * math.pi / 4, (q + 1) * math.pi / 4; p = lambda r, a, h: (TX + r * math.cos(a), TY + r * math.sin(a), h); barre(p(r0, a, h0), p(r1, a, h1), .17, ACIER); barre(p(r0, a, h0), p(r1, b, h1), .08, ACIER); barre(p(r1, a, h1), p(r1, b, h1), .10, ACIER)
    if i % 3 == 2: bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r1 + 1.4, depth=.5, location=(TX, TY, h1)); bpy.context.object.data.materials.append(ACIER)
barre((TX, TY, Z0), (TX, TY, Z0 + 50), 1.1, TOLE, 16); barre((TX, TY, Z0 + 50), (TX, TY, Z0 + 57), .12, ACIER)
for x, y in ((-92, 230), (-75, 236), (-18, 250), (2, 256)): bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=6.5, depth=26, location=(x, y, sol(x, y)), rotation=(math.pi / 2, 0, .25)); bpy.context.object.data.materials.append(TOLE)
for i in range(6): x, y = -20 + i * 13, 70 + i * 26; z = sol(x, y); barre((x, y, z), (x, y, z + 8), .11, ACIER); barre((x - 1, y, z + 7.4), (x + 1, y, z + 7.4), .06, ACIER)
# ---------- camion du jeu
b = open(RAC + '/public/assets/vehicules/camion.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; T = json.loads(b[4:4 + n]); o = 4 + n; nv, nt, _ = T['lods'][0]; B = np.array(T['box'])
p = np.frombuffer(b, '<u2', nv * 4, o).reshape(4, nv); o += nv * 8 + nv * 3; fa = np.frombuffer(b, 'u1', nv * 4, o).reshape(4, nv); o += nv * 4; t = np.frombuffer(b, '<u2', nt * 3, o).reshape(3, nt).T
P = np.stack([B[k] + p[k] / 65535 * (B[k + 3] - B[k]) for k in range(3)], 1); P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
FAM = 'peinture peinture2 chrome noir gomme jante tissu cuir tableau phare stop cligno recul cadran bache dessous plaque alu miroir verre chaine rouille'.split()
COUL = dict(peinture=((.135, .135, .065), .42), peinture2=((.10, .10, .055), .5), chrome=((.5, .5, .48), .3), noir=((.02, .02, .02), .6), gomme=((.035, .032, .03), .9), jante=((.12, .12, .065), .55), tissu=((.08, .07, .05), .9), cuir=((.10, .06, .03), .7), tableau=((.03, .03, .03), .7), phare=((.75, .74, .66), .12), stop=((.32, .02, .015), .25), cligno=((.6, .2, .03), .25), recul=((.6, .6, .6), .25), cadran=((.02, .02, .02), .4), bache=((.27, .235, .135), .95), dessous=((.05, .045, .04), .9), plaque=((.55, .53, .46), .5), alu=((.4, .4, .4), .4), miroir=((.7, .7, .7), .05), verre=((.03, .035, .035), .05), chaine=((.1, .1, .1), .5), rouille=((.2, .09, .04), .9))
me = bpy.data.meshes.new('camion'); me.from_pydata(P.tolist(), [], t.tolist())
for f in FAM: c0, r = COUL[f]; me.materials.append(matiere(f, c0, r, .9 if f in ('chrome', 'miroir', 'alu') else 0, tache=tuple(min(1, v * (1.13 if f == 'bache' else 1.3) + .004) for v in c0) if f in ('peinture', 'bache', 'peinture2') else None, ech=7, relief=.004 if f == 'bache' else 0, rech=14, poudre=0 if f in ('verre', 'phare', 'miroir') else .9))
me.polygons.foreach_set('material_index', fa[0][t[:, 0]].astype(np.int32)); me.update(); cam = lie(me, 'camion'); me.set_sharp_from_angle(angle=math.radians(32)); cam.location = (XC, YC, sol(XC, YC) + .0); cam.rotation_euler = (0, 0, AC)
CREME = matiere('creme', (.62, .57, .44), .7, tache=(.30, .28, .18), ech=22)
for sx in (-1, 1): # 0417 peint sur les portières
    f = bpy.data.curves.new('n', 'FONT'); f.body = '0417'; f.font = bpy.data.fonts.load('/usr/share/fonts/opentype/inter/Inter-Black.otf'); f.size = .30; f.align_x = 'CENTER'; f.extrude = .002; f.materials.append(CREME); q = bpy.data.objects.new('n', f); sc.collection.objects.link(q); q.parent = cam; ok, h, _, _ = cam.ray_cast((sx * 3, 2.62, 1.45), (-sx, 0, 0)); q.location = ((h[0] if ok else sx * 1.19) + sx * .003, 2.62, 1.35); q.rotation_euler = (math.pi / 2, 0, sx * math.pi / 2); NUM = q
# ---------- Irène, de dos : volumes fondus par vêtement, puis plis
def tuyau(P, R, n=20): # P : points, R : rayons (largeur, épaisseur)
    P = np.array(P, float); m = 7; Q, W = [], []; R = np.array([(r, r) if np.isscalar(r) else r for r in R], float)
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(m): t = k / m; Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); W.append(R[i] + (R[i + 1] - R[i]) * (t * t * (3 - 2 * t)))
    Q.append(P[-1]); W.append(R[-1]); V, F = [], []
    for i, (q, w) in enumerate(zip(Q, W)):
        t = np.array(Q[min(i + 1, len(Q) - 1)]) - Q[max(0, i - 1)]; t /= np.linalg.norm(t); x = np.array([1., 0, 0]) if abs(t[0]) < .9 else np.array([0, 0, 1.]); x -= t * (x @ t); x /= np.linalg.norm(x); y = np.cross(t, x)
        for k in range(n): a = k / n * 2 * math.pi; V.append(q + x * math.cos(a) * w[0] + y * math.sin(a) * w[1])
        if i: F += [((i - 1) * n + k, (i - 1) * n + (k + 1) % n, i * n + (k + 1) % n, i * n + k) for k in range(n)]
    F += [tuple(range(n))[::-1], tuple(len(V) - n + k for k in range(n))]; return np.array(V), F
def fond(parts, mat, vox=.009, plis=0, lisse=6, ech=14., etire=(1, 1, .45)):
    V, F = [], []
    for v, f in parts: b = len(V); V += list(v); F += [tuple(i + b for i in q) for q in f]
    o = maille(V, F, 'c', mat); applique(o, 'REMESH', mode='VOXEL', voxel_size=vox); applique(o, 'SMOOTH', iterations=lisse, factor=.6)
    if plis:
        me = o.data; A = np.array([v.co for v in me.vertices]); Nn = np.array([v.normal for v in me.vertices]); D = np.array([1 - abs(mn.noise(Vector((a[0] * ech * etire[0], a[1] * ech * etire[1], a[2] * ech * etire[2] + a[0] * ech * .5))) * 2) + .4 * mn.noise(Vector(a * ech * 2.6)) for a in A]); me.vertices.foreach_set('co', (A + Nn * ((D - .5) * plis)[:, None]).astype(np.float32).ravel()); me.update()
    o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); return o
def boule(c, r): v, f = tuyau([(c[0], c[1], c[2] - r[2] * (1 - e)) if s < 0 else (c[0], c[1], c[2] + r[2] * (1 - e)) for s, e in ((-1, .02), (-1, .3), (-1, 1), (1, .3), (1, .02))], [(r[0] * .2, r[1] * .2), (r[0] * .72, r[1] * .72), (r[0], r[1]), (r[0] * .72, r[1] * .72), (r[0] * .2, r[1] * .2)]); return v, f
PEAU = matiere('peau', (.44, .245, .15), .55); CHEM = matiere('chemise', (.50, .43, .32), .92, tache=(.42, .35, .25), ech=9, relief=.0012, rech=420); PANT = matiere('pantalon', (.145, .155, .175), .92, tache=(.22, .215, .21), ech=6, relief=.0012, rech=300, poudre=.5); CUIR = matiere('bottes', (.13, .07, .035), .6, poudre=.6); CHEV = matiere('cheveux', (.055, .028, .015), .42, relief=.004, rech=90); FOUL = matiere('foulard', (.42, .055, .035), .85, tache=(.52, .13, .08), ech=20); CEINT = matiere('ceinture', (.09, .045, .02), .5)
G = []; I = lambda *a: G.append(fond(*a[:2], **(a[2] if len(a) > 2 else {}))) # +y devant elle ; appui sur la jambe droite
I([tuyau([(.095, .0, .13), (.10, .005, .48), (.105, .0, .78), (.075, -.005, .93)], [(.062, .068), (.066, .072), (.092, .10), (.105, .115)]), tuyau([(-.155, .10, .13), (-.135, .09, .48), (-.105, .03, .78), (-.075, -.005, .93)], [(.062, .068), (.066, .072), (.092, .10), (.105, .115)]), tuyau([(.012, -.012, .84), (.008, -.012, .93), (.004, 0, 1.02)], [(.168, .118), (.165, .115), (.137, .10)])], PANT, dict(plis=.006, ech=15, etire=(.6, .6, 1.3)))
I([tuyau([(.0, .0, .985), (.0, .0, 1.06), (-.004, -.008, 1.2), (-.008, -.012, 1.34), (-.006, -.005, 1.42)], [(.150, .112), (.143, .105), (.158, .113), (.172, .105), (.10, .075)]), tuyau([(-.13, -.01, 1.375), (-.225, .0, 1.30), (-.262, .02, 1.16)], [.062, .058, .054]), tuyau([(.13, -.01, 1.375), (.225, .02, 1.395), (.305, .09, 1.36)], [.062, .057, .052])], CHEM, dict(plis=.009, ech=13, etire=(1, 1, .5)))
I([tuyau([(-.258, .02, 1.18), (-.268, .035, 1.10), (-.262, .085, .93), (-.255, .10, .87)], [.037, .040, .028, .026]), tuyau([(-.255, .10, .88), (-.252, .11, .83), (-.248, .12, .77)], [(.030, .020), (.036, .021), (.020, .014)]), tuyau([(.29, .08, 1.365), (.335, .12, 1.36), (.25, .155, 1.50), (.165, .165, 1.575)], [.038, .041, .029, .025]), tuyau([(.17, .165, 1.57), (.12, .165, 1.60), (.05, .165, 1.612)], [(.02, .03), (.016, .036), (.010, .022)]), tuyau([(-.004, .0, 1.40), (-.002, .012, 1.50)], [.052, .05])], PEAU, dict(vox=.006, lisse=4))
I([boule((0, .025, 1.555), (.082, .10, .112))], CHEV, dict(vox=.006, lisse=3, plis=.006, ech=46, etire=(1, 1, .25)))
I([tuyau([(.0, -.07, 1.575), (.022, -.125, 1.56), (.05, -.135, 1.48), (.10, -.12, 1.39), (.15, -.11, 1.33)], [.022, .036, .036, .025, .006])], CHEV, dict(vox=.005, lisse=2, plis=.008, ech=50, etire=(1, 1, .3)))
I([tuyau([(-.0, -.062, 1.572), (.004, -.082, 1.573)], [.030, .029]), tuyau([(0, -.08, 1.57), (-.05, -.12, 1.55), (-.12, -.13, 1.56)], [(.012, .006), (.026, .005), (.008, .003)]), tuyau([(0, -.08, 1.57), (-.03, -.115, 1.53), (-.075, -.14, 1.50)], [(.010, .006), (.022, .005), (.006, .003)])], FOUL, dict(vox=.004, lisse=2))
I([tuyau([(.004, -.002, .975), (.004, -.002, 1.012)], [(.152, .115), (.150, .113)])], CEINT, dict(vox=.006, lisse=2))
I([tuyau([(.095, -.005, .30), (.095, -.005, .06), (.096, -.0, .02)], [(.060, .066), (.050, .058), (.052, .075)]), tuyau([(.096, -.05, .035), (.10, .06, .04), (.105, .16, .03)], [(.045, .035), (.050, .038), (.040, .024)]), tuyau([(-.155, .10, .30), (-.158, .10, .06), (-.158, .105, .02)], [(.060, .066), (.050, .058), (.052, .075)]), tuyau([(-.158, .055, .035), (-.17, .165, .04), (-.185, .26, .03)], [(.045, .035), (.050, .038), (.040, .024)])], CUIR, dict(vox=.007, lisse=3, plis=.004, ech=30))
XI, YI = -1.32, 8.7; M = Matrix.Translation((XI, YI, sol(XI, YI) - .012)) @ Matrix.Rotation(math.radians(-13), 4, 'Z')
for o in G: o.data.transform(M)
# ---------- soleil, ciel, appareil
SOL = Vector((-.62, -.58, .60)).normalized(); l = bpy.data.lights.new('s', 'SUN'); l.energy = 25; l.angle = .0095; l.color = (1, .87, .70); lo = bpy.data.objects.new('s', l); sc.collection.objects.link(lo); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = SOL.to_track_quat('Z', 'Y')
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; T = w.node_tree; bg = T.nodes['Background']; tc = T.nodes.new('ShaderNodeTexCoord'); se = T.nodes.new('ShaderNodeSeparateXYZ'); T.links.new(tc.outputs['Generated'], se.inputs[0]); cr = T.nodes.new('ShaderNodeValToRGB'); T.links.new(se.outputs[2], cr.inputs[0]); E = cr.color_ramp.elements; E[0].position = 0; E[0].color = (*BRUME, 1); E[1].position = .75; E[1].color = (.075, .16, .36, 1); e = E.new(.07); e.color = (.47, .52, .55, 1); e = E.new(.25); e.color = (.22, .345, .53, 1)
nz = T.nodes.new('ShaderNodeTexNoise'); mp = T.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.3, 1.3, 9); T.links.new(tc.outputs['Generated'], mp.inputs[0]); T.links.new(mp.outputs[0], nz.inputs[0]); nz.inputs['Scale'].default_value = 2.1; nz.inputs['Detail'].default_value = 9; nz.inputs['Roughness'].default_value = .62; ra = T.nodes.new('ShaderNodeMapRange'); T.links.new(nz.outputs[0], ra.inputs[0]); ra.inputs[1].default_value = .53; ra.inputs[2].default_value = .80; ra.inputs[4].default_value = .62; mx = T.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; T.links.new(ra.outputs[0], mx.inputs[0]); T.links.new(cr.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.80, .77, .72, 1); T.links.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = 4.3
ca = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', ca); sc.collection.objects.link(co); sc.camera = co; ca.lens = 38; ca.sensor_width = 36; ca.clip_end = 6000; ca.dof.use_dof = True; ca.dof.focus_distance = 8.7; ca.dof.aperture_fstop = .85; ca.dof.aperture_blades = 7
co.location = (0, 0, 1.55 + sol(0, 1.5)); vise = Vector((.42, 10, 1.66)); co.rotation_mode = 'QUATERNION'; co.rotation_quaternion = (vise - co.location).to_track_quat('-Z', 'Y') @ Matrix.Rotation(math.radians(-.9), 4, 'Z').to_quaternion()
sc.render.engine = 'CYCLES'; sc.cycles.samples = ECH; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.sample_clamp_indirect = 8; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3; sc.render.resolution_x = LARG; sc.render.resolution_y = round(LARG * 950 / 1400)
sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; sc.render.filepath = SORT; bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(SORT); im.colorspace_settings.name = 'Non-Color'; A = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(A); np.save(SORT + '.npy', A.reshape(im.size[1], im.size[0], 4)[::-1, :, :3])
