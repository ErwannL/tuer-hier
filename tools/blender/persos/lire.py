"""Lecture et écriture des personnages cuits (public/assets/actors/*.bin), rendu de contrôle Cycles."""
import json, struct, os, sys, numpy as np
RAC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/assets/actors/')
def lire(n):
    b = open(RAC + n + '.bin', 'rb').read(); l = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + l]); o = 4 + l; nv = h['nv']; r = {}
    for k, t, c, s in (('q', '<u2', 4, 8), ('nor', '<i2', 4, 8), ('uv', '<u2', 2, 4), ('si', 'u1', 4, 4), ('sw', 'u1', 4, 4)): r[k] = np.frombuffer(b, t, nv * c, o).reshape(-1, c); o += nv * s
    B = np.array(h['box']); r['P'] = B[:3] + r['q'][:, :3] / 65535 * (B[3:] - B[:3]); r['N'] = r['nor'][:, :3] / 32767; r['uv'] = r['uv'] / 65535; r['lods'] = []
    for c in h['lods']: r['lods'].append(np.frombuffer(b, '<u2', c, o).reshape(-1, 3)); o += c * 2
    r['h'] = h; return r
def ecrire(n, r):
    h = dict(r['h']); P = r['P']; lo, hi = P.min(0), P.max(0); h['nv'] = len(P); h['box'] = [*map(float, lo), *map(float, hi)]; h['lods'] = [int(l.size) for l in r['lods']]; q = np.zeros((len(P), 4), '<u2'); q[:, :3] = np.round((P - lo) / (hi - lo) * 65535); nor = np.zeros((len(P), 4), '<i2'); nor[:, :3] = np.round(r['N'] * 32767); j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-(4 + len(j)) % 4)
    open(RAC + n + '.bin', 'wb').write(struct.pack('<I', len(j)) + j + q.tobytes() + nor.tobytes() + np.round(np.clip(r['uv'], 0, 1) * 65535).astype('<u2').tobytes() + r['si'].astype('u1').tobytes() + r['sw'].astype('u1').tobytes() + b''.join(l.astype('<u2').tobytes() for l in r['lods']))
