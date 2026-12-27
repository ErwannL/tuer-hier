"""Cuisson du visage : maillage du jeu, atlas, normales, occlusion, rugosité, courbure, épaisseur, couleur.
bl/bin/python cuire.py [taille] -> travail/ (étape), public/assets/visage/*.webp. La suite : formes.py, poils.py, sortie.py."""
import sys, os, time; ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI)
import bpy, numpy as np; from PIL import Image
import forme, detail; from volumes import *; from maille import *; from forme import lisse
SORT = os.path.join(ICI, '../../../public/assets/visage/'); TR = os.environ.get('TRAVAIL', '/tmp/visage/'); os.makedirs(SORT, exist_ok=True); os.makedirs(TR, exist_ok=True)
def poil(p):
    """Cuir chevelu : 0 dehors .. 1 dedans, golfes dégagés, patte devant l'oreille."""
    th = np.degrees(np.arctan2(np.abs(p[:, 0]), 20 - p[:, 2])); Y = np.interp(th, [0, 12, 24, 33, 42, 50, 57, 63, 68, 72, 85, 91, 108, 116, 128, 145, 180], [281, 282, 288, 293, 290, 280, 268, 252, 224, 204, 203, 236, 237, 200, 172, 158, 154]); return lisse(-9, 14, p[:, 1] - Y + 6 * bruit(p, 12, 40) + 4 * bruit(p, 4, 41))
def gauchir(P):
    """Dissymétries discrètes : nez, œil, bouche, mâchoire. Déplacement lisse (mm)."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; e = lambda c, r: np.exp(-(((P - np.array(c)) / r) ** 2).sum(-1)); d = np.zeros_like(P)
    d[..., 0] += .9 * e((0, 186, -98), (16, 16, 22)) - 1.0 * e((0, 116, -78), (30, 18, 30)) + .7 * np.exp(-((y - 150) / 40) ** 2) * np.tanh(x / 40) * (x < 0) * -1
    d[..., 1] += -1.0 * e((-32, 218, -62), (22, 16, 26)) + .8 * e((-34, 240, -70), (22, 9, 24)) - .9 * e((-24, 151, -76), (15, 12, 20)) + .6 * e((30, 238, -70), (22, 9, 24)) - 1.1 * e((-60, 200, 20), (25, 40, 40))
    d[..., 2] += -.8 * e((46, 196, -56), (20, 18, 22)) + .7 * e((-40, 165, -56), (22, 24, 26)); return P + d
def etape():
    F = forme.construire(); P, Q, mir = forme.symetrie(F); n1 = len(F.P); n = len(P); g = F.grille; NU, NV = forme.NU, forme.NV
    inf = F.info; zone = np.array([i[0] for i in inf]); k = np.array([i[1] for i in inf]); zl = np.where((zone == 'bouche') & (k <= 6), 1., np.where((zone == 'bouche') & (k == 7), .55, 0)); ded = np.zeros((n1, 3)); ded[(zone == 'bouche') & (k <= 2), 0] = 1; ded[(zone == 'oeil') & (k <= 1), 1] = 1; ded[(zone == 'narine') & (k == 0), 2] = 1; ded[(zone == 'narine') & (k == 1), 2] = 1
    for nr in F.nar[3:4]: ded[nr, 2] = 0
    col = np.where((zone == 'peau') & ~F.fixe | (k >= 20) & np.isin(zone, ['oeil', 'bouche']) | (zone == 'narine') & (k == 5), 1., 0.); eq = np.zeros((n1, 3)); 
    for v, q in F.eq.items(): eq[v] = (*q, 1)
    mg = np.array([P[i] for i in [z for z in F.oeil][-4]]); mo = np.vstack([mg, mg[:1]]); lo, _ = detail.trait(F.P, mo, 30)       # bord libre
    pl = np.array([F.P[i] for i in F.oeil[-8]])[1:20]; plid, plt = detail.trait(F.P, pl, 20); 
    # --- atlas : ressorts, le visage prend la place
    e = np.unique(np.sort(np.vstack([F.Q[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]; L = np.linalg.norm(F.P[e[:, 0]] - F.P[e[:, 1]], axis=1) + .05; p = F.P; dens = .34 + 3.4 * (1 - lisse(-52, 8, p[:, 2])) * lisse(88, 112, p[:, 1]) * (1 - lisse(262, 292, p[:, 1])) + .5 * (zone == 'oreille') + .28 * lisse(60, 90, p[:, 1]) * (p[:, 2] < 0); dens = np.where(ded.sum(1) > 0, .5, dens); dens += .7 * np.exp(-np.minimum(lo, 50) / 8) * (ded.sum(1) == 0)
    c = 1 / (L * dens[e].mean(1)); pole = g[NV, 0]; ok = (e != pole).all(1); e, c = e[ok], c[ok]; mil = np.abs(p[:, 0]) < 1e-6; seam = np.zeros(n1, bool); seam[g[:NV, NU]] = True; av = mil & ~seam; bas = np.zeros(n1, bool); bas[g[0]] = True; ht = np.zeros(n1, bool); ht[g[NV-1]] = True
    u = harmonique(n1, e, c, av | seam, np.where(seam, 1., 0.), np.full(n1, .5)); v = harmonique(n1, e, c, bas | ht, np.where(ht, .985, .0), p[:, 1] / 340)
    np.savez(TR + 'demi.npz', u=u, v=v)
    # --- sommets du jeu : coutures dédoublées, pôle éclaté
    full = lambda a: np.concatenate([a, a[~mil]]); cote = np.concatenate([np.ones(n1), -np.ones((~mil).sum())]); U = .5 + .5 * full(u) * cote; V = full(v); qc = (cote[Q].min(1)); m = len(Q); half = len(F.Q); quv = np.stack([U[Q], V[Q]], -1); g_ = np.arange(m) >= half; s4 = seam[np.minimum(Q, n1 - 1)] & (Q < n1); quv[..., 0] = np.where(g_[:, None] & s4, 0., quv[..., 0])
    ip = Q == pole; a = ip.any(1); mu = np.where(ip, np.nan, quv[..., 0]); quv[..., 0] = np.where(ip, np.nanmean(mu, 1)[:, None], quv[..., 0]); quv[..., 1] = np.where(ip, 1., quv[..., 1])
    # --- sculpture fine : deux subdivisions, recollées aux volumes
    att = np.column_stack([P, full(col), np.vstack([eq, eq[~mil]])]); X, Q1 = subdiviser(att, Q, 3); X, Q2 = subdiviser(X, Q1, 3); H = X[:, :3]; w = X[:, 3]; i = np.where(w > .02)[0]; H[i] += (poser(H[i], 3) - H[i]) * np.minimum(1, w[i] * 1.0)[:, None]
    i = np.where(X[:, 6] > .999)[0]; h = forme.plan_oreille(X[i, 4:6], forme.relief_oreille(X[i, 4:6]) - .2); h[:, 0] *= np.sign(X[i, 0]); H[i] = h; H = gauchir(H); NH = normales(H, Q2)
    G = grilles(m, 2)([Q, Q1, Q2]); 
    # courbure moyenne, lissée
    ed = np.unique(np.sort(np.vstack([Q2[:, [0, 1]], Q2[:, [1, 2]], Q2[:, [2, 3]], Q2[:, [3, 0]]]), 1), axis=0); d = H[ed[:, 1]] - H[ed[:, 0]]; l2 = (d * d).sum(1) + 1e-4; nn = len(H); K = np.bincount(ed[:, 0], -2 * (d * NH[ed[:, 0]]).sum(1) / l2, nn) + np.bincount(ed[:, 1], 2 * (d * NH[ed[:, 1]]).sum(1) / l2, nn); dg = np.bincount(ed.ravel(), minlength=nn); K /= dg
    for _ in range(14): K = .5 * K + .5 * (np.bincount(ed[:, 0], K[ed[:, 1]], nn) + np.bincount(ed[:, 1], K[ed[:, 0]], nn)) / dg
    Pj = H[:n]; Nj = normales(Pj, Q)
    # épaisseur : rayons vers l'intérieur
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    T = BVHTree.FromPolygons(Pj.tolist(), [tuple(dict.fromkeys(q)) for q in Q.tolist()]); rg = np.random.default_rng(1); ep = np.zeros(n)
    for i in range(n):
        s = 0
        for _ in range(8): dd = -Nj[i] + rg.normal(0, .45, 3); dd /= np.linalg.norm(dd); r = T.ray_cast(Vector(Pj[i] - Nj[i] * .15), Vector(dd)); s += min(r[3] or 60, 60)
        ep[i] = s / 8
    np.savez(TR + 'etape.npz', P=Pj, N=Nj, Q=Q, mir=mir, H=H, NH=NH, G=G, K=K, quv=quv, ep=ep, zl=full(zl), ded=np.vstack([ded, ded[~mil]]), lo=full(lo), pli=full(plid), repos=P, zone=np.concatenate([zone, zone[~mil]]), k=full(k), t=full(np.array([i[2] for i in inf])), n1=n1, Q2=Q2, cote=cote,
             marge=mg, X=X[:, :3])
    return
def atlas(T, E):
    """Pour chaque texel : carreau et position (a, b) dedans."""
    q = E['quv']; m = len(q); S = np.full((T, T), -1, np.int32); AB = np.zeros((T, T, 2), np.float32); L = np.ptp(q * T, axis=1).max(1); niv = np.array([6, 12, 20, 32, 52, 90, 160]); b = np.searchsorted(niv, L * 1.7 + 2).clip(0, 6)
    bil = lambda C, a, b: C[:, 0] * ((1 - a) * (1 - b))[:, None] + C[:, 1] * (a * (1 - b))[:, None] + C[:, 2] * (a * b)[:, None] + C[:, 3] * ((1 - a) * b)[:, None]
    for k, r in enumerate(niv):
        i = np.where(b == k)[0]
        for ch in np.array_split(i, max(1, len(i) * r * r // 4000000 + 1)):
            if not len(ch): continue
            t = (np.arange(r) + .5) / r; A_, B_ = np.meshgrid(t, t, indexing='ij'); a = np.tile(A_.ravel(), len(ch)); bb = np.tile(B_.ravel(), len(ch)); f = np.repeat(ch, r * r); uv = bil(q[f] * T, a, bb); x = np.clip(uv[:, 0].astype(int), 0, T - 1); y = np.clip(uv[:, 1].astype(int), 0, T - 1); S[y, x] = f; AB[y, x, 0] = a; AB[y, x, 1] = bb
    y, x = np.where(S >= 0); f = S[y, x]; a, b = AB[y, x].T.astype(np.float64); C = q[f] * T; c = np.stack([x + .5, y + .5], -1)
    for _ in range(3):
        r = c - bil(C, a, b); da = (C[:, 1] - C[:, 0]) * (1 - b)[:, None] + (C[:, 2] - C[:, 3]) * b[:, None]; db = (C[:, 3] - C[:, 0]) * (1 - a)[:, None] + (C[:, 2] - C[:, 1]) * a[:, None]; det = da[:, 0] * db[:, 1] - da[:, 1] * db[:, 0]; det = np.where(np.abs(det) < 1e-9, 1e9, det); a = np.clip(a + (r[:, 0] * db[:, 1] - r[:, 1] * db[:, 0]) / det, -.15, 1.15); b = np.clip(b + (da[:, 0] * r[:, 1] - da[:, 1] * r[:, 0]) / det, -.15, 1.15)
    return y, x, f, a, b, bil
def dilater(I, M, n=24):
    I = I.copy(); M = M.copy()
    for _ in range(n):
        s = np.zeros_like(I); c = np.zeros(M.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): r = np.roll(M, (dy, dx), (0, 1)); s += np.roll(I, (dy, dx), (0, 1)) * r[..., None]; c += r
        k = ~M & (c > 0); I[k] = s[k] / c[k][:, None]; M |= k
    I[~M] = I[M].mean(0); return I
def ao_cycles(E, T=1024):
    import bpy, voir
    voir.raz(); X = E['H'] * .001; G = E['G']; q = E['quv']; m = len(q); Q2 = E['Q2']; B = np.stack([X[:, 0], -X[:, 2], X[:, 1]], -1); me = bpy.data.meshes.new('h'); t = np.arange(5) / 4
    fs = []; uv = []
    for i in range(4):
        for j in range(4):
            c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; fs.append(np.stack([G[:, a, b] for a, b in c], -1)); uv.append(np.stack([q[:, 0] * (1 - t[a]) * (1 - t[b]) + q[:, 1] * t[a] * (1 - t[b]) + q[:, 2] * t[a] * t[b] + q[:, 3] * (1 - t[a]) * t[b] for a, b in c], 1))
    fs = np.vstack(fs); uv = np.vstack(uv); me.from_pydata(B.tolist(), [], fs.tolist()); l = me.uv_layers.new(name='uv')
    if len(me.loops) == len(uv) * 4: l.data.foreach_set('uv', uv.reshape(-1))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(o)
    for s in (1, -1): c = gauchir(OEIL * (s, 1, 1)); bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=.0119, location=(c[0] * .001, -c[2] * .001, c[1] * .001))
    im = bpy.data.images.new('ao', T, T, float_buffer=True); mt = bpy.data.materials.new('m'); mt.use_nodes = True; nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; mt.node_tree.nodes.active = nd; me.materials.append(mt)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = .045; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; s.render.bake.margin = 6; bpy.ops.object.bake(type='AO'); a = np.empty(T * T * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(T, T, 4)[..., 0]
def flou(I, s):
    im = Image.fromarray(I.astype(np.float32)); from PIL import ImageFilter; r = int(3 * s) | 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); a = np.asarray(im); a = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, a); return np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 1, a)
def cuire(T=2048):
    t0 = time.time(); E = dict(np.load(TR + 'etape.npz')); y, x, f, a, b, bil = atlas(T, E); M = np.zeros((T, T), bool); M[y, x] = True; print('atlas', len(f) / T / T, time.time() - t0); Q = E['Q'].astype(int); G = E['G']; ac, bc = np.clip(a, 0, 1), np.clip(b, 0, 1)
    ia = np.minimum((ac * 4).astype(int), 3); ib = np.minimum((bc * 4).astype(int), 3); fa, fb = ac * 4 - ia, bc * 4 - ib; IX = np.stack([G[f, ia, ib], G[f, ia+1, ib], G[f, ia+1, ib+1], G[f, ia, ib+1]], -1); fin = lambda A_: bil(A_[IX].astype(np.float64), fa, fb); gro = lambda A_: bil((A_ if A_.ndim > 1 else A_[:, None])[Q[f]].astype(np.float64), ac, bc)
    P = fin(E['H']); Pr = fin(E['X']); NH = fin(E['NH']); NH /= np.linalg.norm(NH, axis=1, keepdims=True); K = fin(E['K'][:, None])[:, 0]; ep = gro(E['ep'])[:, 0]; zl = gro(E['zl'])[:, 0]; lo = gro(E['lo'])[:, 0]; pli = gro(E['pli'])[:, 0]; ded = gro(E['ded']); dd = np.where(ded[:, 0] > .5, 1, np.where(ded[:, 1] > .5, 2, np.where(ded[:, 2] > .5, 3, 0))); Pr = Pr.astype(np.float32)
    zl = np.clip(zl + .10 * bruit(Pr, 1.6, 50) * (zl > .02) * (zl < .98), 0, 1); po = poil(Pr); po *= 1 - lisse(68, 71, np.abs(Pr[:, 0])) * lisse(4, 12, Pr[:, 2]) * (Pr[:, 1] < 231) * (Pr[:, 2] < 40); po[dd > 0] = 0; Z = detail.zones(Pr, zl, lo, po); h = detail.relief(Pr, Z, np.where(Pr[:, 1] > 215, pli, 1e3), lo); h = h * (dd == 0) * (1 - .6 * lisse(1.2, .2, lo)); print('relief', time.time() - t0)
    D = np.zeros((T, T, 1), np.float32); D[y, x, 0] = h; D = dilater(D, M, 3)[..., 0]; Du = (np.roll(D, -1, 1) - np.roll(D, 1, 1))[y, x] * T / 2; Dv = (np.roll(D, -1, 0) - np.roll(D, 1, 0))[y, x] * T / 2
    # repère de three (getTangentFrame) : arêtes du triangle, normale interpolée
    q = E['quv'][f]; Pj, Nj = E['P'], E['N']; uv = np.stack([(x + .5) / T, (y + .5) / T], -1); cr = lambda u, v: u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; w = cr(q[:, 2] - q[:, 0], uv - q[:, 0]) ; w1 = cr(q[:, 2] - q[:, 0], q[:, 1] - q[:, 0]); un = (w * w1) >= 0; j1 = np.where(un, 1, 2); j2 = np.where(un, 2, 3); R = np.arange(len(f)); e1 = q[R, j1] - q[:, 0]; e2 = q[R, j2] - q[:, 0]; dt = cr(e1, e2); dt = np.where(np.abs(dt) < 1e-12, 1e-12, dt); d = uv - q[:, 0]; l1 = cr(d, e2) / dt; l2 = cr(e1, d) / dt; Qf = Q[f]; v0, v1, v2 = Qf[:, 0], Qf[R, j1], Qf[R, j2]
    N = Nj[v0] * (1 - l1 - l2)[:, None] + Nj[v1] * l1[:, None] + Nj[v2] * l2[:, None]; N /= np.linalg.norm(N, axis=1, keepdims=True); E1, E2 = Pj[v1] - Pj[v0], Pj[v2] - Pj[v0]; Tq = np.cross(E2, N) * e1[:, :1] + np.cross(N, E1) * e2[:, :1]; Bq = np.cross(E2, N) * e1[:, 1:] + np.cross(N, E1) * e2[:, 1:]; det = (np.cross(E1, E2) * N).sum(1, keepdims=True); det = np.where(np.abs(det) < 1e-9, 1e-9, det); gu, gv = Tq / det, Bq / det; sc_ = 1 / np.sqrt(np.maximum((Tq ** 2).sum(1), (Bq ** 2).sum(1)) + 1e-20)[:, None]; sg = np.sign(det); Tq, Bq = Tq * sc_ * sg, Bq * sc_ * sg
    W = NH - gu * Du[:, None] - gv * Dv[:, None]; W /= np.linalg.norm(W, axis=1, keepdims=True); A3 = np.stack([Tq, Bq, N], -1); dA = np.linalg.det(A3); mv = np.zeros_like(W); g = np.abs(dA) > 1e-3; mv[g] = np.linalg.solve(A3[g], W[g][..., None])[..., 0]; mv[~g] = (0, 0, 1); mv[mv[:, 2] < .05] = (0, 0, 1); mv /= np.linalg.norm(mv, axis=1, keepdims=True); I = np.zeros((T, T, 3), np.float32); I[y, x] = mv; I = dilater(I, M); I /= np.linalg.norm(I, axis=2, keepdims=True) + 1e-9; Image.fromarray((I * 127.5 + 127.5).round().astype(np.uint8)).save(SORT + 'peau_n.webp', quality=88, method=6); print('normales', time.time() - t0)
    c, r = detail.couleur(Pr, Z, h, np.where(dd == 0, lo, 9), dd); I = np.zeros((T, T, 3), np.float32); I[y, x] = c; I = dilater(I, M); np.save(TR + 'couleur.npy', I[::2, ::2]); Image.fromarray((I * 255).round().astype(np.uint8)).save(SORT + 'peau_c.webp', quality=88, method=6)
    U = T // 2; ao = ao_cycles(E, U); S4 = np.zeros((T, T, 4), np.float32); S4[y, x, 1] = r; S4[y, x, 2] = np.clip(np.maximum(K, 0) / .16, 0, 1) ** .7; S4[y, x, 3] = np.exp(-ep / 7.); S4 = dilater(S4, M); S2 = S4.reshape(U, 2, U, 2, 4).mean((1, 3)); S2[..., 0] = np.clip(ao, 0, 1); cav = np.zeros((T, T, 1), np.float32); cav[y, x, 0] = np.clip(1 + h * 1.0, .6, 1) * np.where(dd == 1, .32, 1); cav = dilater(cav, M).reshape(U, 2, U, 2).mean((1, 3)); S2[..., 0] *= cav; Image.fromarray((np.clip(S2, 0, 1) * 255).round().astype(np.uint8)).save(SORT + 'peau_s.webp', quality=86, method=6, exact=True); print('fin', time.time() - t0)
if __name__ == '__main__':
    if 'peau' not in sys.argv: etape(); print('étape')
    cuire(next((int(a) for a in sys.argv[1:] if a.isdigit()), 2048))
