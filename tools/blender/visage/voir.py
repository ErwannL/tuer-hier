"""Contrôle dans Cycles : argile ou matière, plusieurs vues dans une planche. voir.planche(objets, sortie, vues)."""
import bpy, numpy as np, math, os
from mathutils import Vector
def raz(): bpy.ops.wm.read_factory_settings(use_empty=True)
def maillage(nom, P, Q, lisse=True):
    P = np.asarray(P, float) * .001; B = np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1); m = bpy.data.meshes.new(nom); m.from_pydata(B.tolist(), [], [tuple(int(i) for i in dict.fromkeys(q)) for q in np.asarray(Q)]); m.validate(); m.update(); o = bpy.data.objects.new(nom, m); bpy.context.scene.collection.objects.link(o)
    if lisse: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    return o
def argile(c=(.62, .52, .46), r=.55, ss=.0):
    m = bpy.data.materials.new('argile'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Subsurface Weight'].default_value = ss; b.inputs['Subsurface Scale'].default_value = .004; b.inputs['Subsurface Radius'].default_value = (1, .4, .2); return m
def lampe(p, cible, e, t=.5, c=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = t; l.color = c; o = bpy.data.objects.new('l', l); o.location = p; o.rotation_euler = (Vector(cible) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def lumieres(): 
    lampe((-.9, 1.3, .75), (0, 0, .2), 26, .45, (1, .95, .88)); lampe((1.3, .8, .2), (0, 0, .2), 5, .9, (.8, .9, 1)); lampe((.7, -1.1, .7), (0, 0, .2), 22, .4, (.85, .92, 1))
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .11, .12, 1)
VUES = {'face': (0, 0, (0, .195), 1.5, 60), 'profil': (90, 0, (0, .19), 1.5, 60), 'tq': (38, 4, (0, .195), 1.5, 60), 'oeil': (12, 0, (.03, .218), 1, 60), 'oeild': (62, 5, (.03, .216), 1, 60), 'bouche': (20, 0, (0, .16), 1, 60), 'nez': (30, -28, (0, .182), 1, 60), 'oreille': (100, 5, (.0, .202), 1, 60), 'oreillef': (4, 0, (.0, .202), 1, 60), 'oreiller': (170, 0, (.0, .202), 1, 60), 'dessous': (30, -25, (0, .16), 1.5, 60), 'crane': (150, 60, (0, .30), 1.2, 60), 'dos': (150, 5, (0, .19), 1.5, 60)}
CHAMP = {'oeil': .06, 'oeild': .06, 'bouche': .09, 'nez': .08, 'oreille': .09, 'oreillef': .09, 'oreiller': .09, 'crane': .16}
def planche(sortie, vues, w=360, h=470, ech=20):
    from PIL import Image
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = ech; s.cycles.use_denoising = True; s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.resolution_x = w; s.render.resolution_y = h; s.view_settings.view_transform = 'AgX'; s.render.image_settings.file_format = 'PNG'; s.cycles.max_bounces = 4
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; c.clip_start = .01; ims = []
    for v in vues:
        az, el, (x, y), d, f = VUES[v]; a, e = math.radians(az), math.radians(el); T = Vector((x if v in ('oeil', 'oeild') else (.0 if v[:5] != 'oreil' else .075), .06 if v in ('oeil','oeild','bouche','nez') else (-.02 if v == 'oreille' else -.01), y)); D = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))); T = Vector((0, 0, y)) if v[0] == 'p' and y > .5 else T; o.location = T + D * d; o.rotation_euler = (-D).to_track_quat('-Z', 'Y').to_euler(); c.lens = 36 * d / CHAMP.get(v, .31); s.render.filepath = f'/tmp/p/_{v}.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open(s.render.filepath).convert('RGB'))
    P = Image.new('RGB', (w * len(ims), h)); [P.paste(i, (k * w, 0)) for k, i in enumerate(ims)]; P.save(sortie, quality=90)
