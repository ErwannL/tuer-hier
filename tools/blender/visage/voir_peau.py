"""Contrôle Cycles de la peau cuite, des yeux et des poils : voir_peau.py vues [nu] [forme=val,...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, voir; from cuire import *; import poils as PO, formes
vues = sys.argv[1] if len(sys.argv) > 1 else 'face,tq'; E = dict(np.load(TR + 'etape.npz')); P = E['P'].copy(); D, noms, w, rl, te = formes.formes(E)
for a in sys.argv[2:]:
    if '=' in a:
        for q in a.split(','): k, v = q.split('='); P = P + D[k] * float(v)
rl = np.where(rl > 0, np.minimum(rl, 15.2), 0); 
for s in (1, -1): c = gauchir(OEIL * (s, 1, 1)); i = np.where((rl > 0) & (P[:, 0] * s > 0))[0]; d = P[i] - c; l = np.linalg.norm(d, axis=1); P[i] = c + d * np.maximum(1, rl[i] / l)[:, None]
voir.raz(); o = voir.maillage('v', P, E['Q']); m = o.data; Q = E['Q'].astype(int); uv = m.uv_layers.new(name='uv'); U = []
for i, q in enumerate(Q): U += [E['quv'][i, list(q).index(v)] for v in dict.fromkeys(q)]
uv.data.foreach_set('uv', np.array(U).ravel()); mt = voir.argile(); nt = mt.node_tree; b = nt.nodes['Principled BSDF']; o.data.materials.append(mt); o.modifiers.new('s', 'SUBSURF').render_levels = 1
def im(f, cs): n = nt.nodes.new('ShaderNodeTexImage'); I = Image.open(SORT + f + '.webp'); I = I.convert('RGB').transpose(Image.FLIP_TOP_BOTTOM); I.save(TR + f + '.png'); n.image = bpy.data.images.load(TR + f + '.png'); n.image.colorspace_settings.name = cs; fl = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeUVMap'); nt.links.new(tc.outputs[0], fl.inputs[0]); nt.links.new(fl.outputs[0], n.inputs[0]); return n
# image retournée puis lue avec v montant : v du jeu = v de Blender
nt.links.new(im('peau_c', 'sRGB').outputs[0], b.inputs['Base Color']); s = im('peau_s', 'Non-Color'); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(s.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(im('peau_n', 'Non-Color').outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal']); b.inputs['Subsurface Weight'].default_value = 1; b.inputs['Subsurface Scale'].default_value = .0035; b.inputs['Subsurface Radius'].default_value = (1, .35, .18); b.inputs['Specular IOR Level'].default_value = .4
for s in (1, -1):
    c = gauchir(OEIL * (s, 1, 1)); C = (c[0] * .001, -c[2] * .001, c[1] * .001)
    for r, dy, col, ro in ((.012, 0, (.75, .70, .66), .08), (.0060, .0066, (.10, .13, .14), .05), (.0021, .0108, (0, 0, 0), .05)): bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r, location=(C[0], C[1] + dy, C[2])); q = bpy.context.object; q.data.materials.append(voir.argile(col, ro)); bpy.ops.object.shade_smooth()
if 'nu' not in sys.argv:
    for S in PO.poils(E):
        n = len(S['l']); t = np.linspace(0, 1, 5)[None, :, None]; X = (S['p'][:, None] + (S['d'][:, None] * t + S['c'][:, None] * t * t) * S['l'][:, None, None]) * .001; X = np.stack([X[..., 0], -X[..., 2], X[..., 1]], -1)
        for gr in (0, 1):
            k = (S['g'] > .45) == gr
            if not k.any(): continue
            h = bpy.data.hair_curves.new('h'); h.add_curves([5] * int(k.sum())); h.attributes['position'].data.foreach_set('vector', X[k].reshape(-1).astype(np.float32)); a = h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', (np.repeat(S['w'][k], 5) * .0005 * np.tile([1, .95, .85, .6, .15], int(k.sum()))).astype(np.float32)); ob = bpy.data.objects.new('h', h); bpy.context.scene.collection.objects.link(ob); mh = bpy.data.materials.new('h'); mh.use_nodes = True; nn = mh.node_tree; bs = nn.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (.42, .40, .37, 1) if gr else (.028, .020, .015, 1); bs.inputs['Roughness'].default_value = .35; h.materials.append(mh)
voir.lumieres(); bpy.context.scene.cycles.caustics_reflective = False; voir.planche('/tmp/p/peau.jpg', vues.split(','), 440, 560, 40)
