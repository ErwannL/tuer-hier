"""Vue directe des volumes (sans maillage) : sonde.py x y taille azimut élévation"""
import sys; from volumes import *; from PIL import Image
cx, cy, t, az, el = map(float, sys.argv[1:6]); n = 300; u, v = np.meshgrid(np.linspace(-t/2, t/2, n), np.linspace(t/2, -t/2, n)); a, e = np.radians([az, el]); D = A(-np.sin(a)*np.cos(e), -np.sin(e), np.cos(a)*np.cos(e)); X = A(-np.cos(a), 0, -np.sin(a)) ; Y = np.cross(X, D); Y *= np.sign(Y[1]); c = A(cx, cy, -80)
o = (c - D * 330 + u[..., None] * X + v[..., None] * Y).reshape(-1, 3); s = np.zeros(len(o))
for _ in range(110): s += np.clip(champ(o + D * s[:, None]), -3, 30) * .8
p = o + D * s[:, None]; N = normale(p); L = A(.5, .7, -.6); L /= np.linalg.norm(L); f = (N @ L).clip(0, 1) * .8 + .2 * (N @ -D).clip(0, 1); Image.fromarray((f.reshape(n, n) * 255).astype(np.uint8)).save('/tmp/p/sonde.png')
