import { Greffier, validVeh } from '../vehicles/trace.js';
// Enregistrement d'un parcours et relecture : 15 positions par seconde, compacté en Int16 puis base64.
const HZ = 15, N = 6;
export const F = { ground: 1, sprint: 2, slide: 4, wall: 8, aim: 16, air: 32, dash: 64, fire: 128 };
export class Recorder {
  constructor(meta) { this.meta = meta; this.a = []; this.next = 0; this.pend = 0; /** Trajets en véhicule : voir src/vehicles/trace.js. */ this.veh = new Greffier(); }
  sample(t, s) { // s : { pos, yaw, pitch, flags } avec pos = pieds
    this.pend |= s.flags; const L = this.last, c = { t, x: s.pos.x, y: s.pos.y, z: s.pos.z, yaw: Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)), pitch: s.pitch };
    // Sous 15 images par seconde, les positions manquantes sont interpolées : le fantôme garde ainsi sa vraie vitesse. Un retour au départ reste un saut net.
    const jump = L && Math.hypot(c.x - L.x, c.y - L.y, c.z - L.z) > 4 + 60 * Math.min(t - L.t, .1); // après une mort (1,5 s sans mesure), 60 m d'écart sont bien un saut
    for (; this.next <= t && this.a.length < 9000 * N; this.next += 1 / HZ) {
      const k = !L || t <= L.t ? 1 : jump ? +(this.next + 1 / HZ > t) : Math.max(0, Math.min(1, (this.next - L.t) / (t - L.t))), m = q => L ? L[q] + (c[q] - L[q]) * k : c[q], dy = L ? Math.atan2(Math.sin(c.yaw - L.yaw), Math.cos(c.yaw - L.yaw)) : 0, yaw = L ? L.yaw + dy * k : c.yaw;
      this.a.push(m('x') * 60 | 0, m('y') * 60 | 0, m('z') * 60 | 0, Math.atan2(Math.sin(yaw), Math.cos(yaw)) * 10000 | 0, m('pitch') * 10000 | 0, this.pend); this.pend = 0;
    }
    this.last = c;
  }
  /** Le joueur vient d'abattre le fantôme `key` : ce parcours le refera à chaque relecture. */
  kill(key, t, c) { (this.kills ??= []).push({ k: key, t: Math.round(t * 1000) / 1000, ...(c ? { c } : null) }); }
  /** Un acte sur le monde (voir causalite.js). Une chose n'est faite qu'une fois. */
  act(a, k, t, c) { const A = this.acts ??= []; if (A.length < 160 && !A.some(x => x.a === a && x.k === k)) A.push({ a, k, t: Math.round(t * 1000) / 1000, ...(c ? { c } : null) }); }
  finish(time) { const veh = this.veh.rend(time); return { v: 1, ...this.meta, time, data: pack(Int16Array.from(this.a)), ...(this.kills ? { kills: this.kills } : null), ...(this.acts ? { acts: this.acts } : null), ...(veh ? { veh } : null) }; }
}
export function pack(i16) { const b = new Uint8Array(i16.buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
export function unpack(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer, 0, u.length >> 1); }
/** Lecteur : at(t, out) remplit out = { x, y, z, yaw, pitch, flags, vx, vy, vz, done }. */
export class Playback {
  constructor(rec) { this.rec = rec; this.d = unpack(rec.data); this.n = Math.floor(this.d.length / N); this.time = rec.time; }
  at(t, o = {}) {
    const d = this.d, f = Math.max(0, Math.min(t * HZ, this.n - 1)), i = Math.floor(f), j = Math.min(i + 1, this.n - 1), k = f - i, a = i * N, b = j * N;
    if (!this.n) return Object.assign(o, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, flags: 0, vx: 0, vy: 0, vz: 0, done: true });
    const L = q => (d[a + q] + (d[b + q] - d[a + q]) * k);
    o.x = L(0) / 60; o.y = L(1) / 60; o.z = L(2) / 60;
    let dy = (d[b + 3] - d[a + 3]) / 10000; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.yaw = d[a + 3] / 10000 + dy * k;
    o.pitch = L(4) / 10000; o.flags = d[a + 5];
    o.vx = (d[b] - d[a]) / 60 * HZ; o.vy = (d[b + 1] - d[a + 1]) / 60 * HZ; o.vz = (d[b + 2] - d[a + 2]) / 60 * HZ; o.done = t >= this.time;
    return o;
  }
}
/** Contrôle d'un enregistrement reçu d'un autre joueur ou lu dans la sauvegarde. */
export function validRecording(r) {
  return !!r && r.v === 1 && typeof r.data === 'string' && r.data.length < 120000 && /^[A-Za-z0-9+/]*={0,2}$/.test(r.data) && r.data.length % 4 === 0 && Number.isFinite(r.time) && r.time > 1 && r.time < 600 && typeof r.spawn === 'string' && typeof r.era === 'string' && String(r.name ?? '').length <= 24 && validVeh(r.veh);
}
/** Fantômes abattus pendant un parcours, relus avec méfiance : [{ k: clé, t: seconde }]. */
export const cleanKills = a => Array.isArray(a) ? a.filter(x => x && typeof x.k === 'string' && x.k.length <= 12 && Number.isFinite(x.t) && x.t >= 0).slice(0, 16).map(x => ({ k: x.k, t: x.t, ...(typeof x.c === 'string' && x.c.length <= 40 ? { c: x.c } : null) })) : [];

/** Marge avant le tir d'un fantôme sur la cible : une victime condamnée tombe toujours avant d'avoir tiré. */
const EARLY = .8;
/**
 * Causalité entre traces. rows : [{ key, time, alive, kills }] ; un parcours ne peut abattre qu'une trace plus ancienne.
 * Rend Map(row -> { t, by }) des traces condamnées. Abattre le tueur avant l'heure sauve sa victime.
 */
export function fates(rows) {
  const done = new Map(), out = new Map();
  const of = (g, depth) => {
    if (done.has(g)) return done.get(g); let best = null;
    if (depth < 32) for (const k of rows) if (k !== g && k.alive) for (const x of k.kills ?? []) if (x.k === g.key) { const t = Math.min(x.t, Math.max(0, g.time - EARLY)), f = of(k, depth + 1); if ((!f || f.t > t) && (!best || t < best.t)) best = { t, by: k }; }
    done.set(g, best); return best;
  };
  for (const g of rows) if (g.alive) { const f = of(g, 0); if (f) out.set(g, f); }
  return out;
}
