// Range serré les .bin des paquets : ranger(fichier, octets) -> flux zlib prêt à livrer, ou null si ce rangement ne sert à rien. Relu par src/core/rangement.js, et vérifié ici à chaque fois.
import { constants as Z, deflateRawSync, gunzipSync, inflateSync } from 'node:zlib';
import { parcours, attendu, previsions, plan, deranger } from '../src/core/rangement.js';
const TY = { i16: Int16Array, u16: Uint16Array, i8: Int8Array, u8: Uint8Array };
const essais = b => [Z.Z_DEFAULT_STRATEGY, Z.Z_FILTERED, Z.Z_HUFFMAN_ONLY, Z.Z_RLE].flatMap(strategy => [5, 7, 8, 9].map(memLevel => deflateRawSync(b, { level: 9, strategy, memLevel, finishFlush: Z.Z_SYNC_FLUSH }))).reduce((a, c) => c.length < a.length ? c : a);
/** Morceaux compressés chacun avec le meilleur réglage, réunis en un seul flux zlib ordinaire. */
export function serrer(morceaux) {
  // deux morceaux voisins restent ensemble quand c'est plus court
  const R = []; for (const b of morceaux) { if (!b.length) continue; const x = { b, z: essais(b) }, d = R.at(-1); if (d && d.b.length + b.length < 3e5) { const u = Buffer.concat([d.b, b]), z = essais(u); if (z.length < d.z.length + x.z.length) { R[R.length - 1] = { b: u, z }; continue; } } R.push(x); }
  const tout = Buffer.concat(morceaux); let a = 1, b = 0; for (const v of tout) { a = (a + v) % 65521; b = (b + a) % 65521; } const f = Buffer.alloc(4); f.writeUInt32BE((b << 16 | a) >>> 0); return Buffer.concat([Buffer.from([0x78, 0xda]), ...R.map(x => x.z), Buffer.from([3, 0]), f]);
}
const ecarts = (X, n, t, predit) => { const seize = t.endsWith('16'), g = Buffer.alloc(seize ? n : 0), b = Buffer.alloc(n), dec = seize ? 16 : 24; for (let i = 0; i < n; i++) { const d = X[i] - predit(X, i) << dec >> dec, z = d < 0 ? -d * 2 - 1 : d * 2; b[i] = z; if (seize) g[i] = z >> 8; } return [g, b]; };
const cout = m => m.reduce((s, b) => s + (b.length ? essais(b).length : 0), 0);

/** Lecteurs : { type, tete, M: [{ nv, C: [[type, tableau]], L: [indices] }] } ; les trois premiers canaux sont la position. */
const LIRE = {
  acteur(D) {
    const hl = D.readUInt32LE(0), h = JSON.parse(D.subarray(4, 4 + hl)), n = h.nv; if (h.v !== 2) return null; let o = 4 + hl; const C = [];
    for (let k = 0; k < 9; k++) { const X = new Uint16Array(n); let q = 0; for (let i = 0; i < n; i++) { const v = D[o + i] | D[o + n + i] << 8; q = q + (v & 1 ? -(v >> 1) - 1 : v >> 1) & 65535; X[i] = q; } o += n * 2; C.push(k > 6 ? ['i16', Int16Array.from(X)] : ['u16', X]); }
    for (let k = 0; k < 8; k++) { C.push(['u8', Uint8Array.from(D.subarray(o, o + n))]); o += n; } let haut = 0; const L = h.lods.map(c => { const a = new Uint16Array(c); for (let i = 0; i < c; i++) { const v = haut - (D[o + i] | D[o + c + i] << 8); if (v === haut) haut++; a[i] = v; } o += c * 2; return a; });
    return { tete: D.subarray(0, 4 + hl), M: [{ nv: n, C, L, n: { c: 3, l: 1, o: 1, k: 1023.5, d: 1023.5, e: [0, 1, 2].map(k => +(h.box[k + 3] - h.box[k]).toFixed(5)) } }] };
  },
  engin(D) {
    const hl = D.readUInt32LE(0), h = JSON.parse(D.subarray(4, 4 + hl)); let o = 4 + hl; const M = h.lods.map(([nv, nt, op]) => { const C = []; for (let k = 0; k < 4; k++, o += nv * 2) C.push(['u16', Uint16Array.from({ length: nv }, (_, i) => D.readUInt16LE(o + i * 2))]); for (let k = 0; k < 3; k++, o += nv) C.push(['i8', Int8Array.from(D.subarray(o, o + nv), v => v << 24 >> 24)]); for (let k = 0; k < 4; k++, o += nv) C.push(['u8', Uint8Array.from(D.subarray(o, o + nv))]); const I = new Uint16Array(nt * 3); for (let k = 0; k < 3; k++) for (let i = 0; i < nt; i++, o += 2) I[i * 3 + k] = D.readUInt16LE(o); o = o + 3 & ~3; return { nv, C, L: [I.subarray(0, op * 3), I.subarray(op * 3)], n: { c: 4, l: 2, k: 127, e: [0, 1, 2].map(k => +(h.box[k + 3] - h.box[k]).toFixed(5)) } }; });
    return { tete: D.subarray(0, 4 + hl), M };
  },
  gants(D) {
    const hl = D.readUInt32LE(0), H = JSON.parse(D.subarray(4, 4 + hl)), t = 4 + hl; if (H.some(g => g.big)) return null; return { plus: { taille: D.length }, tete: D.subarray(0, t), M: H.map(g => { const at = (f, i) => f(i), r = k => Array.from({ length: 3 }, (_, c) => Array.from({ length: g.v }, (_, i) => k(i * 3 + c))); return { nv: g.v, C: [...r(i => D.readInt16LE(t + g.p + i * 2)).map(a => ['i16', Int16Array.from(a)]), ...r(i => D.readInt8(t + g.o + i)).map(a => ['i8', Int8Array.from(a)]), ...r(i => D[t + g.w + i]).map(a => ['u8', Uint8Array.from(a)]), ['u8', Uint8Array.from({ length: g.v }, (_, i) => D[t + g.m + i])]], L: [Uint16Array.from({ length: g.i }, (_, i) => D.readUInt16LE(t + g.x + i * 2))], n: { c: 3, l: 1, k: 127, e: [1, 1, 1] } }; }) };
  },
  masque(z) {
    const D = gunzipSync(z), hl = D.readUInt32LE(0), h = JSON.parse(D.subarray(4, 4 + hl)), n = h.nv; let o = 4 + hl; const C = []; for (let k = 0; k < 3; k++) { const X = new Uint16Array(n); let q = 0; for (let i = 0; i < n; i++) { const v = D[o + i] | D[o + n + i] << 8; q = q + (v & 1 ? -(v >> 1) - 1 : v >> 1) & 65535; X[i] = q; } o += n * 2; C.push(['u16', X]); }
    for (let k = 0; k < 5; k++) { const X = new Uint8Array(n); let q = 0; for (let i = 0; i < n; i++) X[i] = q = q + D[o + i] & 255; o += n; C.push(['u8', X]); } if (h.os) for (let k = 0; k < 8; k++) { C.push(['u8', Uint8Array.from(D.subarray(o, o + n))]); o += n; }
    const I = new Uint16Array(h.ni); let haut = 0; for (let i = 0; i < h.ni; i++) { const v = haut - (D[o + i] | D[o + h.ni + i] << 8); if (v === haut) haut++; I[i] = v; } return { plus: { gz: 1 }, tete: D.subarray(0, 4 + hl), M: [{ nv: n, C, L: [I], n: { c: 3, l: 1, o: 1, k: 127, d: 128, e: [1, 1, 1] } }] };
  },
};
function maillage({ nv, C, L, n: nn }) {
  // sommets de même position réunis ; un sommet qui ne sert à aucun triangle disparaît
  const cle = new Map(), pos = new Uint32Array(nv), sert = new Uint8Array(nv); let np = 0, ns = 0; for (const l of L) for (const v of l) if (!sert[v]) { sert[v] = 1; ns++; } for (let v = 0; v < nv; v++) if (sert[v]) { const k = C[0][1][v] + ',' + C[1][1][v] + ',' + C[2][1][v]; let p = cle.get(k); if (p === undefined) cle.set(k, p = np++); pos[v] = p; } if (ns < nv) return null;
  const mp = new Int32Array(np).fill(-1), mv = new Int32Array(nv).fill(-1), ip = new Int32Array(np), iv = new Int32Array(nv), S = { sym: [], cout: [], coin: [], ref: [] };
  const aretes = L.map(l => { const m = new Map(); for (let i = 0; i < l.length; i++) { const j = i % 3 === 2 ? i - 2 : i + 1, k = pos[l[i]] * 65536 + pos[l[j]], x = m.get(k); if (x) x.push(i); else m.set(k, [i]); } return m; }), pris = L.map(l => new Uint8Array(l.length / 3)); let l0 = 0, t0 = 0, suite = 0, ll = -1;
  const E = {
    depart(l) { if (l !== ll) { ll = l; suite = 0; } while (pris[l][suite]) suite++; l0 = l; t0 = suite; pris[l][t0] = 1; }, pos: k => mp[pos[L[l0][t0 * 3 + k]]], coin: k => mv[L[l0][t0 * 3 + k]], pose(k, p, v) { const o = L[l0][t0 * 3 + k]; mp[pos[o]] = p; ip[p] = pos[o]; mv[o] = v; iv[v] = o; },
    voisin(l, a, b) { const x = aretes[l].get(ip[a] * 65536 + ip[b]); if (!x) return -1; let m = -1; for (const i of x) if (!pris[l][i / 3 | 0] && (m < 0 || (mv[L[l][i]] >= 0 && mv[L[l][i % 3 === 2 ? i - 2 : i + 1]] >= 0))) m = i; if (m < 0) return -1; l0 = l; t0 = m / 3 | 0; pris[l][t0] = 1; return m % 3; },
  };
  const R = parcours(L.map(l => l.length / 3), np, nv, (f, v) => { S[f].push(v); return v; }, E), paquet = (a, base, par) => Buffer.from(Array.from({ length: Math.ceil(a.length / par) }, (_, i) => { let v = 0; for (let k = par - 1; k >= 0; k--) v = v * base + (a[i * par + k] ?? 0); return v; }));
  if (S.coin.some(v => v > 255)) throw new Error('trop de sommets au même endroit'); const B = [paquet(S.sym, 5, 3), paquet(S.cout, 4, 4), Buffer.from(S.coin), ...[0, 8, 16].map(d => Buffer.from(S.ref.map(v => v >> d & 255)))], c = [], dit = [cout(B.slice(0, 2)), cout(B.slice(2, 3)), cout(B.slice(3))];
  const m0 = { nv, n: nn }, lieux = [0, 1, 2].map(k => Int32Array.from({ length: nv }, (_, i) => C[k][1][iv[i]])), prevoit = previsions(m0, R, lieux);
  C.forEach(([t, X], k) => { const n = k < 3 ? np : nv, Y = new TY[t](n), rec = k < 3 ? R.RP : R.RV; if (k < 3) for (let i = 0; i < nv; i++) Y[R.de[i]] = X[iv[i]]; else for (let i = 0; i < nv; i++) Y[i] = X[iv[i]]; let best = null; for (const m of k < 3 ? [0, 1, 2, 3] : k >= nn.c && k < nn.c + (nn.o ? 2 : 3) ? [0, 1, 2, 5, 7, 8, 9, 10] : [0, 1, 2, 3, 4, 5, ...t.endsWith('16') ? [6] : []]) { const e = ecarts(Y, n, t, k < 3 ? (A, i) => attendu(A, rec, i, m) : prevoit(k, m)), q = cout(e); if (!best || q < best.q) best = { q, e, m }; } B.push(...best.e); c.push([t, best.m]); dit.push(best.m + ':' + best.q); });
  if (process.env.DIT) console.log('  ', nv, 'sommets', np, 'places', L.map(l => l.length / 3).join('/'), 'triangles ; octets :', dit.join(' '));
  return { h: { t: L.map(l => l.length / 3), np, nv, s: { sym: B[0].length, cout: B[1].length, coin: B[2].length, ref: B[3].length }, c, n: nn }, B };
}
/** Empreinte d'un maillage qui ne dépend pas de l'ordre : tous les triangles, avec toutes les valeurs de leurs coins. */
function somme({ C, L }) { return L.map(l => { const T = []; for (let i = 0; i < l.length; i += 3) { const s = [0, 1, 2].map(k => C.map(c => c[1][l[i + k]]).join()), r = [0, 1, 2].map(m => [s[m], s[(m + 1) % 3], s[(m + 2) % 3]].join('|')); T.push(r.reduce((a, b) => a < b ? a : b)); } return T.sort().join('\n'); }).join('\n\n'); }
export function ranger(f, D) {
  const type = /world\/far.*\.bin$/.test(f) ? 'relief' : /^actors\//.test(f) ? 'acteur' : /^vehicules\//.test(f) ? 'engin' : /gants/.test(f) ? 'gants' : /^masques\//.test(f) ? 'masque' : null; if (!type) return null; let h, B, lu = null;
  if (type === 'relief') { const X = new Int16Array(D.buffer.slice(D.byteOffset, D.byteOffset + D.length)), w = Math.sqrt(X.length); h = { f: type, w, h: w }; B = ecarts(X, X.length, 'i16', (A, i) => plan(A, w, i)); }
  else { lu = LIRE[type](D); const M = lu?.M.map(maillage); if (!M || M.includes(null)) { console.warn('rangement impossible', f); return null; } h = { f: type, ...lu.plus, tete: lu.tete.length, m: M.map(m => m.h) }; B = [lu.tete, ...M.flatMap(m => m.B)]; }
  const j = Buffer.from(JSON.stringify(h)), n = Buffer.alloc(4); n.writeUInt32LE(j.length); const z = serrer([Buffer.concat([n, j]), ...B]), t = inflateSync(z), r = Buffer.from(deranger(t.buffer.slice(t.byteOffset, t.byteOffset + t.length)));
  if (type === 'relief' ? !r.equals(D) : LIRE[type](r).M.some((m, i) => somme(m) !== somme(lu.M[i]))) throw new Error('rangement infidèle : ' + f); return z;
}
