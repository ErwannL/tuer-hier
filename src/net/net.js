// Client réseau : createNet(ctx). Une seule logique de jeu, que l'autorité soit un serveur ou l'un des joueurs.
import { ERAS } from '../world/layout.js';
import { Emitter } from '../core/emitter.js';
import { Match, RULES, readGhost } from './match.js';
import { ECART, destins, lieuDe } from './causality.js';
import { Authority, NAV } from './authority.js';
import { detect } from './transports.js';
import { Interp } from './interp.js'; import { coud, decoud, validVeh } from '../vehicles/trace.js';
const decoupe = d => { const { data, veh, acts } = decoud(d); return { data, ...(veh && validVeh(veh) ? { veh } : null), ...(acts ? { acts } : null) }; };
import { VERSION, HZ, CHUNK, MAX_REC, CLE_RE, COLORS, ERRORS, STATUS, P_FIELDS, C2A, A2C, check, cleanCode, cleanName, makeCode, hash, chunk, packState, unpackState, toObj, RecStore } from './protocol.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const clock = () => performance.timeOrigin + performance.now();
const RACING = { count: 1, run: 1 };

/** opts (essais) : { env, force:'room'|'ws'|'sse'|'local', timing, rng, nav } */
export function createNet(ctx = {}, opts = {}) { return new Net(ctx, opts); }

class Net {
  #ev = new Emitter(); #env; #opts; #det = null; #link = null; #bus = null; #auth = null; #store = new RecStore(48); #S = null; #q = 0; #pend = new Map(); #off = 0; #target = 0; #samples = []; #pings = 0; #pingAt = 0; #rtt = 0; #timer = 0;
  #ecarts = new Map(); #next = 0; #flags = 0; #trail = []; #interp = new Map(); #mine = null; #reqs = new Map(); #heard = new Map(); #loadKey = ''; #loadAt = 0; #n = -1; #seenAt = 0; #gone = 0; #bye = false; #hiAt = 0; #gen = 0; #lastHost = ''; #busy = false; #tmp = {}; #serving = new Set(); #dest = null; #destNav = true; #rendu = ''; #fin = null; #nav; #claims = new Map();
  /** Identifiant du joueur local, code du salon, joueurs (objets stables), fantômes de la manche. */
  id = ''; code = ''; players = []; ghosts = []; phase = null; round = 0; rounds = RULES.rounds; era = 'nuit'; spawn = ''; status = 'off'; transport = null; why = ''; name = 'Agent';

  constructor(ctx, opts) {
    this.ctx = ctx; this.#opts = opts; this.#nav = opts.nav ?? NAV;
    this.#env = opts.env ?? { location: globalThis.location, fetch: globalThis.fetch?.bind(globalThis), WebSocket: globalThis.WebSocket, EventSource: globalThis.EventSource, BroadcastChannel: globalThis.BroadcastChannel, get claude() { return globalThis.claude; } };
    globalThis.addEventListener?.('pagehide', () => { if (this.#link || this.#bus) this.leave(); });
  }
  on(ev, fn) { return this.#ev.on(ev, fn); }
  get me() { return this.players.find(p => p.me) ?? null; }
  get isHost() { return !!this.me?.host; }
  /** Aller-retour vers l'autorité, en ms (0 chez l'hôte). */
  get latency() { return Math.round(this.#rtt); }
  /** Heure commune du salon, en ms. */
  now() { return clock() + this.#off; }
  /** Chrono de la manche en secondes ; négatif pendant le décompte. À recopier dans ctx.clock.t : tout le monde partage la même cible. */
  raceTime() { return this.#S && this.#S.at && (RACING[this.phase]) ? (this.now() - this.#S.at) / 1000 : 0; }
  /** Secondes restantes avant la fin de la manche (20 s après la première arrivée), ou null. */
  get deadline() { return this.phase === 'run' && this.#S.dl ? Math.max(0, (this.#S.dl - this.now()) / 1000) : null; }

  /** Quel transport marche ici ? Résultat gardé en mémoire ; available(true) refait l'essai. */
  async available(again) {
    if (!this.#det || again) this.#det = detect(this.#env, this.#opts.force);
    const d = await this.#det; this.transport = d.transport; this.why = d.why; return { transport: d.transport, why: d.why };
  }
  create({ name } = {}) { return this.#enter({ name, create: true }); }
  join({ code, name } = {}) { return this.#enter({ name, code }); }
  /** Rend { ok:true, code } ou { ok:false, why }. Ne lève jamais d'exception. */
  async #enter({ name, code, create }) {
    if (this.#busy) return { ok: false, why: 'Connexion déjà en cours.' };
    this.#busy = true;
    try {
      if (this.status !== 'off') await this.leave();
      if (!create && !(code = cleanCode(code))) return { ok: false, why: 'Un code de salon fait 4 lettres.' };
      const { transport, why } = await this.available(); if (!transport) { this.#det = null; return { ok: false, why }; }
      const gen = ++this.#gen; this.#reset(); this.name = cleanName(name); this.#setStatus('connecting');
      const t = (await this.#det).make();
      if (transport === 'ws' || transport === 'sse') await this.#openServer(t, code); else await this.#openPeers(t, code);
      if (gen !== this.#gen) return { ok: false, why: 'Annulé.' };
      this.#setStatus('on'); return { ok: true, code: this.code };
    } catch (e) { const k = e?.k ?? 'lost'; if (!e?.k) console.warn('[net]', e); this.#shut(); return { ok: false, why: ERRORS[k] ?? ERRORS.lost }; } finally { this.#busy = false; }
  }
  #reset() {
    this.#S = null; this.#q = Math.floor(Math.random() * 1e6); this.#pend.clear(); this.#off = this.#target = this.#rtt = this.#pings = this.#pingAt = 0; this.#samples = []; this.#store.clear(); this.#interp.clear(); this.#reqs.clear(); this.#heard.clear(); this.#claims.clear(); this.#dest = null; this.#rendu = ''; this.#fin = null;
    this.#loadKey = ''; this.#n = -1; this.#gone = 0; this.#bye = false; this.#mine = null; this.#lastHost = ''; this.players = []; this.ghosts = []; this.phase = null; this.round = 0; this.#seenAt = clock();
  }
  #setStatus(s, why = '') { if (this.status === s) return; this.status = s; this.#ev.emit('status', { status: s, why }); }
  #fatal(k) { if (this.status === 'off') return; const why = ERRORS[k] ?? ERRORS.lost; this.#shut(); this.#ev.emit('error', { code: k, why }); }
  #shut() { clearInterval(this.#timer); this.#timer = 0; this.#gen++; this.#link?.close(); this.#bus?.close(); this.#link = this.#bus = this.#auth = null; this.players = []; this.ghosts = []; this.phase = null; this.code = ''; this.#S = null; this.#setStatus('off'); }
  async leave() {
    if (this.status === 'off') return;
    if (this.#link) { if (this.#link.flush) this.#link.flush({ t: 'bye' }); else this.#link.send({ t: 'bye' }); } else if (this.#bus) this.#bus.send('*', { t: 'bye' });
    this.#shut();
  }

  // ---------- avec serveur ----------
  async #openServer(link, code) {
    this.#link = link; link.onmsg = m => this.#hear(m, 'srv'); link.ondown = () => this.#reconnect(link);
    const hello = { t: 'hello', v: VERSION, name: this.name }; if (code) hello.code = code;
    this.#welcome(await link.open(hello)); this.#run();
    if (!await this.#until(() => this.me, 6000)) throw Object.assign(new Error(), { k: 'lost' });
  }
  #welcome(w) { this.id = w.id; this.code = w.code; this.token = w.token; if (!this.#samples.length) this.#off = this.#target = w.now - clock(); this.#seenAt = clock(); }
  async #reconnect(link) {
    if (this.#link !== link || this.status !== 'on') return;
    this.#setStatus('reconnecting', ERRORS.lost); const end = clock() + (this.#opts.timing?.grace ?? 15000) * 0.95;
    for (let wait = 200; this.#link === link && clock() < end; wait = Math.min(3000, wait * 2)) {
      await sleep(wait); if (this.#link !== link) return;
      try { this.#welcome(await link.open({ t: 'hello', v: VERSION, name: this.name, code: this.code, token: this.token })); if (this.#link !== link) return link.close(); this.#pings = 0; this.#samples = []; for (const p of this.#pend.values()) p.at = 0; return this.#setStatus('on'); } catch (e) { if (e.k && e.k !== 'lost' && e.k !== 'rate') return this.#fatal(e.k); }
    }
    if (this.#link === link) this.#fatal('lost');
  }

  // ---------- entre joueurs ----------
  async #openPeers(bus, code) {
    this.#bus = bus; bus.onmsg = (f, to, m) => this.#wire(f, to, m); bus.onpresence = (f, s) => this.#state(f, s); bus.onfatal = k => this.#fatal(k);
    const T = this.#opts.timing ?? {};
    if (!code) {
      for (let i = 0; ; i++) { code = makeCode(this.#opts.rng); this.id = await bus.open(code); await sleep(T.probe ?? 900); if (!bus.others().length) break; await bus.close(); if (i > 4) throw Object.assign(new Error(), { k: 'rooms' }); }
      this.code = code; const m = new Match({ code, timing: this.#timing(), strict: false }); m.fixedHost = m.hostId = this.id; m.epoch = 1; m.join(this.id, this.name, this.now()); this.#run(); this.#host(m); this.#auth.push();
    } else {
      this.id = await bus.open(code); this.code = code; this.#run(); this.#hi();
      const t0 = clock(), alone = T.alone ?? 5000; let ok = false;
      while (!ok && clock() - t0 < 12000) { ok = await this.#until(() => this.me, 250); if (this.#refused) break; if (!ok && !bus.others().length && clock() - t0 > alone) break; }
      if (!ok) { const k = this.#refused || 'code'; this.#refused = ''; throw Object.assign(new Error(), { k }); }
    }
  }
  #refused = ''; #away = new Map();
  #timing() { return { check: 9000, slack: 2.5, ...this.#opts.timing }; } // des messages se perdent : plus de marge entre amis
  #hi() { this.#hiAt = clock(); this.#cmd({ t: 'hi', v: VERSION, name: this.name }); }
  #host(match) {
    const send = (to, m) => to === this.id ? this.#hear(m, this.id) : this.#bus?.send(to, m);
    this.#auth = new Authority({ match, now: () => this.now(), store: this.#store, gap: 180, beat: 1000, nav: this.#nav, send, broadcast: m => { this.#bus?.send('*', m); this.#hear(m, this.id); } });
    this.#auth.store = Object.assign(Object.create(this.#store), { keep: () => {} }); // le magasin est aussi celui du joueur
    this.#rtt = 0; this.#target = this.#off;
    for (const p of this.#pend.values()) p.at = p.n = 0; // envoyé à l'ancien hôte sans réponse (une arrivée, par exemple) : le nouvel hôte le traite lui-même
  }
  #wire(from, to, x) {
    const hostMsg = check(x, C2A), m = hostMsg ?? check(x, A2C); if (!m) return;
    if (m.t === 'rc') { this.#heard.set(m.g + '#' + m.i, clock()); this.#store.add(m); return; } // tout le monde écoute : un seul envoi sert à tous
    if (to !== '*' && to !== this.id) return;
    if (m.t === 'bye') { if (from === this.#S?.h) { this.#bye = true; } this.#auth?.receive(from, m); return; }
    if (m.t === 'rq') return this.#serve(m);
    if (hostMsg) { if (!this.#auth || m.t === 'hello' || m.t === 'st') return; if (m.t === 'hi' && m.v !== VERSION) return this.#bus.send(from, { t: 'err', k: 'version' }); const e = this.#auth.receive(from, m); if (e) this.#bus.send(from, { t: 'err', k: e }); return; }
    this.#hear(m, from);
  }
  /** Fournit les morceaux demandés, sauf ceux que quelqu'un vient d'envoyer. L'hôte et l'auteur répondent d'abord. */
  async #serve(m) {
    const d = this.#store.done.get(m.g); if (!d || this.#serving.has(m.g)) return;
    this.#serving.add(m.g); await sleep(this.#auth ? 20 : m.g.endsWith('.' + this.id) ? 150 : 400 + Math.random() * 500); this.#serving.delete(m.g);
    const t = clock(); for (const i of m.m) if (i * CHUNK < d.length && t - (this.#heard.get(m.g + '#' + i) ?? 0) > 700) { this.#heard.set(m.g + '#' + i, t); this.#bus?.send('*', chunk(m.g, d, i)); }
  }
  /** L'hôte a disparu ? Le premier joueur présent de la liste reprend le match avec le dernier état connu. */
  #watchHost(t) {
    const S = this.#S, b = this.#bus; if (!S) return;
    if (this.#auth) { // hôte : qui est encore là ?
      if (!b.connected()) return; const here = new Set(b.others()), M = this.#auth.match, now = this.now();
      for (const p of M.players.values()) if (p.id !== this.id) { if (here.has(p.id)) { this.#away.delete(p.id); M.online(p.id, true, now); } else if (!this.#away.has(p.id)) this.#away.set(p.id, t); else if (t - this.#away.get(p.id) > 1500) M.online(p.id, false, now); }
      return;
    }
    if (!b.connected()) { this.#gone = 0; this.#seenAt = t; return; }
    const here = new Set(b.others()), lost = this.#bye ? 0 : !here.has(S.h) ? 1500 : 6000 - (t - this.#seenAt) > 0 ? -1 : 0;
    if (lost < 0) { this.#gone = 0; return; }
    this.#gone ||= t; here.add(this.id); here.delete(S.h);
    const rank = S.P.filter(p => here.has(p[0])).findIndex(p => p[0] === this.id); if (rank < 0) { if (t - this.#gone > 12000) this.#fatal('lost'); return; }
    if (t - this.#gone < lost + rank * 2500) return;
    const now = this.now(), m = Match.restore(S, this.id, now, { timing: this.#timing(), strict: false, rng: this.#opts.rng });
    if (this.#bye) m.leave(S.h); else m.online(S.h, false, now);
    for (const p of m.players.values()) if (!here.has(p.id)) m.online(p.id, false, now);
    m.online(this.id, true, now); this.#bye = false; this.#gone = 0; this.#host(m); this.#auth.push();
  }

  // ---------- réception ----------
  #hear(m, from) {
    const peers = !!this.#bus, S = this.#S;
    if (peers && m.t !== 'S' && m.t !== 'err' && from !== S?.h) return;
    if (!peers || from === S?.h) this.#seenAt = clock();
    switch (m.t) {
      case 'S': {
        if (m.c !== this.code) return;
        if (peers) {
          if (m.h !== from) return;
          if (S) { if (m.e < S.e || (m.e === S.e && (m.h > S.h || (m.h === S.h && m.v < S.v)))) return; if (this.#auth && from !== this.id) this.#auth = null; } // un hôte plus récent : on lui rend la main
          this.#seenAt = clock(); this.#gone = 0; this.#bye = false;
        } else if (S && (m.v < S.v)) return;
        if (!this.#samples.length && from !== this.id) this.#off = this.#target = m.a - clock();
        this.#apply(m); break;
      }
      case 'ak': for (const q of m.a) this.#pend.delete(q); break;
      case 'pong': this.#sample(m); break;
      case 'ps': for (const [id, s] of m.a) if (id !== this.id) this.#state(id, s); break;
      case 'hq': this.#shotAt(m); break;
      case 'be': if (m.by !== this.id && this.phase === 'run') this.#ev.emit('boum', { id: m.by, k: m.k }); break;
      case 'rc': this.#store.add(m); break;
      case 'rq': if (this.#link) { const d = this.#store.done.get(m.g); if (d) for (const i of m.m) if (i * CHUNK < d.length) this.#link.send(chunk(m.g, d, i)); } break;
      case 'err': if (this.status === 'on') { if (!peers || from === S?.h) this.#fatal(m.k); } else { this.#refused = m.k; } break;
    }
  }
  #sample(m) {
    const t = clock(), rtt = t - m.c; if (rtt < 0 || rtt > 9999) return;
    const a = this.#samples; a.push({ rtt, off: m.s + rtt / 2 - t }); if (a.length > 12) a.shift();
    let b = a[0], sum = 0; for (const s of a) { if (s.rtt < b.rtt) b = s; sum += s.rtt; }
    this.#rtt = sum / a.length; this.#target = b.off; if (a.length < 3 || Math.abs(this.#target - this.#off) > 250 || !RACING[this.phase]) this.#off = this.#target;
  }
  #state(id, s) {
    if (!RACING[this.phase]) return; const o = unpackState(s, this.#tmp); if (!o) return;
    let i = this.#interp.get(id); if (!i) { if (!this.players.some(p => p.id === id)) return; this.#interp.set(id, i = new Interp()); }
    if (i.push(o, this.raceTime())) this.#ev.emit('state', { id, s: { ...o } });
  }
  /** Interpolation intégrée : remplit out = { x, y, z, yaw, pitch, flags, weapon, health, vx, vy, vz } ; false si rien reçu. */
  remoteAt(id, out) { const i = this.#interp.get(id); return !!i && i.at(this.raceTime(), out); }
  #shotAt(m) {
    // validé chez la victime : le tireur devait nous voir près d'un endroit où nous étions il y a moins d'une seconde
    const t = clock(); let ok = false; for (const p of this.#trail) if (t - p.t < 1200 && Math.hypot(p.x - m.p[0], p.y - m.p[1], p.z - m.p[2]) < 3) { ok = true; break; }
    this.#cmd({ t: 'hk', k: m.k, ok });
  }

  // ---------- état absolu -> objets et événements ----------
  #apply(m) {
    const old = this.#S, changed = !old || m.v !== old.v || m.e !== old.e; this.#S = m; if (!changed) { for (let i = 0; i < m.P.length; i++) { const p = this.players.find(p => p.id === m.P[i][0]); if (p) p.latency = m.P[i][12]; } return; }
    const E = this.#ev, prev = new Map(this.players.map(p => [p.id, p])), was = new Map(this.players.map(p => [p.id, { ...p }])), phase0 = this.phase, round0 = this.round + '.' + old?.n;
    this.phase = m.p; this.round = m.r; this.rounds = m.R; this.era = m.E; this.spawn = m.sp;
    this.players = m.P.map(a => {
      const d = toObj(P_FIELDS, a), p = prev.get(d.id) ?? { id: d.id, me: d.id === this.id };
      return Object.assign(p, { name: d.name, color: COLORS[d.color], score: d.score, status: STATUS[d.st], ready: !!d.ready, online: !!d.on, time: d.time || null, place: d.place, gain: d.gain, half: !!d.half, alive: d.st !== 5, spectator: d.st === 0 && m.p !== 'lobby', kills: d.kills, wins: d.wins, latency: d.lat, desyncUntil: d.ds, rejected: d.bad, host: d.id === m.h });
    });
    const byId = new Map(this.players.map(p => [p.id, p]));
    for (const p of this.players) if (!was.has(p.id)) E.emit('join', { player: p }); else if (was.get(p.id).online !== p.online) E.emit(p.online ? 'back' : 'away', { player: p });
    for (const [id, p] of was) if (!byId.has(id)) { this.#interp.delete(id); E.emit('left', { player: p }); }
    if (this.#lastHost && this.#lastHost !== m.h) { for (const p of this.#pend.values()) p.at = 0; E.emit('host', { player: byId.get(m.h) ?? null, me: m.h === this.id }); } this.#lastHost = m.h;
    // fantômes : objets stables, enregistrement joint quand il est arrivé
    const og = new Map(this.ghosts.map(g => [g.id, g]));
    this.ghosts = m.G.map(a => { const d = readGhost(a, m.G), g = og.get(d.id) ?? { id: d.id, rec: null }; return Object.assign(g, { ownerId: d.owner, label: d.name, color: COLORS[d.color], mine: d.owner === this.id, time: d.time, spawn: d.spawn, len: d.len, hash: d.hash, alive: !d.dead, deadBy: d.dead, deadAt: d.deadAt, kills: d.kills, fini: d.fini, bout: d.bout, der: d.der }); }); this.#dest = null;
    if (m.p === 'load' && (phase0 !== 'load' || round0 !== m.r + '.' + m.n)) {
      Promise.resolve(this.#nav.navPrete(m.E) || this.#nav.chargeNav(m.E)).catch(e => console.warn('[nav]', m.E, e?.message ?? e));
      this.#interp.clear(); this.#claims.clear(); this.#ecarts.clear(); this.#trail.length = 0; this.#mine = this.#fin = null; this.#next = 0; this.#n = -1; this.#loadAt = clock(); this.#loadKey = m.n + '.' + m.r; this.#store.keep(new Set(this.ghosts.map(g => g.id)));
    }
    for (const g of this.ghosts) { const o = og.get(g.id); if (o && was && g.deadBy && !old.G.find(a => a[0] === g.id)?.[8]) E.emit('ghostDead', { ghost: g, by: byId.get(g.deadBy) ?? null, own: g.deadBy === g.ownerId }); }
    const first = !old?.P.some(a => a[4] === 4 && old.r === m.r && old.n === m.n);
    for (const p of this.players) {
      const w = was.get(p.id); if (!w) continue;
      if (p.status === 'done' && w.status !== 'done' && (m.p === 'run' || m.p === 'check')) E.emit('finish', { player: p, first: first && this.players.every(x => !x.time || x.time >= p.time), time: p.time });
      if (p.desyncUntil > (w.desyncUntil || 0)) E.emit('desync', { player: p, me: p.me, ms: Math.max(0, p.desyncUntil - this.now()) });
      if (p.me && p.rejected && !w.rejected) E.emit('rejected', { why: p.rejected });
    }
    if (phase0 !== m.p) { E.emit('phase', { phase: m.p, prev: phase0 }); if (m.p === 'result') E.emit('result', { round: m.r, rounds: m.R, last: m.r >= m.R, ranking: this.ranking(true) }); if (m.p === 'podium') E.emit('podium', { ranking: this.ranking() }); }
    if (m.p === 'check') this.#rends(m);
    if (old && !old.dl && m.dl) E.emit('deadline', { left: Math.max(0, (m.dl - this.now()) / 1000) });
    E.emit('room', this);
    if (this.#bus && !this.me && this.status === 'on' && clock() - this.#hiAt > 2000) this.#hi(); // oublié par un nouvel hôte
  }
  /** Manche finie sans avoir tué la cible : l'état du salon vaut demande de parcours (un message perdu est donc rattrapé par le suivant). Sans réponse du jeu, on le dit, pour ne pas faire attendre les autres. */
  #rends(m) {
    const me = this.me, k = m.n + '.' + m.r; if (me?.status !== 'out' || me.rejected || this.#rendu === k) return; this.#rendu = k;
    if (this.#fin) return this.#cmd({ ...this.#fin, fini: 0 }); // tir parti trop tard : le parcours est déjà en route, il vaut un inachevé
    this.#ev.emit('rendre', { round: m.r }); setTimeout(() => { if (!this.#mine && this.phase === 'check' && this.round === m.r) this.sendRecording(null, false); }, 600);
  }
  /** Classement : du match, ou de la manche si round vaut true. */
  ranking(round) { return [...this.players].sort((a, b) => round ? (a.place || 99) - (b.place || 99) || b.score - a.score : b.score - a.score || b.wins - a.wins || b.kills - a.kills); }

  // ---------- envoi ----------
  #cmd(m) { m.q = ++this.#q; this.#pend.set(m.q, { m, at: 0, n: 0 }); this.#resend(clock()); }
  #raw(m) { if (this.#auth) { const e = this.#auth.receive(this.id, m); if (e) this.#refused = e; } else if (this.#link) this.#link.send(m); else this.#bus?.send(this.#S?.h || '*', m); }
  #resend(t) { const rto = (this.#link ?? this.#bus)?.rto + this.#rtt; for (const [q, p] of this.#pend) if (t - p.at > rto) { p.at = t; if (++p.n > 40 || (this.#auth && p.n > 1)) this.#pend.delete(q); else this.#raw(p.m); } }
  setReady(b) { this.#cmd({ t: 'ready', b: !!b }); }
  /** Hôte seulement : départ, ou revanche depuis le podium. opts : { era?, rounds? }. Rend '' ou une raison lisible. */
  startMatch({ era, rounds } = {}) {
    if (!this.isHost) return 'Seul l’hôte lance la partie.'; if (this.players.filter(p => p.online).length < RULES.minPlayers) return 'Il faut au moins deux joueurs.';
    if (this.phase !== 'lobby' && this.phase !== 'podium') return 'Une partie est déjà en cours.';
    const m = { t: 'start' }; if (era && ERAS[era]) m.era = era; if (rounds) m.rounds = rounds; this.#cmd(m); return '';
  }
  /** Le niveau et les fantômes de la manche sont prêts chez nous. */
  loaded() { this.destins(); /* les trajets des inachevés sont longs à tracer (30 ms chacun) : pendant le chargement, pas au départ */ this.#cmd({ t: 'ld', r: this.round }); }
  /** À appeler à chaque image : ne part que 15 fois par seconde, sans perdre les flags brefs (tir, dash). s : { pos, yaw, pitch, flags, weapon?, health? }. */
  sendState(s) {
    if (!RACING[this.phase]) return; this.#flags |= s.flags; const t = clock(); if (t < this.#next) return; this.#next = Math.max(this.#next + 1000 / HZ, t - 100);
    const tr = this.#trail; let o = tr.length >= 20 ? tr.shift() : {}; o.t = t; o.x = s.pos.x; o.y = s.pos.y; o.z = s.pos.z; tr.push(o);
    if (this.me?.status !== 'run') return;
    const f = s.flags; s.flags = this.#flags; const x = packState(this.raceTime(), s); s.flags = f; this.#flags = 0;
    if (this.#bus) this.#bus.presence(x); else if (this.status === 'on') this.#link?.send({ t: 'st', s: x });
  }
  /** Cible tuée : annonce le temps et envoie le parcours (résultat de Recorder.finish(net.raceTime())). fini = false : réponse à 'rendre', le parcours de qui n'a pas tué la cible (null : rien à rendre). */
  sendRecording(rec, fini = true) {
    if (this.#mine || (fini ? this.phase !== 'run' || this.me?.status !== 'run' : this.phase !== 'check' || this.me?.status !== 'out')) return false;
    if (!rec?.data) { if (!fini) { this.#mine = 'rien'; this.#cmd({ t: 'out', r: this.round }); } return false; }
    const g = `${this.#S.n}.${this.round}.${this.id}`, d = this.#texte(rec); this.#mine = g; this.#store.put(g, d);
    this.#fin = { t: 'fin', r: this.round, time: Math.max(0, Math.min(600, rec.time)), len: d.length, hash: hash(d) }; this.#cmd(fini ? { ...this.#fin } : { ...this.#fin, fini: 0 });
    const n = Math.ceil(d.length / CHUNK); if (!this.#auth || this.#bus) for (let i = 0; i < n; i++) { const c = chunk(g, d, i); if (this.#bus) this.#bus.send('*', c); else this.#link.send(c); }
    return true;
  }
  /** Le parcours en texte. Trop long avec ses explosions et ses bris : on garde le parcours seul, il compte plus. */
  #texte(rec) { const d = coud(String(rec.data), rec.veh, rec.acts); return d.length <= MAX_REC ? d : coud(String(rec.data), rec.veh); }
  /**
   * Destins de la manche, calculés comme l'autorité : Map(id -> { mort: { t, by, live } | null, violet: t0 | null, traj, tir }), voir causality.js. live : abattu par un joueur ; sinon `by` est le fantôme qui refait ce meurtre à t.
   * Gardés jusqu'à la prochaine nouvelle ; rejoués aussi quand le graphe des violets finit d'arriver. Nos propres tirs comptent tout de suite, sans attendre l'accusé.
   */
  destins() {
    const pret = this.#nav.navPrete(this.era); if (this.#dest && this.#destNav === pret) return this.#dest; this.#destNav = pret;
    return this.#dest = destins(this.ghosts.map(g => { const t = g.deadBy ? null : this.#claims.get(g.id); return { id: g.id, time: g.time, fini: g.fini, bout: g.bout, kills: g.kills, dead: g.deadBy || (t != null ? this.id : ''), deadAt: t ?? g.deadAt, der: [...(g.der ?? []), ...(this.#ecarts.get(g.id) ?? []).filter(a => !g.der?.some(b => Math.abs(a - b) < ECART))] }; }),
      { era: this.era, lieu: lieuDe(id => this.ghosts.find(g => g.id === id)?.rec?.data), violet: this.#nav.violet });
  }
  ghostKilled(id) { const t = Math.max(0, this.raceTime()); if (!this.#claims.has(id)) this.#claims.set(id, t); this.#dest = null; this.#cmd({ t: 'gk', g: id, at: Math.min(600, t) }); }
  /** Tir au but sur un ami vivant : pos = point touché chez nous. */
  hitPlayer(id, pos) { const v = [pos.x, pos.y, pos.z]; if (v.every(Number.isFinite)) this.#cmd({ t: 'hit', to: id, p: v }); }
  /** Un fût, une bonbonne ou un engin garé vient de sauter par notre faute : les autres le voient sauter aussi. */
  /** Je viens de toucher un fantôme sans le tuer : il sort de sa course, chez tous. */
  ghostDerange(id) { if (this.phase !== 'run') return; const t = Math.round(Math.min(600, Math.max(0, this.raceTime())) * 4) / 4, L = this.#ecarts.get(id) ?? []; if (L.length > 1 || L.some(a => Math.abs(a - t) < ECART)) return; this.#ecarts.set(id, [...L, t]); this.#dest = null; this.#cmd({ t: 'gd', g: id, at: t }); }
  boum(k) { if (this.phase === 'run' && CLE_RE.test(k)) this.#cmd({ t: 'bo', k }); }
  /** Abandon de la manche (mort sans réapparition). */
  giveUp() { if (this.phase === 'run') this.#cmd({ t: 'out', r: this.round }); }
  send(type, d = {}) { switch (type) { case 'loaded': return this.loaded(); case 'ghostKilled': return this.ghostKilled(d.id); case 'hitPlayer': return this.hitPlayer(d.id, d.pos); case 'giveUp': return this.giveUp(); default: console.warn('[net] message inconnu', type); } }

  // ---------- battement (minuteur interne ; update est facultatif) ----------
  #run() { clearInterval(this.#timer); this.#timer = setInterval(() => this.update(), 50); }
  update() {
    if (!this.#timer) return; const t = clock();
    if (this.#off !== this.#target) { const d = this.#target - this.#off; this.#off += Math.abs(d) < 0.2 ? d : Math.max(-4, Math.min(4, d * 0.1)); }
    this.#auth?.tick(); if (!this.#timer) return;
    if (this.#bus) this.#watchHost(t); else if (this.status === 'on' && t - this.#seenAt > 7000) { this.#seenAt = t; const l = this.#link; l.close(); this.#reconnect(l); }
    if (!this.#timer) return;
    this.#resend(t);
    if (!this.#auth && this.#S && t > this.#pingAt && this.status !== 'reconnecting') { this.#pingAt = t + (this.#pings++ < 5 ? 250 : 2000); this.#raw({ t: 'ping', c: t, l: Math.min(9999, Math.round(this.#rtt)) }); }
    this.#fetchGhosts(t);
    if (this.phase === 'count') { const n = Math.ceil(-this.raceTime()); if (n !== this.#n && n > 0 && n <= 3) { this.#n = n; this.#ev.emit('countdown', { n }); } }
    if (this.#n !== 0 && this.#S?.at && RACING[this.phase] && this.raceTime() >= 0) { this.#n = 0; if (this.me?.status === 'run') this.#ev.emit('go', { late: this.raceTime() }); }
  }
  #fetchGhosts(t) {
    let miss = 0;
    if (this.#S && ['result', 'load', 'count'].includes(this.phase)) for (const g of this.ghosts) {
      if (g.rec) continue; const d = this.#store.get(g);
      if (d) { this.#dest = null; g.rec = { v: 1, era: this.era, spawn: g.spawn, name: g.label, time: g.time, ...decoupe(d) }; this.#reqs.delete(g.id); continue; }
      miss++; const got = this.#store.got(g.id), r = this.#reqs.get(g.id);
      if (!r) this.#reqs.set(g.id, { at: t - (this.#link ? 5000 : 0), got, n: 0 }); else if (r.got !== got) { r.got = got; r.at = t; }
      const q = this.#reqs.get(g.id); if (t - q.at > 900) { q.at = t; q.n++; const m = { t: 'rq', g: g.id, m: this.#store.missing(g) }; if (this.#link) this.#link.send(m); else this.#bus.send('*', m); }
    }
    if (this.#loadKey && this.phase === 'load' && (!miss || t - this.#loadAt > 8000)) {
      this.#loadKey = ''; if (this.#heard.size > 500) this.#heard.clear();
      this.#ev.emit('load', { round: this.round, rounds: this.rounds, era: this.era, spawn: this.spawn, ghosts: this.ghosts.filter(g => g.rec), missing: miss });
    }
  }
  async #until(f, ms) { const e = clock() + ms; while (clock() < e) { if (f()) return true; if (this.#refused || !this.#timer) return false; await sleep(20); } return !!f(); }
}
