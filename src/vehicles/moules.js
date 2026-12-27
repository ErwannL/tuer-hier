// Modèles cuits des engins : lecture partagée entre les engins qu'on conduit (modele.js) et ceux du décor (level/props/atelier.js).
import * as THREE from 'three';
export function deballe(buf) {
  const lng = new DataView(buf).getUint32(0, true), T = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, lng))), B = T.box; let o = 4 + lng; const lods = [];
  for (const [nv, nt, opaque] of T.lods) {
    const p = new Uint16Array(buf, o, nv * 4); o += nv * 8; const no = new Int8Array(buf, o, nv * 3); o += nv * 3; const fa = new Uint8Array(buf, o, nv * 4); o += nv * 4; const t = new Uint16Array(buf.slice(o, o + nt * 6)); o += nt * 6; o += -o & 3;
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), F = new Uint8Array(nv * 4), S = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(nt * 3);
    for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = B[k] + p[i + nv * k] / 65535 * (B[k + 3] - B[k]); N[i * 4 + k] = no[i + nv * k]; } for (let k = 0; k < 4; k++) F[i * 4 + k] = fa[i + nv * k]; S[i * 4] = p[i + nv * 3]; W[i * 4] = 255; }
    for (let i = 0; i < nt; i++) for (let k = 0; k < 3; k++) I[i * 3 + k] = t[i + nt * k];
    const at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 4, true), aFam: new THREE.BufferAttribute(F, 4, true), skinIndex: new THREE.BufferAttribute(S, 4), skinWeight: new THREE.BufferAttribute(W, 4, true) }, ix = new THREE.BufferAttribute(I, 1), G = [];
    for (const [d, l] of [[0, opaque], [opaque, nt - opaque]]) { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(ix); g.setDrawRange(d * 3, l * 3); G.push(g); }
    lods.push(G);
  }
  return { ...T, lods };
}
const recu = {}, la = {};
/** Lit un type d'engin une seule fois ; une lecture ratée pourra être refaite. */
export const lire = type => recu[type] ??= (async () => { const url = `assets/vehicules/${type}.bin`; try { const r = await fetch(url); if (!r.ok) throw new Error(`${url} : ${r.status}`); return la[type] = deballe(await r.arrayBuffer()); } catch (e) { delete recu[type]; throw e; } })();
/** Modèle déjà lu, ou null. Hors du navigateur (vérifications en ligne de commande) il est lu sur le disque. */
export function brut(type) {
  if (la[type]) return la[type]; const fs = globalThis.window ? null : globalThis.process?.getBuiltinModule?.('node:fs'); if (!fs) return null;
  try { const b = fs.readFileSync(`public/assets/vehicules/${type}.bin`); return la[type] = deballe(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } catch { return null; }
}
/** Modèles dont le décor d'un site a besoin : à attendre avant de le bâtir. */
export const pourSite = site => Promise.all(['camion', ...site === 'institut' ? ['motoneige'] : ['berline', '4x4']].map(t => lire(t).catch(e => console.warn('modèle du décor', t, e.message))));
