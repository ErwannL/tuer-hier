import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, voir, forme, bpy; from volumes import *
t = time.time(); F = forme.construire(); P, Q, m = forme.symetrie(F); print(len(P), len(Q), 't', time.time() - t)
np.savez('/tmp/p/forme.npz', P=P, Q=Q)
voir.raz(); o = voir.maillage('v', P, Q); o.modifiers.new('s', 'SUBSURF').render_levels = 1; o.data.materials.append(voir.argile())
for s in (1, -1): bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=.012, location=(OEIL[0] * s * .001, -OEIL[2] * .001, OEIL[1] * .001)); b = bpy.context.object; b.data.materials.append(voir.argile((.8, .8, .8), .2)); bpy.ops.object.shade_smooth()
if 'fil' in sys.argv: f = voir.maillage('f', P, Q); w = f.modifiers.new('w', 'WIREFRAME'); w.thickness = .0004; w.offset = 1; f.data.materials.append(voir.argile((.02, .02, .05)))
voir.lumieres(); voir.planche('/tmp/p/forme.jpg', next((a for a in sys.argv[1:] if a != 'fil'), 'face,tq,profil').split(',')); print('t', time.time() - t)
