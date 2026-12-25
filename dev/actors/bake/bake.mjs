// Cuisson d'un personnage : node bake.mjs <nom> [taille=2048] [échelleRes=1]  -> public/assets/actors/<nom>.bin + _c/_n/_orm.webp
import { writeFileSync, mkdirSync, unlinkSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { V, sm, clamp } from './sdf.mjs'; import { surfaceNets, decimate, chart, pack } from './mesh.mjs';
const [name, size = 2048, rk = 1] = process.argv.slice(2), S = +size, RK = +rk, OUT = fileURLToPath(new URL('../../../public/assets/actors/', import.meta.url)); mkdirSync(OUT, { recursive: true });
const def = await (await import(`./${name}.mjs`)).default, T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', ...a);
const parts = def.parts;
for (const p of parts) {
  const hi = p.lo || surfaceNets(p.model, p.res * RK); let lo = p.lo || decimate(hi, p.tris);
  // orientation
  let s = 0; for (let t = 0; t < lo.T.length; t += 30) { const a = lo.T[t] * 3, b = lo.T[t + 1] * 3, c = lo.T[t + 2] * 3, P = lo.P, n = V.cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]); s += V.dot(n, p.model.grad(P[a], P[a + 1], P[a + 2])); } if (s < 0) for (let t = 0; t < lo.T.length; t += 3) [lo.T[t], lo.T[t + 1]] = [lo.T[t + 1], lo.T[t]];
  // triangles noyés dans une autre pièce : inutiles
  const oth = p.flex === 2 ? [] : parts.filter(q => q !== p && !q.flex && (q.group || 0) === (p.group || 0) && !p.keepHidden), P = lo.P, keep = [];
  const deep = (x, y, z, m) => oth.some(q => q.model.eval(x, y, z) < -m || (q.mirror && q.model.eval(-x, y, z) < -m));
  for (let t = 0; t < lo.T.length; t += 3) { let h = 0; for (let k = 0; k < 3; k++) { const a = lo.T[t + k] * 3; if (deep(P[a], P[a + 1], P[a + 2], p.hide ?? 0.004)) h++; } if (h < 3) keep.push(lo.T[t], lo.T[t + 1], lo.T[t + 2]); }
  lo.T = Int32Array.from(keep); p.lo = lo; p.ch = chart(lo, p.cos ?? 0.42); log(p.name, 'haute', hi.T.length / 3, 'basse', lo.T.length / 3, 'îlots', p.ch.list.length);
}
// normales lissées
for (const p of parts) { const { P, T } = p.lo, N = p.N = new Float64Array(P.length); for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, n = V.cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]); for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v + k] += n[k]; } for (let i = 0; i < P.length; i += 3) { const n = V.norm([N[i], N[i + 1], N[i + 2]]); N[i] = n[0]; N[i + 1] = n[1]; N[i + 2] = n[2]; } }
// rangement de l'atlas
const G = Math.max(3, S / 340 | 0), rects = []; for (const p of parts) for (const c of p.ch.list) rects.push({ c, d: p.density ?? 1 });
let lo = 50, hi = 4000; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; for (const r of rects) { r.w = Math.ceil(r.c.w * m * r.d) + 2 * G; r.h = Math.ceil(r.c.h * m * r.d) + 2 * G; } pack(rects, S) ? lo = m : hi = m; }
for (const r of rects) { r.w = Math.ceil(r.c.w * lo * r.d) + 2 * G; r.h = Math.ceil(r.c.h * lo * r.d) + 2 * G; } if (!pack(rects, S)) throw Error('atlas'); for (const r of rects) { r.c.ox = r.x + G; r.c.oy = r.y + G; r.c.s = lo * r.d; } log('texels/m', lo.toFixed(0));
const uvOf = (c, x, y, z) => [((x * c.u[0] + y * c.u[1] + z * c.u[2]) - c.x0) * c.s + c.ox, ((x * c.v[0] + y * c.v[1] + z * c.v[2]) - c.y0) * c.s + c.oy];
// cuisson
const C = new Uint8Array(S * S * 4), NM = new Uint8Array(S * S * 3), O = new Uint8Array(S * S * 3), cov = new Uint8Array(S * S);
const grids = {}, dirs = []; for (let i = 0; i < 10; i++) { const a = i * 2.39996, z = 0.25 + 0.75 * (i + .5) / 10, r = Math.sqrt(1 - z * z); dirs.push([Math.cos(a) * r, Math.sin(a) * r, z]); }
for (const p of parts) {
  const M = p.model, scene = parts.filter(q => (q.group || 0) === (p.group || 0) && !(q.name === 'suit' && p.name === 'vest')); // l'emmanchure se découvre quand le bras se lève
  const { P, T } = p.lo, N = p.N;
  const occ0 = (x, y, z) => { let d = 1; for (const q of scene) { const O = q.occ === undefined ? q.model : q.occ; if (!O) continue; d = Math.min(d, O.eval(x, y, z)); if (q.mirror) d = Math.min(d, O.eval(-x, y, z)); } return d; }, grid = grids[p.name === 'vest' ? 'v' : p.group || 0] ||= new Map(), H = .005;
  const occ = (x, y, z) => { const i = Math.floor(x / H + .5), j = Math.floor(y / H + .5), k = Math.floor(z / H + .5), key = ((i + 1024) * 2048 + j + 1024) * 2048 + k + 1024; let v = grid.get(key); if (v === undefined) grid.set(key, v = occ0(i * H, j * H, k * H)); return v; };
  for (let t = 0; t < T.length / 3; t++) {
    const c = p.ch.list[p.ch.id[t]], I = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]].map(v => v * 3), p3 = I.map(i => [P[i], P[i + 1], P[i + 2]]), n3 = I.map(i => [N[i], N[i + 1], N[i + 2]]), uv = p3.map(q => uvOf(c, ...q));
    const q0 = V.sub(p3[1], p3[0]), q1 = V.sub(p3[2], p3[0]), a0 = [uv[1][0] - uv[0][0], uv[1][1] - uv[0][1]], a1 = [uv[2][0] - uv[0][0], uv[2][1] - uv[0][1]], det = a0[0] * a1[1] - a0[1] * a1[0]; if (Math.abs(det) < 1e-9) continue;
    const xs = uv.map(u => u[0]), ys = uv.map(u => u[1]), X0 = Math.max(0, Math.floor(Math.min(...xs) - 1)), X1 = Math.min(S - 1, Math.ceil(Math.max(...xs) + 1)), Y0 = Math.max(0, Math.floor(Math.min(...ys) - 1)), Y1 = Math.min(S - 1, Math.ceil(Math.max(...ys) + 1));
    const e = 1.0 / Math.sqrt(Math.abs(det)) ;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const dx = x + .5 - uv[0][0], dy = y + .5 - uv[0][1]; let b1 = (dx * a1[1] - dy * a1[0]) / det, b2 = (a0[0] * dy - a0[1] * dx) / det, b0 = 1 - b1 - b2; const mn = Math.min(b0, b1, b2), ii = y * S + x; const cv = mn >= 0 ? 2 : mn > -e * 1.5 - .02 ? 1 : 0; if (cv <= cov[ii]) continue; cov[ii] = cv;
      const nn = V.norm([0, 1, 2].map(k => n3[0][k] * b0 + n3[1][k] * b1 + n3[2][k] * b2)), q = [0, 1, 2].map(k => p3[0][k] * b0 + p3[1][k] * b1 + p3[2][k] * b2);
      let s = 0; for (let i = 0; i < 6; i++) { const d = M.eval(q[0] + nn[0] * s, q[1] + nn[1] * s, q[2] + nn[2] * s); s -= clamp(d, -.004, .004); if (Math.abs(d) < 5e-5) break; } s = clamp(s, -.012, .012);
      const hx = q[0] + nn[0] * s, hy = q[1] + nn[1] * s, hz = q[2] + nn[2] * s; M.eval(hx, hy, hz); const mat = M.m; let g = V.norm(M.grad(hx, hy, hz, Math.max(.0005, .45 / c.s))); if (V.dot(g, nn) < 0.05) g = nn;
      // base tangente identique à getTangentFrame de three
      const p1 = V.cross(q1, nn), p0 = V.cross(nn, q0); let Tg = V.add(V.mul(p1, a0[0]), V.mul(p0, a1[0])), Bt = V.add(V.mul(p1, a0[1]), V.mul(p0, a1[1])); const sc = 1 / Math.sqrt(Math.max(V.dot(Tg, Tg), V.dot(Bt, Bt))); Tg = V.mul(Tg, sc); Bt = V.mul(Bt, sc);
      const BN = V.cross(Bt, nn), NT = V.cross(nn, Tg), TB = V.cross(Tg, Bt), dd = V.dot(Tg, BN) || 1e-9; let m = V.norm([V.dot(g, BN) / dd, V.dot(g, NT) / dd, V.dot(g, TB) / dd]);
      const h0 = M.eval(hx, hy, hz), r = .0035; let lap = -6 * h0; for (let k = 0; k < 3; k++) { const u = [0, 0, 0]; u[k] = r; lap += M.eval(hx + u[0], hy + u[1], hz + u[2]) + M.eval(hx - u[0], hy - u[1], hz - u[2]); } const curv = clamp(lap / r, -1.5, 1.5);
      const tu = V.norm(V.cross(Math.abs(g[1]) > .9 ? [1, 0, 0] : [0, 1, 0], g)), tv = V.cross(g, tu); let ao = 0; for (const D of dirs) { let o = 1; for (const L of [.006, .016, .036, .07]) { const w = V.add(V.add(V.mul(tu, D[0]), V.mul(tv, D[1])), V.mul(g, D[2])); const d = occ(hx + w[0] * L, hy + w[1] * L, hz + w[2] * L); o = Math.min(o, clamp(d / (L * .55) + .12, 0, 1)); } ao += o * D[2]; } ao = clamp(ao / 6.0, 0, 1);
      const R = def.shade(mat, { x: hx, y: hy, z: hz, n: g, ao, curv, part: p.name });
      NM[ii * 3] = clamp(m[0] * .5 + .5, 0, 1) * 255 + .5; NM[ii * 3 + 1] = clamp(m[1] * .5 + .5, 0, 1) * 255 + .5; NM[ii * 3 + 2] = clamp(m[2] * .5 + .5, 0, 1) * 255 + .5;
      for (let k = 0; k < 3; k++) C[ii * 4 + k] = clamp(R.c[k], 0, 1) ** (1 / 2.2) * 255 + .5; C[ii * 4 + 3] = 255 - clamp(R.e || 0, 0, 1) * 127; O[ii * 3] = ao * 255; O[ii * 3 + 1] = clamp(R.r, .03, 1) * 255; O[ii * 3 + 2] = clamp(R.m || 0, 0, 1) * 255;
    }
  }
  log('cuit', p.name);
}
// dilatation des bords
for (let it = 0; it < G + 2; it++) { const c2 = cov.slice(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (cov[i]) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= S || Y >= S) continue; const j = Y * S + X; if (cov[j]) { for (let k = 0; k < 3; k++) { C[i * 4 + k] = C[j * 4 + k]; NM[i * 3 + k] = NM[j * 3 + k]; O[i * 3 + k] = O[j * 3 + k]; } C[i * 4 + 3] = C[j * 4 + 3]; c2[i] = 1; break; } } } cov.set(c2); }
for (let i = 0; i < S * S; i++) if (!cov[i]) { NM[i * 3] = NM[i * 3 + 1] = 128; NM[i * 3 + 2] = 255; C[i * 4 + 3] = 255; }
const py = `import sys;from PIL import Image\nf,m,s,o,q=sys.argv[1:];s=int(s);im=Image.frombytes(m,(s,s),open(f,'rb').read());im.save(o,quality=int(q),method=5,exact=True,alpha_quality=100)`;
for (const [b, m, x, q] of [[C, 'RGBA', '_c', 88], [NM, 'RGB', '_n', 90], [O, 'RGB', '_orm', 85]]) { const f = `${OUT}${name}.raw`; writeFileSync(f, b); execFileSync('python3', ['-I', '-c', py, f, m, String(S), `${OUT}${name}${x}.webp`, String(q)]); unlinkSync(f); }
// sommets : un par (position, îlot), pièces symétriques dupliquées
const pos = [], nor = [], uvs = [], si = [], sw = [], idx = [[], [], []], flip = def.flipBone;
for (const p of parts) {
  const lods = [{ T: p.lo.T, charts: [...p.ch.id] }]; const n0 = p.lo.T.length / 3; for (const [k, r] of [[1, .3], [2, .075]]) lods.push(p.lods?.[k] === 0 ? { T: [], charts: [] } : decimate({ P: p.lo.P, T: p.lo.T }, n0 * r | 0, p.ch.id));
  for (const mir of p.mirror ? [0, 1] : [0]) { const map = new Map(), P = p.lo.P, N = p.N;
    const vid = (v, c) => { const k = v * 4096 + c; let i = map.get(k); if (i !== undefined) return i; i = pos.length / 3; map.set(k, i); const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], [a, b] = uvOf(p.ch.list[c], x, y, z), sgn = mir ? -1 : 1; pos.push(x * sgn, y, z); nor.push(N[v * 3] * sgn, N[v * 3 + 1], N[v * 3 + 2]); uvs.push(a / S, b / S);
      let w = p.weights(x, y, z).filter(q => q[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4); const t = w.reduce((a, b) => a + b[1], 0); const q = w.map(a => Math.round(a[1] / t * 255)); q[0] += 255 - q.reduce((a, b) => a + b, 0); for (let k = 0; k < 4; k++) { si.push(w[k] ? (mir ? flip(w[k][0]) : w[k][0]) : 0); sw.push(q[k] || 0); } return i; };
    lods.forEach((L, l) => { for (let t = 0; t < L.T.length / 3; t++) { const c = L.charts[t], a = vid(L.T[t * 3], c), b = vid(L.T[t * 3 + 1], c), d = vid(L.T[t * 3 + 2], c); mir ? idx[l].push(a, d, b) : idx[l].push(a, b, d); } });
  }
}
const nv = pos.length / 3; if (nv > 65535) throw Error('trop de sommets'); const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { B[i % 3] = Math.min(B[i % 3], pos[i]); B[i % 3 + 3] = Math.max(B[i % 3 + 3], pos[i]); }
const buf = [], qp = new Uint16Array(nv * 4), qn = new Int8Array(nv * 4), qu = new Uint16Array(nv * 2); for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { qp[i * 4 + k] = Math.round((pos[i * 3 + k] - B[k]) / (B[k + 3] - B[k]) * 65535); qn[i * 4 + k] = Math.round(nor[i * 3 + k] * 127); } qu[i * 2] = Math.round(clamp(uvs[i * 2], 0, 1) * 65535); qu[i * 2 + 1] = Math.round(clamp(uvs[i * 2 + 1], 0, 1) * 65535); }
let head = Buffer.from(JSON.stringify({ nv, box: B, lods: idx.map(a => a.length) })); head = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]); const hl = Buffer.alloc(4); hl.writeUInt32LE(head.length); buf.push(hl, head);
for (const a of [qp, qn, qu, Uint8Array.from(si), Uint8Array.from(sw), ...idx.map(a => { const u = Uint16Array.from(a); return u; })]) buf.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); writeFileSync(`${OUT}${name}.bin`, Buffer.concat(buf)); log('fini', nv, 'sommets, tri', idx.map(a => a.length / 3).join(' / '));
