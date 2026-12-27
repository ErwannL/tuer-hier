"""Tenues des gardes par site : veste de pluie (ville) et chèche avec couvre-casque (désert). Drapé simulé, cuisson du drapé fin vers la pièce du jeu.
tenues.py ville|desert -> public/assets/actors/kit_<nom>.*"""
import bpy, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(1, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../visage'))
import numpy as np, math; from PIL import Image; import lire as L; import voir as V; from maille import bruit
from mathutils.bvhtree import BVHTree; from mathutils.kdtree import KDTree; from mathutils import Vector
B3 = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1); J3 = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], -1)     # jeu <-> Blender
HI, SP, CH, NE, HE, UR, UL = 0, 1, 2, 3, 4, 6, 13; T = 1024
def obj(nom, P, F): m = bpy.data.meshes.new(nom); m.from_pydata(B3(P).tolist(), [], [list(map(int, f)) for f in F]); m.validate(); o = bpy.data.objects.new(nom, m); bpy.context.scene.collection.objects.link(o); return o
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def sommets(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def appliquer(o):
    dg = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m; return o
def bvh(corps): return BVHTree.FromObject(corps, bpy.context.evaluated_depsgraph_get())
def coque(r, garde, ep, vox=.011, n=14, rentre=0):
    """Enveloppe lissée autour d'une partie du corps."""
    F = r['lods'][0]; F = F[garde[F].all(1)]; o = obj('coque', r['P'], F); act(o); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = ep * 2; s.offset = 0; q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = vox; appliquer(o); q = o.modifiers.new('l', 'SMOOTH'); q.factor = .5; q.iterations = n; appliquer(o)
    if rentre: q = o.modifiers.new('p', 'DISPLACE'); q.strength = rentre; q.mid_level = 0; q = o.modifiers.new('l', 'SMOOTH'); q.factor = .5; q.iterations = 8; appliquer(o)
    # ne garder que la peau extérieure
    P = sommets(o); bv = bvh(o); nn = np.empty(len(P) * 3); o.data.vertices.foreach_get('normal', nn); nn = nn.reshape(-1, 3); rg = np.random.default_rng(2); vu = np.zeros(len(P))
    for i, p in enumerate(P):       # à l'air libre : au moins deux rayons sur sept s'échappent
        for k in range(7): d = nn[i] + (rg.normal(0, .5, 3) if k else 0); d /= np.linalg.norm(d); vu[i] += bv.ray_cast(Vector(p + nn[i] * .004), Vector(d))[0] is None
    M = vu >= 2; E = np.empty(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); c = M.astype(float); dg = np.bincount(E.ravel(), minlength=len(P))
    for _ in range(3): c = .5 * c + .5 * (np.bincount(E[:, 0], c[E[:, 1]], len(P)) + np.bincount(E[:, 1], c[E[:, 0]], len(P))) / np.maximum(dg, 1)
    M = c > .5; par = np.arange(len(P))
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for a, b in E:
        if M[a] and M[b]: par[f(a)] = f(b)
    k = np.array([f(i) for i in range(len(P))]); g = np.bincount(k[M], minlength=len(P)).argmax(); return o, (k == g) & M
def garder(o, M):
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[v for v in b.verts if not M[v.index]], context='VERTS'); b.to_mesh(o.data); b.free()
def draper(o, corps, images, tension=6, gonfle=0, poids=.3, epingle=None):
    act(corps); c = corps.modifiers.new('c', 'COLLISION'); corps.collision.thickness_outer = .006; corps.collision.cloth_friction = 12
    if epingle is not None: g = o.vertex_groups.new(name='ep'); [g.add([int(i)], float(w), 'REPLACE') for i, w in enumerate(epingle) if w > 0]
    m = o.modifiers.new('t', 'CLOTH'); s = m.settings; s.quality = 6; s.mass = poids; s.tension_stiffness = tension; s.compression_stiffness = tension; s.shear_stiffness = 2; s.bending_stiffness = .25; s.shrink_min = -.045; s.use_pressure = gonfle > 0; s.uniform_pressure_force = gonfle; m.collision_settings.distance_min = .005; m.collision_settings.use_self_collision = False
    if epingle is not None: s.vertex_group_mass = 'ep'; s.pin_stiffness = 1
    m.point_cache.frame_end = images + 1
    for f in range(1, images + 1): bpy.context.scene.frame_set(f); bpy.context.evaluated_depsgraph_get()
    appliquer(o); corps.modifiers.clear()
def deplier(o):
    """Projection devant / dos (moitiés de l'atlas), sauf si la pièce porte déjà son dépliage."""
    m = o.data; P = J3(sommets(o)); nt = len(m.polygons); vi = np.empty(nt * 3, int); m.loops.foreach_get('vertex_index', vi); F = vi.reshape(-1, 3); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, F[:, k], fn)
    for _ in range(3): a = N[F].mean(1); N = np.zeros_like(P); [np.add.at(N, F[:, k], a) for k in range(3)]
    dv = (N[F].sum(1)[:, 2] < 0); lo, hi = P.min(0), P.max(0); u = (P[:, 0] - lo[0]) / (hi[0] - lo[0]); v = (P[:, 1] - lo[1]) / (hi[1] - lo[1]); UV = np.stack([u[F] * .48 + np.where(dv, .01, .51)[:, None], .01 + .98 * v[F]], -1); l = m.uv_layers.active or m.uv_layers.new(name='uv')
    old = np.empty(nt * 6); l.data.foreach_get('uv', old); old = old.reshape(-1, 3, 2); k = m.attributes.get('garde')
    if o.get('uv_a_part'): c = P[F].mean(1); h = c[:, 1] > 1.63; UV = np.where(h[:, None, None], np.stack([.01 + (P[F][..., 0] / .30 + .5) * .98, .70 + (P[F][..., 2] / .34 + .5) * .29], -1), old * (1, .68) + (0, .005))
    l.data.foreach_set('uv', UV.ravel())
def ressortir(o, bv, marge=.006):
    """Aucun point sous l'équipement."""
    for _ in range(3):
        P = sommets(o); n = 0
        for i, p in enumerate(P):
            c, nn, _, d = bv.find_nearest(Vector(p), .09)
            if c is None: continue
            s = (Vector(p) - c).dot(nn)
            if s < marge: P[i] = np.array(c + nn * marge); n += 1
        o.data.vertices.foreach_set('co', P.ravel()); o.data.update(); q = o.modifiers.new('l', 'SMOOTH'); q.factor = .5; q.iterations = 2; appliquer(o); print('ressorties', n)
def finir(nom, haut, r, tris, couleur, rug, lods=(1, .4, .16), poidsf=None, epais=.004):
    """Fin -> léger, atlas, cuisson normale et occlusion, poids repris du corps."""
    act(haut); m = haut.modifiers.new('s', 'SUBSURF'); m.render_levels = m.levels = 1; appliquer(haut); haut.data.polygons.foreach_set('use_smooth', [True] * len(haut.data.polygons)); bas = haut.copy(); bas.data = haut.data.copy(); bpy.context.scene.collection.objects.link(bas); act(bas); n0 = sum(len(p.vertices) - 2 for p in bas.data.polygons); d = bas.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / n0); d.use_collapse_triangulate = True; appliquer(bas); d = bas.modifiers.new('e', 'SOLIDIFY'); d.thickness = epais; d.offset = -1; d.use_rim_only = True; appliquer(bas); t = bas.modifiers.new('t', 'TRIANGULATE'); appliquer(bas); bas.data.polygons.foreach_set('use_smooth', [True] * len(bas.data.polygons))
    act(bas); deplier(bas)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.render.threads_mode = 'FIXED'; s.render.threads = 2; mt = bpy.data.materials.new('m'); mt.use_nodes = True; bas.data.materials.clear(); bas.data.materials.append(mt); R = {}
    for k in ('NORMAL', 'AO', 'POSITION'):
        im = bpy.data.images.new(k, T, T, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; mt.node_tree.nodes.active = nd; bpy.ops.object.select_all(action='DESELECT'); haut.select_set(k == 'NORMAL'); bas.select_set(True); bpy.context.view_layer.objects.active = bas; s.render.bake.margin = 8; s.render.bake.max_ray_distance = .03; s.render.bake.cage_extrusion = .012
        if k == 'AO': haut.hide_render = True
        if k == 'POSITION': s.cycles.samples = 1
        print(k); bpy.ops.object.bake(type=k, use_selected_to_active=k == 'NORMAL'); a = np.empty(T * T * 4, np.float32); im.pixels.foreach_get(a); R[k] = a.reshape(T, T, 4)
    pj = J3(R['POSITION'][..., :3].reshape(-1, 3)).reshape(T, T, 3); print('pos', pj.reshape(-1, 3).min(0), pj.reshape(-1, 3).max(0)); c, ro, fam = couleur(pj * 1000, R['AO'][..., 0], R['NORMAL'][..., :3]); q = 2; mo = lambda a: a.reshape(T // q, q, T // q, q, -1).mean((1, 3))
    sv = lambda a, f, **k: Image.fromarray((np.clip(mo(a), 0, 1) * 255).round().astype(np.uint8)).save(L.RAC + 'kit_' + nom + f + '.webp', method=6, **k)
    sv(np.dstack([c, np.ones((T, T))]), '_c', quality=84); n3 = R['NORMAL'][..., :3]; sv(n3, '_n', quality=84); al = 1 - fam / 15.94; sv(np.dstack([R['AO'][..., 0], ro, np.zeros((T, T)), np.broadcast_to(al, (T, T))]), '_orm', quality=84, exact=True)
    # --- sommets par coin (atlas), poids par voisinage
    me = bas.data; nt = len(me.polygons); vi = np.empty(nt * 3, int); me.loops.foreach_get('vertex_index', vi); uv = np.empty(nt * 6); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); P = J3(sommets(bas)); me.calc_tangents() if False else None; nn = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('normal', nn); N = J3(nn.reshape(-1, 3)); k = np.column_stack([vi, np.round(uv * 16384)]).astype(int); u, i0, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); F = inv.reshape(-1, 3); X = P[vi[i0]]; NN = N[vi[i0]]; U = uv[i0]
    kd = KDTree(len(r['P'])); [kd.insert(p, i) for i, p in enumerate(r['P'].tolist())]; kd.balance(); W = np.zeros((len(X), 64))
    ok = r['si'][np.arange(len(r['si'])), r['sw'].argmax(1)] < 27
    for i, p in enumerate(X):
        for _, j, d in kd.find_n(p.tolist(), 14):
            if ok[j]: np.add.at(W[i], r['si'][j], r['sw'][j] / 255 / (d + .012) ** 2)
    if poidsf: W = poidsf(X, W / W.sum(1, keepdims=True))
    W[:, 28:] = 0; o4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o4, 1); w4 /= w4.sum(1, keepdims=True); w8 = np.round(w4 * 255).astype(int); w8[:, 0] += 255 - w8.sum(1); lo = [F]
    ce = X[F].mean(1)
    for f in lods[1:]:      # niveaux de détail : grappes de sommets sur une grille
        g = {1: .02, .4: .026, .16: .05}[f]; cl = {}; rp = np.arange(len(X)); dom = o4[:, 0]
        for i, p in enumerate(X): rp[i] = cl.setdefault((*np.round(p / g).astype(int), int(U[i, 0] * 6), int(U[i, 1] * 6)), i)
        G = rp[F]; G = G[(G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2])]; lo.append(np.unique(G, axis=0))
    L.ecrire('kit_' + nom, {'P': X, 'N': NN, 'uv': U, 'si': o4, 'sw': w8, 'lods': lo, 'h': {'tile': 30}}); print(nom, len(X), [len(l) for l in lo])
def ville():
    r = L.lire('guard'); P = r['P']; d = r['si'][np.arange(len(P)), r['sw'].argmax(1)]; corps = obj('corps', P, r['lods'][0]); act(corps); q = corps.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .016; appliquer(corps)
    bras = np.isin(d, [6, 13]) & (P[:, 1] > 1.20); g = ((np.isin(d, [HI, SP, CH, NE, 5, 12]) & (P[:, 1] > .86) & (P[:, 1] < 1.545)) | bras | (np.isin(d, [19, 23]) & (P[:, 1] > .80))) ; g2 = (np.isin(d, [HI, SP, CH, NE, 5, 12]) & (P[:, 1] > .74) & (P[:, 1] < 1.545)) | (np.isin(d, [6, 13]) & (P[:, 1] > 1.12)) | (np.isin(d, [19, 23]) & (P[:, 1] > .72)); o, M = coque(r, g2, .040, .013, 14, -.014); X = J3(sommets(o)); ax = np.abs(X[:, 0]); s = (ax - .185) * .643 + (1.44 - X[:, 1]) * .766
    M &= (X[:, 1] > .80) & (X[:, 1] < 1.53) & ~((ax > .2) & (s > .235) & (X[:, 1] > 1.0)) & ~((ax < .115) & (X[:, 1] > 1.505)); garder(o, M); X = J3(sommets(o))
    f = X.copy(); ba = V.np.clip((1.12 - X[:, 1]) / .3, 0, 1); r_ = np.hypot(X[:, 0], X[:, 2]) + 1e-6; f[:, 0] += X[:, 0] / r_ * .035 * ba; f[:, 2] += X[:, 2] / r_ * .035 * ba; o.data.vertices.foreach_set('co', B3(f).ravel()); ep = np.clip((X[:, 1] - 1.47) / .03, 0, 1); b0 = None
    corps, M2 = coque(r, g2, .040, .015, 12, -.026); garder(corps, M2); b0 = bvh(corps); draper(o, corps, 30, 5, .0, .45, ep); ressortir(o, b0, .008)
    def coul(p, ao, n):
        y = p[..., 1]; x = p[..., 0]; b = bruit(p.reshape(-1, 3), 60, 1).reshape(T, T); c = np.ones((T, T, 3)) * np.array([.15, .175, .21]); c *= (.85 + .22 * b)[..., None] * (.55 + .45 * ao)[..., None]; ba = (np.abs(y - 1215) < 15) & (np.abs(x) < 400); c = np.where(ba[..., None], np.array([.62, .64, .62]) * (.75 + .25 * ao)[..., None], c); zi = (np.abs(x) < 5) & (p[..., 2] < 0); c = np.where(zi[..., None], .05, c); cou = (np.abs(y - 1330 + .08 * np.abs(x)) < 1.6) | (np.abs(np.abs(x) - 150) < 1.4); c = np.where(cou[..., None], c * .55, c); ro = np.clip(.46 + .12 * b + .1 * (1 - ao), .2, .9); ro = np.where(ba, .42, ro); return c, ro, 5.
    def pw(X, W):       # la jupe suit surtout le bassin
        k = np.clip((.98 - X[:, 1]) / .16, 0, 1); W[:, 0] += k * .8; return W / W.sum(1, keepdims=True)
    finir('ville', o, r, 6200, coul, None, poidsf=pw)
def desert():
    r = L.lire('guard'); P = r['P']; d = r['si'][np.arange(len(P)), r['sw'].argmax(1)]; corps = obj('corps', P, r['lods'][0]); act(corps); q = corps.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .014; appliquer(corps); bv = BVHTree.FromObject(corps, bpy.context.evaluated_depsgraph_get()); VV, FF, UU = [], [], []; bd = [0]; rg = np.random.default_rng(12)
    def bande(chemin, larg, ep=.004, n=150, m=13, plis=.007):
        b = len(VV); 
        for i in range(n):
            t = i / (n - 1); c, dirn, pen = chemin(t); u = np.array(dirn, float)
            for j in range(m): v = j / (m - 1) - .5; p = np.array(c) + np.array([0, 1, 0]) * v * larg + u * (pen * v + plis * math.sin(v * 15 + 5 * math.sin(t * 9) + t * 21) + .5 * plis * math.sin(v * 31 + t * 37)); VV.append(p); UU.append((.01 + .98 * t, (bd[0] + .04 + .92 * j / (m - 1)) / 6))
        bd[0] += 1
        for i in range(n - 1):
            for j in range(m - 1): a = b + i * m + j; FF.append((a, a + m, a + m + 1, a + 1))
    def tour(y0, y1, k, phase, rx, rz, tours=1.15):
        def f(t):
            a = phase + t * 2 * math.pi * tours; u = np.array([math.sin(a), 0, -math.cos(a)]); y = y0 + (y1 - y0) * t + .012 * math.sin(a * 2 + phase) - .018 * max(0, -math.cos(a)) * 0; c0 = np.array([0, y, .015]); h = bv.ray_cast(Vector(B3((c0 + u * .5)[None])[0]), Vector(B3(-u[None])[0])); rr = .5 - h[3] if h[3] else .1; rr = max(min(rr, .15), .085) + k; return c0 + u * rr, u, .02 * k / .02 * 0 - .02
        return f
    for (y0, y1, k, ph) in ((1.462, 1.482, .024, .3), (1.485, 1.512, .036, 2.0), (1.512, 1.535, .042, 4.1), (1.535, 1.565, .034, 5.2), (1.56, 1.585, .022, 1.1)): bande(tour(y0, y1, k, ph, 0, 0), .058)
    def pan(t): x = -.05 - .05 * t; y = 1.49 - .30 * t; h = bv.ray_cast(Vector((x, 1, y)), Vector((0, -1, 0))); z = -(h[0][1]) if h[0] else -.15; return np.array([x, y, z - .02 - .012 * math.sin(t * 5)]), (0, 0, -1), 0
    b = len(VV); n, m = 40, 13
    for i in range(n):
        c, _, _ = pan(i / (n - 1))
        for j in range(m): v = j / (m - 1) - .5; UU.append((.01 + .98 * i / n, (5.04 + .92 * j / (m - 1)) / 6)); VV.append(c + np.array([v * (.085 + .06 * i / n), -.02 * abs(v), -.006 * math.sin(v * 22 + i * .12) - .004 * math.sin(v * 41)]))
    for i in range(n - 1):
        for j in range(m - 1): a = b + i * m + j; FF.append((a, a + 1, a + m + 1, a + m))
    o = obj('cheche', np.array(VV), FF); vi = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', vi); o.data.uv_layers.new(name='uv').data.foreach_set('uv', np.array(UU)[vi].ravel()); o['uv_a_part'] = 1; q = o.modifiers.new('s', 'SUBSURF'); q.levels = 1; appliquer(o); b0 = bvh(corps); draper(o, corps, 9, 14, 0, .15); ressortir(o, b0, .004)
    # couvre-casque : toile tendue sur le casque
    g = np.isin(d, [HE]) & (P[:, 1] > 1.70); h, M = coque(r, g, .009, .0085, 8); X = J3(sommets(h)); M &= (X[:, 1] > 1.752) & ~((X[:, 2] < -.06) & (X[:, 1] < 1.765)) ; garder(h, M); h.data.uv_layers.new(name='uv'); X = J3(sommets(h)).astype(np.float32); act(h); h.data.vertices.foreach_set('co', B3(X * (1, 1, 1) + (X - (0, 1.72, .02)) * (.012 * np.abs(bruit(X * 1000 * (1, .35, 1), 22, 4)) + .02)[:, None]).ravel()); act(o); h.select_set(True); bpy.ops.object.join()
    def coul(p, ao, n):
        b = bruit(p.reshape(-1, 3), 45, 1).reshape(T, T); b2 = bruit(p.reshape(-1, 3), 9, 2).reshape(T, T); y = p[..., 1]; c = np.ones((T, T, 3)) * np.array([.60, .50, .37]); ch = y < 1640; c = np.where(ch[..., None], np.array([.56, .45, .33]), c); c *= (.86 + .13 * b + .06 * b2)[..., None] * (.72 + .28 * ao)[..., None]; ray = (np.abs((p[..., 0] * .8 + y) % 34 - 17) < 1.8) & ch; c = np.where(ray[..., None], c * np.array([.62, .55, .5]), c); return c, np.clip(.88 + .05 * b, .6, 1), 1.
    def pw(X, W): k = np.clip((X[:, 1] - 1.47) / .05, 0, 1) * (X[:, 1] < 1.62); W2 = W * (1 - k)[:, None]; c = np.clip((X[:, 1] - 1.50) / .09, 0, 1); W2[:, NE] += k * (1 - c); W2[:, HE] += k * c; h = X[:, 1] > 1.63; W2[h] = 0; W2[h, HE] = 1; return W2 / W2.sum(1, keepdims=True)
    finir('desert', o, r, 7800, coul, None, poidsf=pw)
if __name__ == '__main__': V.raz(); globals()[sys.argv[1]]()
