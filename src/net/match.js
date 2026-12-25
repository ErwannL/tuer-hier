// Règles du match : pur (aucun minuteur, aucun réseau, l'heure est passée en argument). Utilisé par le serveur, et par l'hôte quand il n'y a pas de serveur.
import { ERAS, SPAWNS, MAP } from '../world/layout.js';
import { unpack } from '../game/recorder.js';
import { MAX_PLAYERS, MAX_GHOSTS, COLORS, STATUS, P_FIELDS, G_FIELDS, cleanName, toArr, toObj } from './protocol.js';

export const POINTS = [10, 7, 5, 4, 3, 2, 1, 1];
export const RULES = { rounds: 5, minPlayers: 2, desync: 2000, desyncEvery: 4000 };
/** Durées en ms (les essais les raccourcissent). minTime et slack en secondes. */
export const TIMING = { load: 20000, count: 4000, limit: 240000, finish: 20000, late: 700, check: 7000, result: 8000, grace: 15000, minTime: 4, slack: 0.4, slackMax: 2.5 };
/** Bornes de vraisemblance d'un parcours, larges exprès (dash, chute, faible nombre d'images). Mètres et secondes. */
export const PLAUSIBLE = { step: 5, second: 32, climb: 24, average: 18, spawnDist: 8, respawns: 12, fill: 0.6, extra: 20 };

/** Contrôle d'un parcours. Rend '' si plausible, sinon une raison courte. */
export function checkRun(data, time, spawnId) {
  let d; try { d = unpack(data); } catch { return 'illisible'; }
  const N = 6, HZ = 15, n = d.length / N, sp = SPAWNS[spawnId]?.pos;
  if (!sp || !Number.isInteger(n) || n < 2 || atob(data).length !== d.length * 2) return 'illisible';
  if (n > time * HZ + PLAUSIBLE.extra || n < time * HZ * PLAUSIBLE.fill - 4) return 'durée';
  const near = i => Math.hypot(d[i] / 60 - sp[0], d[i + 1] / 60 - sp[1], d[i + 2] / 60 - sp[2]) < PLAUSIBLE.spawnDist;
  if (!near(0)) return 'départ';
  const win = new Float32Array(HZ), up = new Float32Array(HZ); let sum = 0, climb = 0, total = 0, respawns = 0;
  for (let k = 0; k < n; k++) {
    const i = k * N, x = d[i] / 60, y = d[i + 1] / 60, z = d[i + 2] / 60;
    if (Math.abs(x) > MAP.size / 2 + 10 || Math.abs(z) > MAP.size / 2 + 10 || y < -40 || y > 200 || Math.abs(d[i + 4]) > 16000 || d[i + 5] < 0 || d[i + 5] > 255) return 'hors carte';
    if (!k) continue;
    const j = i - N, dx = x - d[j] / 60, dy = y - d[j + 1] / 60, dz = z - d[j + 2] / 60; let h = Math.hypot(dx, dz), v = dy;
    if (Math.hypot(h, dy) > PLAUSIBLE.step) { if (!near(i) || ++respawns > PLAUSIBLE.respawns) return 'téléportation'; h = 0; v = 0; } // seul saut permis : le retour au point d'insertion
    const w = k % HZ; sum += h - win[w]; win[w] = h; climb += v - up[w]; up[w] = v; total += h;
    if (sum > PLAUSIBLE.second || climb > PLAUSIBLE.climb) return 'vitesse';
  }
  return total / Math.max(1, time) > PLAUSIBLE.average ? 'vitesse' : '';
}

const newPlayer = (id, name, color) => ({ id, name, color, score: 0, st: 0, ready: 0, on: 1, time: 0, place: 0, gain: 0, half: 0, ds: 0, lat: 0, kills: 0, wins: 0, len: 0, hash: 0, bad: '', offAt: 0, ok: false });
const WAIT = 0, LOAD = 1, LOADED = 2, RUN = 3, DONE = 4, OUT = 5;

export class Match {
  /** strict : une arrivée sans enregistrement valable ne compte pas (serveur). */
  constructor({ code, rng = Math.random, timing = {}, strict = true }) {
    this.code = code; this.rng = rng; this.T = { ...TIMING, ...timing }; this.strict = strict;
    this.epoch = 1; this.rev = 1; this.no = 0; this.hostId = ''; this.phase = 'lobby'; this.round = 0; this.rounds = RULES.rounds; this.era = 'nuit'; this.spawn = ''; this.order = [];
    this.at = this.deadline = this.until = 0; this.players = new Map(); this.ghosts = []; this.fresh = [];
  }
  #touch() { this.rev++; }
  #list(f) { const a = []; for (const p of this.players.values()) if (!f || f(p)) a.push(p); return a; }
  gid(id) { return `${this.no}.${this.round}.${id}`; }
  elapsed(now) { return (now - this.at) / 1000; }

  // ---------- présence ----------
  join(id, name, now) {
    let p = this.players.get(id);
    if (p) { if (!p.on) this.online(id, true, now); return ''; }
    if (this.players.size >= MAX_PLAYERS) return 'full';
    const base = cleanName(name), names = new Set(this.#list().map(p => p.name)); let n = base;
    for (let i = 2; names.has(n); i++) n = [...base].slice(0, 13).join('') + ' ' + i;
    const used = new Set(this.#list().map(p => p.color)); let c = COLORS.findIndex((_, i) => !used.has(i)); if (c < 0) c = 0;
    this.players.set(id, p = newPlayer(id, n, c));
    if (this.phase === 'load') p.st = LOAD; // le chargement n'est pas fini : il peut encore courir
    this.#electHost(); this.#touch(); return '';
  }
  online(id, on, now) {
    const p = this.players.get(id); if (!p || !!p.on === on) return;
    p.on = +on; p.offAt = on ? 0 : now;
    if (on && this.phase === 'load' && p.st === WAIT) p.st = LOAD;
    this.#electHost(); this.#touch();
  }
  leave(id) { if (this.players.delete(id)) { this.#electHost(); this.#touch(); } }
  #electHost() { if (this.fixedHost) { this.hostId = this.fixedHost; return; } if (!this.players.get(this.hostId)?.on) this.hostId = (this.#list(p => p.on)[0] ?? this.#list()[0])?.id ?? ''; }
  latency(id, ms) { const p = this.players.get(id); if (p) p.lat = Math.min(9999, ms); }

  // ---------- commandes des joueurs ----------
  ready(id, b) { const p = this.players.get(id); if (p && p.ready !== +b) { p.ready = +b; this.#touch(); } }
  /** Départ ou revanche. Rend '' ou une raison. */
  start(id, { era, rounds } = {}, now) {
    if (id !== this.hostId || (this.phase !== 'lobby' && this.phase !== 'podium')) return 'refus';
    if (this.#list(p => p.on).length < RULES.minPlayers) return 'joueurs';
    this.no = (this.no + 1) % 10000; this.round = 0; this.rounds = rounds ?? RULES.rounds; this.ghosts = []; this.fresh = [];
    if (era && ERAS[era]) this.era = era;
    const o = Object.keys(SPAWNS); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    this.order = o; for (const p of this.players.values()) { p.score = p.kills = p.wins = 0; }
    this.#nextRound(now); return '';
  }
  #nextRound(now) {
    this.round++; this.spawn = this.order[(this.round - 1) % this.order.length]; this.phase = 'load'; this.until = now + this.T.load; this.at = this.deadline = 0; this.fresh = [];
    for (const g of this.ghosts) { g.dead = ''; g.deadAt = 0; }
    for (const p of this.players.values()) Object.assign(p, { st: p.on ? LOAD : WAIT, time: 0, place: 0, gain: 0, half: 0, ds: 0, len: 0, hash: 0, bad: '', ok: false, ready: 0 });
    this.#touch();
  }
  loaded(id, r) { const p = this.players.get(id); if (p && r === this.round && this.phase === 'load' && p.st === LOAD) { p.st = LOADED; this.#touch(); } }
  /** Heure retenue : celle du joueur, corrigée si elle est trop belle par rapport à l'horloge de l'autorité. */
  #judge(p, t, now) { const e = this.elapsed(now); return Math.min(e, Math.max(t, e - Math.min(this.T.slackMax, this.T.slack + p.lat / 1000))); }
  finish(id, { r, time, len, hash }, now) {
    const p = this.players.get(id); if (!p || p.st !== RUN || r !== this.round || this.phase !== 'run') return;
    const e = this.elapsed(now), t = this.#judge(p, time, now);
    if (time > e + 1.5 || time < e - 10 || t < this.T.minTime) return this.#reject(p, 'temps');
    if (this.deadline && this.at + t * 1000 > this.deadline + 300) return;
    Object.assign(p, { st: DONE, time: Math.round(t * 1000) / 1000, len, hash });
    if (!this.deadline) this.deadline = Math.min(now + this.T.finish, this.at + this.T.limit);
    this.#touch();
  }
  giveUp(id, r) { const p = this.players.get(id); if (p && r === this.round && p.st === RUN && this.phase === 'run') { p.st = OUT; this.#touch(); } }
  #reject(p, why) { p.st = OUT; p.time = 0; p.ok = false; p.bad = why; if (!this.#list(p => p.st === DONE).length && this.phase === 'run') this.deadline = 0; this.#touch(); }
  /** Joueurs arrivés dont l'enregistrement manque encore. */
  awaiting() { return this.phase === 'run' || this.phase === 'check' ? this.#list(p => p.st === DONE && !p.ok) : []; }
  /** L'autorité a reçu un enregistrement entier et intact. */
  recording(id, data) {
    const p = this.players.get(id); if (!p || p.st !== DONE || p.ok) return;
    const why = checkRun(data, p.time, this.spawn); if (why) return this.#reject(p, why);
    p.ok = true; this.fresh.push({ id: this.gid(id), owner: id, name: p.name, color: p.color, time: p.time, spawn: this.spawn, len: p.len, hash: p.hash, dead: '', deadAt: 0 });
  }
  ghostKill(id, gid, t, now) {
    const p = this.players.get(id), g = this.ghosts.find(g => g.id === gid); if (!p || !g || g.dead || this.phase !== 'run' || (p.st !== RUN && p.st !== DONE)) return;
    g.dead = id; g.deadAt = Math.round(Math.max(0, this.#judge(p, t, now)) * 1000) / 1000; p.kills++;
    const o = this.players.get(g.owner); if (o && o !== p && o.score > 0) { o.score--; p.score++; } // « lui prend 1 point »
    this.#touch();
  }
  /** Un tir sur un ami est-il recevable ? L'ami touché confirme ensuite chez lui. */
  canHit(by, to, now) { const a = this.players.get(by), b = this.players.get(to); return !!a && !!b && a !== b && this.phase === 'run' && a.st === RUN && b.st === RUN && !!b.on && now >= a.ds && now >= b.ds - RULES.desync + RULES.desyncEvery; }
  desync(by, to, now) { if (!this.canHit(by, to, now)) return false; this.players.get(to).ds = now + RULES.desync; this.#touch(); return true; }

  // ---------- déroulé ----------
  tick(now) {
    for (const p of [...this.players.values()]) if (!p.on && now - p.offAt > this.T.grace) this.leave(p.id);
    const act = this.#list(p => p.st !== WAIT);
    switch (this.phase) {
      case 'load':
        if (now >= this.until || (act.length && act.every(p => p.st === LOADED || !p.on))) {
          this.phase = 'count'; this.at = now + this.T.count; this.until = this.at; for (const p of act) p.st = RUN; this.#touch();
        } break;
      case 'count': if (now >= this.at) { this.phase = 'run'; this.until = this.at + this.T.limit; this.#touch(); } break;
      case 'run': {
        const end = this.deadline || this.at + this.T.limit;
        if (!act.some(p => p.st === RUN) || now > end + this.T.late) { for (const p of act) if (p.st === RUN) p.st = OUT; this.phase = 'check'; this.until = now + this.T.check; this.#touch(); }
        break;
      }
      case 'check': if (!this.awaiting().length || now >= this.until) this.#score(now); break;
      case 'result': if (now >= this.until) { if (this.round >= this.rounds || this.#list(p => p.on).length < RULES.minPlayers) { this.phase = 'podium'; this.until = 0; this.#touch(); } else this.#nextRound(now); }
    }
  }
  #score(now) {
    if (this.strict) for (const p of this.awaiting()) this.#reject(p, 'parcours');
    this.#list(p => p.st === DONE).sort((a, b) => a.time - b.time).forEach((p, i) => {
      p.place = i + 1; p.half = +this.ghosts.some(g => g.time < p.time && !(g.dead && g.deadAt <= g.time)); // un fantôme abattu avant d'avoir tiré ne compte plus
      p.gain = p.half ? Math.ceil(POINTS[i] / 2) : POINTS[i]; p.score += p.gain; if (!i) p.wins++;
    });
    this.ghosts = [...this.ghosts, ...this.fresh].sort((a, b) => a.time - b.time).slice(0, MAX_GHOSTS); this.fresh = [];
    this.phase = 'result'; this.until = now + this.T.result; this.#touch();
  }

  // ---------- état absolu ----------
  snapshot(now) {
    return { t: 'S', e: this.epoch, v: this.rev, a: Math.round(now), n: this.no, c: this.code, h: this.hostId, p: this.phase, r: this.round, R: this.rounds, E: this.era, sp: this.spawn, o: this.order, at: Math.round(this.at), dl: Math.round(this.deadline), u: Math.round(this.until),
      P: this.#list().map(p => toArr(P_FIELDS, { ...p, ds: Math.round(p.ds) })), G: this.ghosts.map(g => toArr(G_FIELDS, g)) };
  }
  /** Relève de l'hôte : reprend le match à partir du dernier état reçu. */
  static restore(S, host, now, opts) {
    const m = new Match({ code: S.c, ...opts });
    Object.assign(m, { epoch: S.e + 1, rev: 1, no: S.n, phase: S.p, round: S.r, rounds: S.R, era: S.E, spawn: S.sp, order: [...S.o], at: S.at, deadline: S.dl, until: S.u, fixedHost: host, hostId: host });
    for (const a of S.P) { const p = { ...newPlayer(), ...toObj(P_FIELDS, a) }; if (!p.on) p.offAt = now; m.players.set(p.id, p); }
    m.ghosts = S.G.map(a => toObj(G_FIELDS, a));
    if (m.phase === 'check') m.until = Math.max(m.until, now + 3000);
    if (m.phase === 'load') m.until = Math.max(m.until, now + 5000);
    return m;
  }
}
export { STATUS };
