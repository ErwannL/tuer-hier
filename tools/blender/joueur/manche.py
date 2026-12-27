# Vrais plis de la manche : un tube de toile, plus long que le bras, tassé et tordu par la simulation, puis relu en hauteur radiale.
# /home/claude/bl/bin/python tools/blender/joueur/manche.py -> public/assets/player/manche.bin (Uint8, TOURS × RANGS, hauteur au-dessus du bras : 0..HAUT mm)
import bpy, math, numpy as np, sys, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
TOURS, RANGS, HAUT, L = 96, 168, 26., 470.   # repris dans hands.js
U = .01  # 1 unité = 100 mm
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
bras = lambda s: 27 + 13 * sm(.05, .42, s / L) + 7 * s / L      # rayon du bras, mm
toile = lambda s: 34 + 15 * sm(.03, .42, s / L) + 8 * s / L     # rayon du tissu au repos
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.frame_end = 70
def tube(nom, rayon, n, m, z0, z1):
    v = [(math.cos(j / n * math.tau) * rayon(s) * U, math.sin(j / n * math.tau) * rayon(s) * U * .95, (z0 + (z1 - z0) * i / m) * U) for i in range(m + 1) for s in [L * i / m] for j in range(n)]
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m) for j in range(n)]
    me = bpy.data.meshes.new(nom); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o
B = tube('bras', bras, 40, 60, -60, L + 60); B.modifiers.new('c', 'COLLISION'); B.collision.thickness_outer = .02; B.collision.cloth_friction = 12
N, M, LONG = 72, 128, 1.30; T = tube('toile', toile, N, M, -L * (LONG - 1) * .5, L * (1 + (LONG - 1) * .5))
rng = np.random.default_rng(12)
for v in T.data.vertices: v.co.x += rng.normal() * .0015; v.co.y += rng.normal() * .0015
g = T.vertex_groups.new(name='tenu'); fixe = [i * N + j for i in (0, 1, 2, M - 1, M) for j in range(N)]; g.add(fixe, 1, 'REPLACE')
T.shape_key_add(name='repos'); k = T.shape_key_add(name='tasse')
for i in range(M + 1):
    s = L * i / M; a = .42 * (i / M - .5)  # légère torsion : plis en biais
    for j in range(N): c = T.data.vertices[i * N + j].co; q = k.data[i * N + j].co; q.x = c.x * math.cos(a) - c.y * math.sin(a); q.y = c.x * math.sin(a) + c.y * math.cos(a); q.z = s * U
k.value = 0; k.keyframe_insert('value', frame=1); k.value = 1; k.keyframe_insert('value', frame=48)
m = T.modifiers.new('cl', 'CLOTH'); s = m.settings; s.quality = 5; s.mass = .4; s.tension_stiffness = s.compression_stiffness = 28; s.shear_stiffness = 12; s.bending_stiffness = 22; s.tension_damping = s.compression_damping = 14; s.bending_damping = 6; s.air_damping = 3; s.vertex_group_mass = 'tenu'; s.pin_stiffness = 1
s.effector_weights.gravity = .35; sc.gravity = (0, -9.8, 0); c = m.collision_settings; c.collision_quality = 2; c.distance_min = .015; c.use_self_collision = True; c.self_distance_min = .02; m.point_cache.frame_end = 70
for f in range(1, 71): sc.frame_set(f); (f % 10 == 0) and print('image', f, flush=True)
dg = bpy.context.evaluated_depsgraph_get(); e = T.evaluated_get(dg).to_mesh(); V = [v.co.copy() for v in e.vertices]; bvh = BVHTree.FromPolygons(V, [tuple(p.vertices) for p in e.polygons])
H = np.zeros((RANGS, TOURS)); 
for i in range(RANGS):
    z = L * i / (RANGS - 1)
    for j in range(TOURS):
        t = j / TOURS * math.tau; d = Vector((math.cos(t), math.sin(t), 0)); h = bvh.ray_cast(d * 1.6 + Vector((0, 0, min(L - 2, max(2, z)) * U)), -d); H[i, j] = (h[3] and (1.6 - h[3]) / U or np.nan) - bras(z) if h[0] is not None else np.nan
print('hauteurs', np.nanmin(H), np.nanmean(H), np.nanmax(H), 'trous', np.isnan(H).sum()); H = np.where(np.isnan(H), np.nanmean(H), H)
# la simulation plisse surtout côté coude : on ne garde que cette zone, étirée sur toute la manche, et on lisse la trame des triangles
q = np.linspace(118 / L, 458 / L, RANGS) * (RANGS - 1); i = q.astype(int); f = (q - i)[:, None]; H = H[i] * (1 - f) + H[np.minimum(i + 1, RANGS - 1)] * f
for _ in range(2): H = (np.roll(H, 1, 1) + 2 * H + np.roll(H, -1, 1)) / 4; H[1:-1] = (H[:-2] + 2 * H[1:-1] + H[2:]) / 4
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/assets/player/manche.bin'); np.clip(H / HAUT * 255, 0, 255).round().astype(np.uint8).tofile(D)
from PIL import Image
a = np.clip(H / HAUT, 0, 1); gy, gx = np.gradient(H); o = np.clip(.5 + gx * .25 - gy * .25, 0, 1); Image.fromarray((np.hstack([a, o]) * 255).astype(np.uint8)).resize((TOURS * 8, RANGS * 5)).save('/tmp/manche.png')
