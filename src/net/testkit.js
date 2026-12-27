// Outils d'essai (jamais importés par le jeu) : faux parcours, faux joueurs, fausse capacité `room`, EventSource pour Node.
import { SPAWNS } from '../world/layout.js';
import { Recorder, pack } from '../game/recorder.js';
import { createNet } from './net.js';
/** Faux trajets de violets (contrat de src/nav/index.js), sans graphe : purs, 8 à 10 s avant de tirer. */
export const FAUXNAV = { chargeNav: async () => {}, navPrete: () => true, violet: ({ gid, t0, p }) => { const T = Math.round((t0 + 8 + [...gid].reduce((n, c) => n + c.charCodeAt(0), 0) % 20 / 10) * 1000) / 1000; return { T, pts: Float32Array.of(t0, ...p, T - 3, p[0] + 20, p[1], p[2]), tir: [0, 0, 0] }; } };
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function until(f, ms = 8000, what = '') { const e = Date.now() + ms; while (Date.now() < e) { if (f()) return true; await sleep(10); } throw new Error('délai dépassé : ' + (what || f)); }
/** Durées raccourcies : une manche dure ~2,5 s. */
export const FAST = { load: 5000, count: 350, limit: 6000, finish: 1200, late: 300, check: 3000, rendre: 2000, result: 700, grace: 2500, minTime: 0.8, probe: 250, alone: 800 };
/** Avec pertes : un message perdu repart au bout de 0,6 s. Le temps de le répéter plusieurs fois, comme dans le vrai jeu ; ces attentes ne servent que s'il en manque un. */
export const LOSSY = { ...FAST, finish: 4000, check: 9000 };
export function pathAt(spawn, t, o = {}) { const s = SPAWNS[spawn].pos, k = Math.hypot(s[0], s[2]) || 1, d = Math.min(9 * t, k - 20); o.x = s[0] - s[0] / k * d; o.y = s[1]; o.z = s[2] - s[2] / k * d; return o; }
export function makeRec(spawn, time, era = 'nuit', name = 'x') { const r = new Recorder({ name, spawn, era }); for (let t = 0; t <= time; t += 1 / 60) r.sample(t, { pos: pathAt(spawn, t), yaw: t, pitch: 0, flags: 1 }); return r.finish(time); }
/** Long parcours incompressible, pour la charge : n positions. */
export function bigRec(spawn, time) { const r = makeRec(spawn, 1), s = SPAWNS[spawn].pos, n = Math.round(time * 15), a = new Int16Array(n * 6); for (let i = 0; i < n; i++) a.set([s[0] * 60 + Math.sin(i / 9) * 200, s[1] * 60, s[2] * 60 + Math.cos(i / 9) * 200 - 200, Math.random() * 6e4 - 3e4, Math.random() * 3000, 1], i * 6); r.time = time; r.data = pack(a); return r; }

/** Faux joueur : charge, court, tue la cible à plan(round) secondes (null = n'y arrive pas). */
export class Bot {
  static all = new Set();
  static stopAll = () => Promise.all([...Bot.all].map(b => b.stop()));
  constructor(opts, name, plan) {
    Bot.all.add(this);
    this.net = createNet({}, { timing: FAST, nav: FAUXNAV, ...opts }); this.name = name; this.plan = plan; this.log = []; this.states = 0; this.loads = []; const n = this.net;
    for (const e of ['status', 'join', 'left', 'away', 'back', 'host', 'phase', 'load', 'countdown', 'go', 'finish', 'deadline', 'ghostDead', 'desync', 'rejected', 'rendre', 'result', 'podium', 'error']) n.on(e, d => this.log.push([e, d]));
    n.on('state', () => this.states++);
    n.on('load', d => { this.loads.push({ round: d.round, spawn: d.spawn, missing: d.missing, ghosts: d.ghosts.map(g => ({ id: g.id, data: g.rec.data, time: g.time, fini: g.fini, ownerId: g.ownerId })) }); setTimeout(() => n.loaded(), 20); });
    n.on('go', d => { this.goAt = performance.now() - d.late * 1000; this.late = d.late; this.done = false; });
    if (opts.rend !== false) n.on('rendre', () => n.sendRecording(this.fin > 0 ? makeRec(n.spawn, this.fin, n.era) : null, false));
    this.t = setInterval(() => {
      if (n.phase !== 'run' && n.phase !== 'count') return; const t = n.raceTime(); if (n.me?.status !== 'run') return;
      n.sendState({ pos: pathAt(n.spawn, Math.max(0, t)), yaw: t, pitch: 0, flags: 1 }); this.tick?.(t); this.fin = t;
      const goal = this.plan?.(n.round); if (goal && t >= goal && !this.done) this.done = n.sendRecording(this.rec?.(n.spawn, t) ?? makeRec(n.spawn, t, n.era)); // refusé tant que l'annonce du départ n'est pas arrivée : on réessaie
    }, 16);
  }
  has(e, f = () => true) { return this.log.some(([k, d]) => k === e && f(d)); }
  count(e) { return this.log.filter(([k]) => k === e).length; }
  async stop() { Bot.all.delete(this); clearInterval(this.t); await this.net.leave(); }
  /** Coupure brutale, sans dire au revoir. */
  freeze() { clearInterval(this.t); }
}

/** Fausse salle claude : chaque page a son `claude`. loss : part des messages perdus ; lag : [min, max] ms. */
export class FakeHub {
  constructor({ loss = 0, lag = [5, 40] } = {}) { this.loss = loss; this.lag = lag; this.pages = new Set(); this.sent = 0; this.dropped = 0; this.big = 0; this.rate = 0; this.over = 0; }
  page({ allowed = true } = {}) {
    const hub = this, peer = Math.random().toString(36).slice(2).padEnd(16, 'x').slice(0, 16), rooms = new Map(), page = { peer, cut: false, rooms }; hub.pages.add(page); let win = [];
    const size = x => new TextEncoder().encode(JSON.stringify(x)).length;
    const room = { async join(name) {
      const L = { m: new Set(), r: new Set() }, P = new Set(), mine = {}; let snap = [], timer = null, alive = true;
      const peers = () => [...hub.pages].filter(p => p.rooms.has(name) && (!p.cut || p === page) && (!page.cut || p === page)).map(p => { const r = p.rooms.get(name); return r.peerObj; });
      const me = { L, peerObj: null, refresh: () => { me.peerObj = Object.freeze({ peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze({ ...mine }), updatedAt: Date.now() }); } }; me.refresh(); rooms.set(name, me);
      let last = new Map(); timer = setInterval(() => { if (!alive) return; const cur = new Map(peers().map(p => [p.peer, p.peer === peer ? { ...p, isMe: true, sameTab: true } : p])), ch = { peers: [...cur.values()], joined: [], left: [], updated: [] };
        for (const [k, p] of cur) { const l = last.get(k); if (!l) ch.joined.push(p); else if (l.presence !== p.presence) ch.updated.push(p); } for (const [k, p] of last) if (!cur.has(k)) ch.left.push(p);
        last = cur; snap = ch.peers; if (ch.joined.length + ch.left.length + ch.updated.length) for (const f of P) f(ch); }, 33);
      const api = { name, async emit(topic, data) {
        if (!L[topic]) throw { code: 'not_permitted' }; if (!allowed) throw { code: 'not_permitted' }; const n = size(data); hub.big = Math.max(hub.big, n); if (n > 4096) throw { code: 'invalid_argument' };
        const t = Date.now(); win = win.filter(x => t - x < 1000); win.push(t); hub.rate = Math.max(hub.rate, win.length); if (win.length > 80) { hub.over++; return; } if (page.cut) return;
        const text = JSON.stringify(data);
        for (const p of hub.pages) { const r = p.rooms.get(name); if (!r || p.cut) continue; hub.sent++; if (p !== page && Math.random() < hub.loss) { hub.dropped++; continue; } setTimeout(() => { if (p.cut) return; for (const f of r.L[topic]) f({ topic, data: JSON.parse(text), peer, by: null, isMe: p === page, sameTab: p === page, kind: 'viewer', guest: false }); }, hub.lag[0] + Math.random() * (hub.lag[1] - hub.lag[0])); }
      }, on(t, f) { L[t].add(f); return () => L[t].delete(f); }, async presence(p) { Object.assign(mine, p); if (size(mine) > 4096) throw { code: 'invalid_argument' }; me.refresh(); }, peers: () => snap, onPeers(f) { P.add(f); return () => P.delete(f); }, connected: () => !page.cut && snap.length > 0, onConnection: () => () => {},
        async leave() { alive = false; clearInterval(timer); rooms.delete(name); } };
      return api;
    } };
    page.env = { location: new URL('https://exemple.invalid/artifact/'), claude: { use: async n => n === 'room' ? room : null } }; return page;
  }
}

/** EventSource minimal pour Node. */
export class NodeEventSource {
  constructor(u) { this.a = new AbortController(); this.#run(u); }
  async #run(u) {
    try { const r = await fetch(u, { signal: this.a.signal }); if (!r.ok) throw 0; this.onopen?.(); const d = new TextDecoder(); let s = '';
      for await (const c of r.body) { s += d.decode(c, { stream: true }); let i; while ((i = s.indexOf('\n\n')) >= 0) { const b = s.slice(0, i); s = s.slice(i + 2); if (b.startsWith('data: ')) this.onmessage?.({ data: b.slice(6) }); } } } catch {}
    if (!this.closed) this.onerror?.();
  }
  close() { this.closed = true; this.a.abort(); }
}
export const nodeEnv = page => ({ location: new URL(page), fetch, WebSocket, EventSource: NodeEventSource });
