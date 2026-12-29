// Vrais objets du décor (Poly Haven, CC0), versés dans la trousse comme n'importe quelle pièce : ils cèdent, projettent leur ombre et se rangent en lots avec le reste.
// Un lot = une matière (M.ph_<lot>, voir world/lots-ph.js). Lot absent : poser() rend false et l'appelant dessine son ancienne pièce.
import { lisLot } from '../world/lots-ph.js';
const la = {}, recu = {}, LOTS = ['objets', 'rue', 'pots'], OU = {};
const range = (lot, b) => { la[lot] = lisLot(b); for (const n in la[lot]) OU[n] = lot; return la[lot]; };
const lire = lot => recu[lot] ??= (async () => { try { const r = await fetch(`assets/world/ph-${lot}.bin`); if (!r.ok) throw new Error(r.status); return range(lot, await r.arrayBuffer()); } catch (e) { delete recu[lot]; throw e; } })();
/** À attendre avant de bâtir un site. */
export const objetsDe = site => Promise.all((site === 'ville' ? LOTS : ['objets']).map(l => lire(l).catch(e => console.warn('objets', l, e.message))));
if (!globalThis.window) { const fs = globalThis.process?.getBuiltinModule?.('node:fs'); if (fs) for (const l of LOTS) try { const b = fs.readFileSync(new URL(`../../public/assets/world/ph-${l}.bin`, import.meta.url)); range(l, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } catch { /* outil lancé sans les lots : anciennes pièces */ } } // vérifications en ligne de commande
/** Taille d'un objet, [largeur, hauteur, profondeur] en mètres, ou null. */
export const taille = nom => la[OU[nom]]?.[nom].d ?? null;
/** Fût de tôle de la teinte voulue ; dans les lieux abandonnés, un sur trois est rongé, et un bleu sur quatre est un bidon de plastique. q : tirage propre à l'objet. */
export function futVrai(k, col, q) { const a = q(), b = q() * 6.28; if (k.decay > .5 && a < .34) return poser(k, 'baril', 0, 0, 0, b, { s: [.955, .95, .955], col: [.60, .33, .20] }); if (a > .78 && col && col[2] > col[0] * 1.6) return poser(k, 'bidon', 0, 0, 0, b, { s: [1.12, 1, 1.12] }); return poser(k, 'baril', 0, 0, 0, b, { s: [.955, .95, .955], col: col ? col.map(v => .06 + v * 1.5) : undefined }); }
/** Pose un objet, pied en (x, y, z), face vers +z. o : { s: échelle ou [x, y, z], col: teinte, niv: palier 0 à 2, rx, rz, surf: boîte solide de cette surface }. */
export function poser(k, nom, x, y, z, ry = 0, o = {}) {
  const F = la[OU[nom]]?.[nom]; if (!F) return false; const [sx, sy, sz] = typeof o.s === 'object' ? o.s : [o.s ?? 1, o.s ?? 1, o.s ?? 1], g = F.l[o.niv ?? 0], P = g.attributes.position.array, N = g.attributes.normal.array, T = g.attributes.uv.array, I = g.index.array, u = 1 / 65535;
  k.at(x, y, z, ry, () => { const B = k.bucket('ph_' + OU[nom]), m = new Int32Array(P.length / 3).fill(-1), v = i => m[i] < 0 ? m[i] = k.vert(B, P[i * 3] * sx, P[i * 3 + 1] * sy, P[i * 3 + 2] * sz, N[i * 4] / sx, N[i * 4 + 1] / sy, N[i * 4 + 2] / sz, o.col, 1, T[i * 2] * u, T[i * 2 + 1] * u) : m[i];
    for (let i = 0; i < I.length; i += 3) k.tri(B, v(I[i]), v(I[i + 1]), v(I[i + 2])); if (o.surf) k.cbox(o.surf, 0, 0, 0, F.d[0] * sx, F.d[1] * sy, F.d[2] * sz); }, o.rx ?? 0, o.rz ?? 0); return true;
}
