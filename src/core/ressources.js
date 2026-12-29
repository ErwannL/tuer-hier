// Ressources : paquet de départ lu au fil de l'eau, images décodées hors du fil principal, versions légères d'abord puis pleine taille en tâche de fond.
// Un paquet commun (« jeu »), puis un par site, par ciel et par engin (tools/build.mjs) : chacun part en route à la première demande d'un de ses fichiers.
// Se glisse sous TextureLoader et HDRLoader : les modules demandent toujours « assets/tex/rock_c.webp ». Sans paquets (pages de dev), rien ne change.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import { souffle } from './souffle.js';
import { deranger } from './rangement.js';
/* global __PAQUETS__, __OUVRIER__ */
const P = typeof __PAQUETS__ === 'undefined' ? null : __PAQUETS__, ou = new Map(Object.entries(P ?? {}).flatMap(([n, x]) => x.url ? x.f.map(f => [f[0], n]) : [])), dedans = ou, ENVERS = /^assets\/(actors\/|world\/(near|far)\.)/; // ENVERS : textures lues sans retournement (flipY = false)
const etats = new Map(); export const enPaquets = !!P, SOL = /^assets\/tex\/(rock|mossrock|grassrock|forest|snow|sandstone)_/; // SOL : images seulement recomposées en couches, jamais envoyées telles quelles
const depart = new Set(['jeu']); /** Avancée des paquets du départ. */ export const progres = { get total() { let n = 0; for (const x of depart) n += P?.[x]?.t ?? 0; return n; }, get recu() { let n = 0; for (const x of depart) n += etats.get(x)?.n ?? 0; return n; } };
const chemin = u => { if (typeof u !== 'string') u = u?.url; if (typeof u !== 'string') return null; const i = u.indexOf('assets/'); return i < 0 ? null : u.slice(i).split('?')[0]; };

/** Image en pleine taille : un vrai fichier .webp, lu tout seul, avec quelques reprises si le réseau flanche. */
async function seul(k) { for (let essai = 0; ; essai++) try { const r = await globalThis.fetch(k); if (!r.ok) throw new Error('HTTP ' + r.status); return new Uint8Array(await r.arrayBuffer()); } catch (e) { if (essai > 2) throw e; await new Promise(r => setTimeout(r, 500 * 2 ** essai)); } }
/** Réponse déjà demandée par src/avant.js, une seule fois. */
function avant(nom) { const A = globalThis.thAvant?.paquets, p = A?.[nom]; if (p) delete A[nom]; return p; }
/** Ouvre un paquet : { fichier: { p: Promise<Uint8Array> } }. Chaque fichier est livré dès que ses octets sont là. */
function ouvrir(nom) {
  let E = etats.get(nom); if (E) return E; if (!P[nom].url) { etats.set(nom, E = { M: { get: k => ({ p: seul(k) }) }, fini: null }); return E; }
  const { url, t, f } = P[nom], M = new Map(), L = []; let at = 8; // après la signature du paquet
  for (const [k, n, z] of f) { const x = { a: at, b: at += n, z }; x.p = new Promise((ok, ko) => { x.ok = ok; x.ko = ko; }); x.p.catch(() => {}); M.set(k, x); L.push(x); }
  E = { M, fini: null, n: 0, nom }; etats.set(nom, E);
  E.fini = (async () => {
    const tout = new Uint8Array(t); let n = 0, k = 0; const servir = () => { E.n = n; while (k < L.length && L[k].b <= n) { L[k].ok(tout.subarray(L[k].a, L[k].b)); k++; } };
    for (let essai = 0; ; essai++) try {
      const r = (essai === 0 ? await avant(nom) : null) ?? await globalThis.fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); let i = 0; const pose = v => { if (i + v.length > t) throw new Error('taille'); tout.set(v, i); i += v.length; if (i > n) { n = i; servir(); } };
      const l = r.body?.getReader?.(); if (l) for (let c; !(c = await l.read()).done;) pose(c.value); else pose(new Uint8Array(await r.arrayBuffer()));
      if (i < t) throw new Error('coupé'); return;
    } catch (e) { if (essai > 3) { for (const x of L) x.ko(e); etats.delete(nom); throw e; } await new Promise(r => setTimeout(r, 500 * 2 ** essai)); }
  })(); E.fini.catch(() => {}); return E;
}
/** Lance le paquet commun et celui du site de départ ; tenu quand ils sont entièrement reçus. */
export const demarrer = site => { if (!P) return Promise.resolve(); if (P[site]) depart.add(site); return Promise.all([...depart].map(n => ouvrir(n).fini)); };
/** Va chercher le paquet d'un site (ou d'un engin, « engin-moto ») s'il n'a pas encore servi. */
export const avancer = async nom => { if (P?.[nom]?.url && !servis.has(nom)) await ouvrir(nom).fini; };
const servis = new Set(); let menage = 0;
/** Rend la mémoire des paquets entièrement reçus, une fois tout distribué ; relus plus tard, ils sortent du cache du navigateur. */
export function oublier(delai = 0) { clearTimeout(menage); menage = setTimeout(() => { for (const [nom, E] of etats) if (E.fini && E.n === P[nom].t && !(E.pris > 0)) { servis.add(nom); etats.delete(nom); } }, delai); }
async function gonfler(b) { if (typeof DecompressionStream === 'undefined') return unzlibSync(b).buffer; return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); }
/** Maillages rangés serré (tools/ranger.mjs) : remis à plat par un ouvrier, hors du fil principal ; sur place s'il est refusé ou s'il tombe. */
let ouvrier = null; const attente = new Map(); let ticket = 0;
const lache = () => { ouvrier?.terminate?.(); ouvrier = false; for (const [n, x] of attente) { attente.delete(n); x.ici(); } };
function etaler(b) {
  if (ouvrier === null) try { ouvrier = new Worker(__OUVRIER__, { type: 'module' }); ouvrier.onerror = lache; ouvrier.onmessage = ({ data: [n, r] }) => { const x = attente.get(n); if (!x) return; attente.delete(n); if (r) x.ok(r); else x.ici(); }; } catch { ouvrier = false; }
  const surPlace = () => gonfler(b).then(deranger); if (!ouvrier) return surPlace();
  return new Promise((ok, ko) => { const n = ++ticket; attente.set(n, { ok, ici: () => surPlace().then(ok, ko) }); ouvrier.postMessage([n, b.slice()]); });
}
const octets = (nom, k) => { const E = ouvrir(nom), x = E.M.get(k); E.pris = (E.pris ?? 0) + 1; return x.p.then(b => x.z === 2 ? etaler(b) : x.z ? gonfler(b) : b).finally(() => { if (--E.pris === 0 && pret) oublier(15000); }); };
let pret = false; /** Le jeu est là : à partir de maintenant les paquets se referment tout seuls. */ export const installer = () => { pret = true; oublier(); }; const petit = k => octets(ou.get(k), k);
/** Contenu d'un fichier de paquet, ou null s'il n'en fait pas partie. */
export function fichier(q) { const k = P && chemin(q); return k && dedans.has(k) && !/\.hdr$/.test(k) ? petit(k) : null; }

// ---------- images ----------
let bitmaps = null; // le navigateur sait-il retourner une image pendant le décodage ?
const teste = () => bitmaps ??= (async () => { try { const d = new ImageData(1, 2); d.data.set([255, 0, 0, 255, 0, 0, 255, 255]); const b = await createImageBitmap(d, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = 1; c.height = 2; const g = c.getContext('2d'); g.drawImage(b, 0, 0); return g.getImageData(0, 0, 1, 1).data[2] > 200; } catch { return false; } })();
async function decoder(b, k) {
  const blob = new Blob([b], { type: 'image/webp' }); if (await teste()) return createImageBitmap(blob, { imageOrientation: ENVERS.test(k) ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const im = new Image(), u = URL.createObjectURL(blob); im.src = u; try { await im.decode(); } finally { URL.revokeObjectURL(u); } return im;
}
let carte = null; const file = []; let envoi = false;
/** Envoie les images à la carte une par une, entre deux respirations, au lieu de tout payer à la première image dessinée. */
async function envoyer(t) { if (SOL.test(t.cle)) return; file.push(t); if (envoi || !carte) return; envoi = true; try { while (file.length) { await souffle(true); const x = file.shift(); if (x.image && x.source.data) carte.initTexture(x); } } finally { envoi = false; } }
export function brancherCarte(r) { carte = r; if (file.length) envoyer(file.shift()); }

const suivies = new Map(); // fichier -> { grand, liste }
/** Texture d'un paquet. Une fois sur la carte, l'image décodée est rendue ; si on la redemande (réglage changé), elle est relue. */
class Suivie extends THREE.Texture {
  copy(s) { super.copy(s); this.cle = s.cle; if (this.cle) { suivies.get(this.cle).liste.push(this); surCarte(this); } return this; }
  set needsUpdate(v) { if (v === true && this.source.data?.rendue) relire(this.cle); else super.needsUpdate = v; }
  get needsUpdate() { return undefined; }
  dispose() { super.dispose(); }
}
function surCarte(t) { t.onUpdate = () => { const L = suivies.get(t.cle)?.liste; if (L?.length !== 1) return; const s = t.source, d = s.data; queueMicrotask(() => { if (s.data === d && d?.close) { s.data = { width: d.width, height: d.height, rendue: true }; d.close(); } }); }; }
const enCours = new Map();
function relire(k) { if (enCours.has(k)) return enCours.get(k); const x = suivies.get(k), p = image(k, x.grand).then(im => poser(k, im, false)).finally(() => enCours.delete(k)); enCours.set(k, p); return p; }
const groupe = k => k.startsWith('assets/actors/') ? 'persos' : 'decor', image = async (k, grand) => decoder(await (grand ? octets(groupe(k), k) : petit(k)), k);
function poser(k, im, neuve) { const L = suivies.get(k).liste; for (const t of L) if (neuve) t.dispose(); if (L.length) { const o = L[0].source.data; L[0].source.data = im; if (o !== im) o?.close?.(); for (const t of L) { t.needsUpdate = true; envoyer(t); } } }

const T0 = THREE.TextureLoader.prototype.load, H0 = HDRLoader.prototype.load;
if (P) {
  THREE.TextureLoader.prototype.load = function (url, ok, prog, ko) {
    const k = chemin(url); if (!k || !dedans.has(k)) return T0.call(this, url, ok, prog, ko);
    const t = new Suivie(); t.cle = k; let x = suivies.get(k); if (!x) suivies.set(k, x = { grand: false, liste: [] }); x.liste.push(t); surCarte(t);
    image(k).then(im => { t.image = im; t.needsUpdate = true; ok?.(t); envoyer(t); }, e => ko?.(e)); return t;
  };
  HDRLoader.prototype.load = function (url, ok, prog, ko) {
    const k = chemin(url); if (!k || !dedans.has(k)) return H0.call(this, url, ok, prog, ko);
    const t = new THREE.DataTexture(); t.type = THREE.HalfFloatType; t.colorSpace = THREE.LinearSRGBColorSpace; t.flipY = true; petit(k).then(ciel).then(i => { t.image = i; t.needsUpdate = true; ok?.(t); }).catch(e => ko?.(e)); return t;
  };
}

/** Ciel compact (tools/petits.py) : racine carrée sur 8 bits × échelle locale, vers des demi-flottants. */
async function ciel(b) {
  const w = b[0] | b[1] << 8, h = b[2] | b[3] << 8, B = 16, W = w * B, H = h * B, S = new Float32Array(w * h); for (let i = 0; i < S.length; i++) S[i] = 2 ** (b[4 + i] / 8.5 - 14) / 65025;
  const im = await createImageBitmap(new Blob([b.subarray(4 + w * h)], { type: 'image/webp' }), { colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); im.close();
  const o = new Uint16Array(W * H * 4), f = new Float32Array(1), u = new Uint32Array(f.buffer), bande = 64;
  for (let y0 = 0; y0 < H; y0 += bande) {
    await souffle(); const d = g.getImageData(0, y0, W, bande).data;
    for (let y = 0; y < bande; y++) {
      const v = (y0 + y + .5) / B - .5, a = Math.floor(v), fy = v - a, A = Math.max(0, a) * w, C = Math.min(h - 1, a + 1) * w;
      for (let x = 0, i = y * W * 4, j = (y0 + y) * W * 4; x < W; x++, i += 4, j += 4) {
        const s = (x + .5) / B - .5, q = Math.floor(s), fx = s - q, l = (q + w) % w, r = (q + 1) % w, m = (S[A + l] * (1 - fx) + S[A + r] * fx) * (1 - fy) + (S[C + l] * (1 - fx) + S[C + r] * fx) * fy;
        for (let n = 0; n < 3; n++) { f[0] = d[i + n] * d[i + n] * m; const e = u[0]; o[j + n] = e < 0x38800000 ? 0 : (e >> 13) - 0x1c000; } o[j + 3] = 0x3c00;
      }
    }
  }
  return { data: o, width: W, height: H };
}

// ---------- sites ----------
/** On quitte un site pour de bon : ses images quittent la carte. rappeler(site) les relit. */
export function ranger(site) { for (const [k, x] of suivies) if (ou.get(k) === site && !x.range) { x.range = true; for (const t of x.liste) t.dispose(); const o = x.liste[0]?.source; if (o?.data) { o.data.close?.(); o.data = { width: o.data.width, height: o.data.height, rendue: true, /* three la redemande quand même (décor d'une scène) : on la relit */ get complete() { if (x.range) { x.range = false; relire(k); } return false; } }; } } }
export async function rappeler(site) { const L = []; for (const [k, x] of suivies) if (x.range && ou.get(k) === site) { x.range = false; L.push(relire(k)); } await Promise.all(L); }

// ---------- pleine taille ----------
let montee = null;
/** Passe les images en pleine taille selon la qualité (basse : aucune ; moyenne : le décor ; haute et ultra : tout). libre() : promesse tenue quand le jeu peut supporter un envoi. */
export function agrandir(qualite, libre) {
  if (!P || qualite === 'low' || montee) return montee; const noms = qualite === 'medium' ? ['decor'] : ['decor', 'persos'], reste = noms.filter(n => P[n].f.some(([k]) => suivies.get(k)?.grand === false && !suivies.get(k).range && !SOL.test(k))); if (!reste.length) return null;
  return montee = (async () => { for (const nom of reste) { const E = ouvrir(nom); for (const [k] of P[nom].f) { const x = suivies.get(k); if (!x || x.grand || x.range || SOL.test(k)) continue; const b = await E.M.get(k).p; await libre(); const im = await decoder(b, k); await libre(); x.grand = true; poser(k, im, true); await new Promise(r => setTimeout(r, 30)); } await E.fini; etats.delete(nom); } })().catch(e => console.warn('images en pleine taille indisponibles', e.message)).finally(() => { montee = null; });
}
/** Lit l'image d'une texture suivie, à l'endroit, en pleine taille si `grand`. Pour qui recompose des textures (couches du sol). */
export async function pixels(url, grand) { const k = chemin(url); if (!P || !dedans.has(k)) return null; const b = await (grand && P[groupe(k)] ? octets(groupe(k), k) : petit(k)); return createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
