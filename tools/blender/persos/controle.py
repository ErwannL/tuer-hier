"""voir.py perso vue,vue : contrôle Cycles d'un personnage du jeu avec ses textures."""
import bpy, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(1, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../visage'))
import numpy as np, math; from PIL import Image; import lire as L; import voir as V
def objet(n):
    r = L.lire(n); P = r['P']; I = r['lods'][0]; o = V.maillage(n, P * 1000, I); m = o.data; uv = m.uv_layers.new(name='uv'); vi = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', vi); uv.data.foreach_set('uv', r['uv'][vi].ravel()); m.normals_split_custom_set_from_vertices(np.stack([r['N'][:, 0], -r['N'][:, 2], r['N'][:, 1]], -1).tolist())
    mt = V.argile(); nt = mt.node_tree; b = nt.nodes['Principled BSDF']; u = nt.nodes.new('ShaderNodeUVMap')
    def im(s, cs): f = f'/tmp/p/{n}{s}.png'; Image.open(L.RAC + n + s + '.webp').convert('RGB').transpose(Image.FLIP_TOP_BOTTOM).save(f); t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f); t.image.colorspace_settings.name = cs; nt.links.new(u.outputs[0], t.inputs[0]); return t.outputs[0]
    nt.links.new(im('_c', 'sRGB'), b.inputs['Base Color']); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(im('_orm', 'Non-Color'), sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(im('_n', 'Non-Color'), nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal']); m.materials.append(mt); return o
if __name__ == '__main__':
    V.raz()
    for n in sys.argv[1].split('+'): objet(n)
    V.lampe((-2, 3, 3), (0, 0, 1), 260, .8, (1, .95, .88)); V.lampe((3, 1.5, 1.5), (0, 0, 1), 60, 1.5); V.lampe((1.5, -3, 2.5), (0, 0, 1), 200, .8, (.85, .92, 1)); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.2, .21, .23, 1)
    V.VUES.update(pface=(0, 2, (0, .93), 6, 60), pdos=(150, 5, (0, .93), 6, 60), pq=(35, 5, (0, .93), 6, 60), pbuste=(25, 5, (0, 1.4), 3, 60), ptete=(20, 5, (0, 1.66), 2, 60), pmain=(80, 5, (0, 1.0), 2, 60)); V.CHAMP.update(pface=2.0, pdos=2.0, pq=2.0, pbuste=.85, ptete=.42, pmain=.7); V.planche('/tmp/p/perso.jpg', sys.argv[2].split(','), 420, 620, 24)
