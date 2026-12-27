// Audit des obstacles : tout ce qu'un engin peut heurter et qui ne cède pas encore, rangé par ligne du niveau qui le pose.
//   node dev/level/obstacles.mjs [époque = soir] [lignes = 80]      Une pièce : triangles de collision reliés, au pied du sol, à portée d'un engin, de taille « objet ».
import * as THREE from 'three'; import { Kit } from '../../src/level/builder.js';
const [era = 'soir', lignes = 80] = process.argv.slice(2), src = [], noms = [], ids = new Map(); const P = Kit.prototype, f0 = P.ctri; Error.stackTraceLimit = 30;
P.ctri = function (s, a, b, c) { if (!this.brisable) { const L = this.srcs ??= new Map(), n = new Error().stack.split('\n').slice(2).filter(l => /\/src\/(level|sites)\//.test(l) && !/builder\.js/.test(l)).map(l => l.match(/(?:at (\S+) )?.*?([\w-]+)\.js:(\d+):(\d+)/)).filter(Boolean).slice(0, 3).map(m => `${m[2]}:${m[3]}:${m[4]}${m[1] && !/anonymous|Object|Array|file/.test(m[1]) ? '(' + m[1] + ')' : ''}`).join(' < '); let i = ids.get(n); if (i === undefined) { ids.set(n, i = noms.push(n) - 1); } let l = L.get(s); if (!l) L.set(s, l = []); l.push(i); } return f0.call(this, s, a, b, c); };
const { world } = await import('./chemin.mjs'), W = world(era), k = W.k, V = (x, y, z) => new THREE.Vector3(x, y, z), R = new Map(); let nb = 0;
// Là où un engin roule : on part des engins garés, de 2 m en 2 m, sans mur à hauteur de pare-brise ; il franchit un trottoir, saute 3 m, et traverse ce qui cède.
const PAS = 2, vu = new Map(), file = [], cle = (i, j) => i * 2048 + j, { VEHICULES, siteDe, ERAS } = await import('../../src/world/layout.js');
{ const met = (i, j, y) => { const q = cle(i, j), L = vu.get(q); if (L) { if (L.some(v => Math.abs(v - y) < 1.2)) return; L.push(y); } else vu.set(q, [y]); file.push(i, j, y); };
  for (const [x, y, z] of VEHICULES.filter(v => v.site === siteDe(era).id && (!v.eras || v.eras.includes(era))).map(v => v.pos)) { const i = Math.round(x / PAS), j = Math.round(z / PAS), h = W.ground(i * PAS, j * PAS, y + 2, 6); if (h !== null) met(i, j, h); }
  while (file.length) { const y = file.pop(), j = file.pop(), i = file.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = (i + a) * PAS, Z = (j + b) * PAS; if (Math.abs(X) > W.lim || Math.abs(Z) > W.lim) continue; const h = W.ground(X, Z, y + 1.5, 4.6); if (h === null || h - y > 1.1) continue; if (!W.clear(V(i * PAS, y + 1.6, j * PAS), V(X, Math.max(h, y) + 1.6, Z)) || W.hit(V(X, h + .1, Z), V(0, 1, 0), 1.9)) continue; met(i + a, j + b, h); } } }
const roulable = (x, z, y0, y1) => { for (let i = Math.floor(x / PAS); i <= Math.ceil(x / PAS); i++) for (let j = Math.floor(z / PAS); j <= Math.ceil(z / PAS); j++) if (vu.get(cle(i, j))?.some(y => y > y0 - .9 && y < y1 - .25)) return true; return false; };
for (const [surf, B] of k.coll) {
  const p = B.a, nt = B.n / 9, up = Int32Array.from({ length: nt }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, vus = new Map(), S = k.srcs.get(surf);
  for (let t = 0; t < nt; t++) for (let v = 0; v < 3; v++) { const j = t * 9 + v * 3, q = `${Math.round(p[j] * 100)},${Math.round(p[j + 1] * 100)},${Math.round(p[j + 2] * 100)}`, z = vus.get(q); if (z === undefined) vus.set(q, t); else up[top(t)] = top(z); }
  const G = new Map(); for (let t = 0; t < nt; t++) { const r = top(t); let g = G.get(r); if (!g) G.set(r, g = { s: S[t], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }); for (let i = 0; i < 9; i++) { const v = p[t * 9 + i], a = i % 3; if (v < g.b[a]) g.b[a] = v; if (v > g.b[a + 3]) g.b[a + 3] = v; } }
  for (const { s, b } of G.values()) {
    const sx = b[3] - b[0], sy = b[4] - b[1], sz = b[5] - b[2], x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2, mi = Math.min(sx, sz), ma = Math.max(sx, sz); if (sy < .3 || mi > 4.5 && ma > 4.5 || ma > 40 || Math.hypot(x, z) > W.lim * 1.4) continue;
    let ok = false; for (let i = 0; i < 16 && !ok; i++) { const a = i * Math.PI / 8; ok = roulable(x + Math.sin(a) * (sx / 2 + 1.2), z + Math.cos(a) * (sz / 2 + 1.2), b[1], b[4]); }
    if (!ok) continue; nb++; const n = noms[s], e = R.get(n) ?? R.set(n, { n: 0, L: [] }).get(n); e.n++; e.L.push([x, b[1], z, sx, sy, sz, surf]);
  }
}
console.log(`${era} : ${vu.size * PAS * PAS} m² roulables, ${nb} pièces fixes à portée, ${R.size} origines ; ${k.cassables.length} objets qui cèdent`);
for (const [n, e] of [...R].sort((a, b) => b[1].n - a[1].n).slice(0, +lignes)) { const [x, y, z, a, b, c, s] = e.L[e.L.length >> 1]; console.log(`${String(e.n).padStart(4)}  ${n}  |  ${s} ${a.toFixed(1)}×${b.toFixed(1)}×${c.toFixed(1)} en ${x.toFixed(0)} ${y.toFixed(1)} ${z.toFixed(0)}`); }
