// Écrit un personnage : niveaux de détail puis flux serrés (écarts d'un sommet au suivant, octets forts et faibles séparés : le paquet se comprime deux fois mieux).
// Lu par src/actors/asset.js (format v 2). fib : coordonnées de tissage en mètres, droit fil le long du corps, même échelle partout.
import { writeFileSync } from 'node:fs'; import { decimate } from './mesh.mjs';
export function ecrire(fichier, { pos, nor, uv, fib, si, sw, T }, parts, entete, log) {
  const n = pos.length / 3; if (n > 65535) throw Error('trop de sommets : ' + n);
  // décimation de tout le personnage à la fois : sommets soudés, îlots de l'atlas gardés
  const map = new Map(), W = new Int32Array(n), P = []; for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(a => Math.round(pos[i * 3 + a] * 2e5)).join(); let w = map.get(k); if (w === undefined) { w = P.length / 3; map.set(k, w); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); } W[i] = w; }
  const up = Int32Array.from({ length: n }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let t = 0; t < T.length; t += 3) { up[find(T[t])] = find(T[t + 1]); up[find(T[t + 1])] = find(T[t + 2]); }
  const back = new Map(), WT = [], ch = []; for (let i = 0; i < n; i++) back.set(W[i] * 65536 + find(i), i); for (let t = 0; t < T.length; t += 3) { const a = W[T[t]], c = W[T[t + 1]], d = W[T[t + 2]]; if (a === c || c === d || a === d) continue; WT.push(a, c, d); ch.push(find(T[t])); }
  const L = [Uint16Array.from(T)]; for (const r of parts) { const D = decimate({ P: Float64Array.from(P), T: Int32Array.from(WT) }, r, ch); L.push(Uint16Array.from(D.T, (v, i) => { const q = back.get(v * 65536 + D.charts[i / 3 | 0]); if (q === undefined) throw Error('sommet perdu'); return q; })); }
  // sommets dans l'ordre de première lecture
  const neuf = new Int32Array(n).fill(-1), ordre = []; for (const l of L) for (const v of l) if (neuf[v] < 0) { neuf[v] = ordre.length; ordre.push(v); } const N = ordre.length, out = [];
  const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const v of ordre) for (let k = 0; k < 3; k++) { B[k] = Math.min(B[k], pos[v * 3 + k]); B[k + 3] = Math.max(B[k + 3], pos[v * 3 + k]); }
  const voie = f => { const a = Buffer.alloc(N), b = Buffer.alloc(N); let q = 0; for (let i = 0; i < N; i++) { const v = f(ordre[i]) & 65535; let d = (v - q) & 65535; q = v; if (d > 32767) d -= 65536; d = (d < 0 ? -d * 2 - 1 : d * 2) & 65535; a[i] = d & 255; b[i] = d >> 8; } out.push(a, b); }, octets = f => out.push(Buffer.from(ordre.map(f)));
  for (let k = 0; k < 3; k++) voie(v => Math.round((pos[v * 3 + k] - B[k]) / (B[k + 3] - B[k]) * 16383));
  const oct = v => { let [x, y, z] = [nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]]; const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; return [x, y].map(a => Math.round((a * .5 + .5) * 2047)); }; voie(v => oct(v)[0]); voie(v => oct(v)[1]);
  for (let k = 0; k < 2; k++) voie(v => Math.round(Math.max(0, Math.min(1, uv[v * 2 + k])) * 16383)); for (let k = 0; k < 2; k++) voie(v => Math.round(fib[v * 2 + k] * 1e4)); for (let k = 0; k < 4; k++) octets(v => si[v * 4 + k]); for (let k = 0; k < 4; k++) octets(v => sw[v * 4 + k]);
  let haut = 0; for (const l of L) { const a = Buffer.alloc(l.length), b = Buffer.alloc(l.length); l.forEach((v0, i) => { const v = neuf[v0], d = haut - v; if (v === haut) haut++; a[i] = d & 255; b[i] = d >> 8; }); out.push(a, b); }
  let head = Buffer.from(JSON.stringify({ v: 2, nv: N, box: B, lods: L.map(a => a.length), ...entete })); head = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]); const hl = Buffer.alloc(4); hl.writeUInt32LE(head.length); writeFileSync(fichier, Buffer.concat([hl, head, ...out])); log('fini', N, 'sommets, tri', L.map(a => a.length / 3).join(' / '));
}
