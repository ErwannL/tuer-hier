// Protocole réseau : messages, validation stricte, compactage de l'état, découpe des enregistrements.
// Principe : l'autorité (serveur, ou hôte sans serveur) diffuse un état ABSOLU et numéroté ('S') ; un message perdu est rattrapé par le suivant.
import { ERAS, SPAWNS } from '../world/layout.js'; import { TYPES_PERMIS } from '../vehicles/types.js'; import { plie, deplie, etat, lisEtat } from '../vehicles/trace.js';

export const VERSION = 5;
export const MAX_PLAYERS = 8, MAX_GHOSTS = 8, HZ = 15;
export const CHUNK = 3000, MAX_REC = 100000, MAX_CHUNKS = Math.ceil(MAX_REC / CHUNK); // 266 s de course à pied, ou 240 s dont la moitié au volant
export const MAX_MSG = 3900; // octets JSON : tient dans les 4 Kio de `room`, enveloppe comprise
export const PHASES = ['lobby', 'load', 'count', 'run', 'check', 'result', 'podium'];
export const STATUS = ['wait', 'load', 'loaded', 'run', 'done', 'out']; // wait = spectateur
/** Ni orange (cible) ni bleu glace (fantômes). */
export const COLORS = ['#f2c94c', '#7bd389', '#c58cf0', '#f08cae', '#5b8def', '#c9b28f', '#b7e04a', '#e6e6e6'];

// ---------- codes, pseudos ----------
export const CODE_LETTERS = 'ABCDEFGHJKLMNPQRTUVWXY'; // sans I, O, S, Z (confondus avec 1, 0, 5, 2)
const CODE_RE = new RegExp(`^[${CODE_LETTERS}]{4}$`), ID_RE = /^[A-Za-z0-9_-]{1,40}$/, GID_RE = /^\d{1,4}\.\d{1,2}\.[A-Za-z0-9_-]{1,40}$/, B64_RE = /^[A-Za-z0-9+/]*={0,2}$/, TOKEN_RE = /^[a-f0-9]{32}$/;
export function makeCode(rng = cryptoRandom) { let s = ''; for (let i = 0; i < 4; i++) s += CODE_LETTERS[Math.floor(rng() * CODE_LETTERS.length)]; return s; }
export function cleanCode(s) { const c = String(s ?? '').toUpperCase().replace(/[^A-Z]/g, ''); return CODE_RE.test(c) ? c : null; }
export function cryptoRandom() { return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; }
/** Pseudo affichable : pas de caractères de contrôle, invisibles ou bidirectionnels ; 16 caractères au plus. L'affichage reste en textContent. */
export function cleanName(s) {
  const t = String(s ?? '').slice(0, 200).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}\p{M}\u115F\u1160\u3164\uFFA0]/gu, '').replace(/\s+/g, ' ').trim();
  return [...t].slice(0, 16).join('').trim() || 'Agent';
}
export function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; }
export const chunksOf = len => Math.max(1, Math.ceil(len / CHUNK));
export const byteLength = s => { let n = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); n += c < 128 ? 1 : c < 2048 ? 2 : 3; } return n; };

// ---------- schémas : un champ inconnu, absent ou hors bornes rejette tout le message ----------
const int = (a, b) => v => Number.isInteger(v) && v >= a && v <= b;
const num = (a, b) => v => typeof v === 'number' && v >= a && v <= b;
const str = (a, b) => v => typeof v === 'string' && v.length >= a && v.length <= b;
const re = r => v => typeof v === 'string' && v.length <= 64 && r.test(v);
const bool = v => typeof v === 'boolean';
const opt = f => Object.assign(v => f(v), { opt: true });
const list = (f, max) => v => Array.isArray(v) && v.length <= max && v.every(f);
const tuple = (...fs) => v => Array.isArray(v) && v.length === fs.length && fs.every((f, i) => f(v[i]));
const oneOf = o => v => typeof v === 'string' && Object.hasOwn(o, v);
const either = (...fs) => v => fs.some(f => f(v)), lit = x => v => v === x;
const id = re(ID_RE), id0 = either(lit(''), id), gid = re(GID_RE), era = oneOf(ERAS), spawn = oneOf(SPAWNS), spawn0 = either(lit(''), spawn), ms = num(0, 1e14), sec = num(0, 600), q = opt(int(1, 1e9));
const b64 = max => v => typeof v === 'string' && v.length <= max && B64_RE.test(v);
const state = v => typeof v === 'string' && (v.length === 24 || v.length === 36) && B64_RE.test(v); // 36 : au volant
const REC_RE = /^[A-Za-z0-9+/=*:.-]*$/, morceau = max => v => typeof v === 'string' && v.length <= max && REC_RE.test(v); // parcours, puis trajets en véhicule (src/vehicles/trace.js)
/** Clé d'un objet qui peut sauter : fût, bonbonne ou engin garé (voir objet() du décor et des véhicules). */
export const CLE_RE = /^(fut|bonbonne|vehicule):[A-Za-z0-9:.,_-]{1,30}$/;
const color = int(0, COLORS.length - 1), len = int(0, MAX_REC), h32 = int(0, 0xffffffff), pos = tuple(num(-500, 500), num(-200, 500), num(-500, 500));

/** Champs d'un joueur et d'un fantôme dans 'S' (tableaux, pour tenir dans 4 Kio à 8 joueurs). */
export const P_FIELDS = ['id', 'name', 'color', 'score', 'st', 'ready', 'on', 'time', 'place', 'gain', 'half', 'ds', 'lat', 'kills', 'wins', 'len', 'hash', 'bad'];
export const G_FIELDS = ['id', 'owner', 'name', 'color', 'time', 'spawn', 'len', 'hash', 'dead', 'deadAt', 'kills', 'fini', 'bout', 'der'];
const P = tuple(id, str(1, 40), color, int(0, 9999), int(0, 5), int(0, 1), int(0, 1), sec, int(0, 8), int(0, 99), int(0, 1), ms, int(0, 9999), int(0, 999), int(0, 99), len, h32, str(0, 16));
const G = tuple(gid, id, str(1, 40), color, sec, spawn, len, h32, id0, sec, list(tuple(int(0, MAX_GHOSTS - 1), sec), MAX_GHOSTS), int(0, 1), pos, int(0, 4096 * 4096 - 1)); // kills : [rang de la victime dans G, seconde] ; fini : a tué la cible (sinon time = fin de l'enregistrement) ; bout : dernière position, à 0,1 m près

/** Les deux écarts d'un fantôme (au quart de seconde) en un seul nombre : l'état doit tenir dans 4 Kio. */
export const plieEcarts = L => L.slice(0, 2).reduce((n, t, i) => n + (Math.round(t * 4) + 1) * 4096 ** i, 0), deplieEcarts = n => [n % 4096, Math.floor(n / 4096)].filter(Boolean).map(x => (x - 1) / 4);
/** Messages des joueurs vers l'autorité. q : numéro d'une commande essentielle, répétée jusqu'à l'accusé 'ak'. */
export const C2A = {
  hello: { v: int(1, 999), name: str(0, 64), code: opt(re(CODE_RE)), token: opt(re(TOKEN_RE)) },
  hi: { v: int(1, 999), name: str(0, 64), q },
  bye: { q },
  ping: { c: num(0, 1e14), l: int(0, 9999) },
  ready: { b: bool, q },
  start: { era: opt(era), rounds: opt(int(1, 5)), q },
  ld: { r: int(1, 5), q },
  st: { s: state },
  fin: { r: int(1, 5), time: sec, len: int(16, MAX_REC), hash: h32, fini: opt(int(0, 1)), q }, // fini 0 : parcours rendu après la manche, sans avoir tué la cible
  out: { r: int(1, 5), q },
  gk: { g: gid, at: sec, q },
  gd: { g: gid, at: sec, q },
  hit: { to: id, p: pos, q },
  hk: { k: int(1, 1e9), ok: bool, q },
  bo: { k: re(CLE_RE), q },
  rc: { g: gid, i: int(0, MAX_CHUNKS - 1), n: int(1, MAX_CHUNKS), d: morceau(CHUNK) },
  rq: { g: gid, m: list(int(0, MAX_CHUNKS - 1), MAX_CHUNKS) },
};
/** Messages de l'autorité vers les joueurs. */
export const A2C = {
  welcome: { id, token: re(TOKEN_RE), code: re(CODE_RE), now: ms },
  err: { k: str(1, 20) },
  ak: { a: list(int(1, 1e9), 64) },
  pong: { c: num(0, 1e14), s: ms },
  ps: { a: list(tuple(id, state), MAX_PLAYERS) },
  hq: { k: int(1, 1e9), by: id, p: pos },
  be: { by: id, k: re(CLE_RE) }, // explosion en direct
  S: { e: int(1, 1e6), v: int(1, 1e9), a: ms, n: int(0, 9999), c: re(CODE_RE), h: id0, p: oneOf(Object.fromEntries(PHASES.map(x => [x, 1]))), r: int(0, 5), R: int(1, 5), E: era, sp: spawn0, o: list(spawn, 8), at: ms, dl: ms, u: ms, P: list(P, MAX_PLAYERS), G: list(G, MAX_GHOSTS) },
  rc: C2A.rc, rq: C2A.rq, bye: C2A.bye,
};
export function check(m, table) {
  if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string' || !Object.hasOwn(table, m.t)) return null;
  const s = table[m.t];
  for (const k of Object.keys(m)) if (k !== 't' && !Object.hasOwn(s, k)) return null;
  for (const k in s) { const has = Object.hasOwn(m, k); if (has ? !s[k](m[k]) : !s[k].opt) return null; }
  return m;
}
/** Texte reçu -> message valide ou null. */
export function decode(text, table, max = 8192) {
  if (typeof text !== 'string' || text.length > max) return null;
  try { return check(JSON.parse(text), table); } catch { return null; }
}
export const toObj = (fields, a) => { const o = {}; for (let i = 0; i < fields.length; i++) o[fields[i]] = a[i]; return o; };
export const toArr = (fields, o) => fields.map(f => o[f]);

export const ERRORS = {
  full: 'Ce salon est complet (8 joueurs).', code: 'Aucun salon ouvert avec ce code.', version: 'Tes amis et toi n’avez pas la même version du jeu. Recharge la page.',
  rooms: 'Trop de salons ouverts en ce moment. Réessaie dans quelques minutes.', rate: 'Trop de demandes. Attends une minute puis réessaie.', busy: 'Le serveur est plein. Réessaie plus tard.',
  bad: 'Message refusé par le serveur.', replaced: 'Cette partie a été reprise dans une autre fenêtre.', lost: 'Connexion perdue.', stop: 'Le serveur redémarre. Recrée un salon dans un instant.',
  rights: 'Ton accès à cette page ne permet pas de jouer en ligne. Demande au propriétaire un accès « Contributeur ».', none: 'Le mode en ligne n’est pas disponible ici.',
};

// ---------- état d'un joueur : 18 octets, 24 caractères ; au volant, 9 octets de plus (engin, orientation, volant et régime) ----------
const buf = new Uint8Array(27), pied = buf.subarray(0, 18), trois = [], dv = new DataView(buf.buffer), i16 = v => Math.max(-32768, Math.min(32767, Math.round(v) || 0));
/** t : chrono de la manche en secondes ; s : { pos, yaw, pitch, flags, weapon? (indice), health? }. */
export function packState(t, s) {
  dv.setUint32(0, Math.max(0, Math.min(4e9, Math.round(t * 1000) || 0)));
  dv.setInt16(4, i16(s.pos.x * 60)); dv.setInt16(6, i16(s.pos.y * 60)); dv.setInt16(8, i16(s.pos.z * 60));
  dv.setInt16(10, i16(Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)) * 10000)); dv.setInt16(12, i16(s.pitch * 10000));
  dv.setUint16(14, s.flags & 0xffff); buf[16] = s.weapon | 0; buf[17] = Math.max(0, Math.min(255, s.health ?? 100));
  if (!s.veh) return btoa(String.fromCharCode(...pied));
  buf[18] = Math.max(0, TYPES_PERMIS.indexOf(s.veh.type)) | (s.veh.couleur & 15) << 4; trois.length = 0; plie(s.veh.quat, trois); trois.push(etat(s.veh)); for (let i = 0; i < 4; i++) dv.setInt16(19 + i * 2, trois[i]);
  return btoa(String.fromCharCode(...buf));
}
const rb = new Uint8Array(27), rv = new DataView(rb.buffer);
/** Rend out = { t, x, y, z, yaw, pitch, flags, weapon, health }, ou null si hors de la carte. */
export function unpackState(txt, o = {}) {
  let b; try { b = atob(txt); } catch { return null; } const L = b.length; if (L !== 18 && L !== 27) return null;
  for (let i = 0; i < L; i++) rb[i] = b.charCodeAt(i);
  o.t = rv.getUint32(0) / 1000; o.x = rv.getInt16(4) / 60; o.y = rv.getInt16(6) / 60; o.z = rv.getInt16(8) / 60; o.yaw = rv.getInt16(10) / 10000; o.pitch = rv.getInt16(12) / 10000;
  o.flags = rv.getUint16(14); o.weapon = rb[16]; o.health = rb[17];
  if (L === 27) { const type = TYPES_PERMIS[rb[18] & 15]; if (!type) return null; for (let i = 0; i < 4; i++) trois[i] = rv.getInt16(19 + i * 2); o.veh = lisEtat(trois[3], { type, couleur: rb[18] >> 4, q: deplie(trois, 0, {}) }); } else o.veh = null;
  return Math.abs(o.x) > 420 || Math.abs(o.z) > 420 || o.y < -60 || o.y > 250 || o.t > 600 || Math.abs(o.pitch) > 1.6 ? null : o;
}

// ---------- enregistrements en morceaux ----------
export const chunk = (g, data, i) => ({ t: 'rc', g, i, n: chunksOf(data.length), d: data.slice(i * CHUNK, (i + 1) * CHUNK) });
/** Range les enregistrements, complets ou en cours de réception. meta : { id, len, hash }. */
export class RecStore {
  constructor(max = 48) { this.max = max; this.done = new Map(); this.part = new Map(); }
  put(g, data) { this.part.delete(g); this.done.delete(g); this.done.set(g, data); while (this.done.size > this.max) this.done.delete(this.done.keys().next().value); }
  /** Vrai si ce morceau termine l'enregistrement. */
  add({ g, i, n, d }) {
    if (this.done.has(g) || i >= n || (i < n - 1 ? d.length !== CHUNK : !d.length)) return false;
    let p = this.part.get(g);
    if (!p || p.n !== n) { this.part.set(g, p = { n, got: 0, a: new Array(n).fill(null) }); if (this.part.size > 16) this.part.delete(this.part.keys().next().value); }
    if (p.a[i] === null) { p.a[i] = d; p.got++; }
    if (p.got < n) return false;
    this.put(g, p.a.join('')); return true;
  }
  /** Données complètes et conformes à meta, sinon null (un contenu altéré est jeté, donc redemandé). */
  get(m) { const d = this.done.get(m.id); if (d === undefined) return null; if (d.length === m.len && hash(d) === m.hash) return d; this.done.delete(m.id); return null; }
  missing(m) { const p = this.part.get(m.id), n = chunksOf(m.len), a = []; for (let i = 0; i < n; i++) if (!p || p.n !== n || p.a[i] === null) a.push(i); return a; }
  got(g) { return this.done.has(g) ? 1e9 : this.part.get(g)?.got ?? 0; }
  keep(ids) { for (const m of [this.done, this.part]) for (const k of [...m.keys()]) if (!ids.has(k)) m.delete(k); }
  clear() { this.done.clear(); this.part.clear(); }
}
