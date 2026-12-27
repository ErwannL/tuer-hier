// Autorité : relie les messages reçus aux règles du match. La même classe tourne sur le serveur et chez l'hôte.
import { RecStore, chunk } from './protocol.js';
import { chargeNav, navPrete, violet } from '../nav/index.js';

export const NAV = { chargeNav, navPrete, violet };

export class Authority {
  /** send(id, msg) ; broadcast(msg) ; now() en ms. gap : intervalle minimal entre deux états ; beat : battement ; nav : trajets des violets (les essais en donnent un faux). */
  constructor({ match, send, broadcast, now, store = new RecStore(24), gap = 80, beat = 1000, nav = NAV }) {
    Object.assign(this, { match, send, broadcast, now, store, gap, beat, nav }); match.nav = nav; match.lire = g => this.store.done.get(g); this.seen = new Map(); this.acks = new Map(); this.hits = new Map(); this.hitNo = 0; this.states = new Map(); this.sentRev = 0; this.sentAt = 0; this.asked = new Map(); this.round = ''; this.boums = new Map();
  }
  /** Message déjà validé par protocol.check. Rend '' ou un code d'erreur à renvoyer. */
  receive(id, m) {
    const M = this.match, now = this.now();
    if (m.q) {
      let a = this.acks.get(id); if (!a) this.acks.set(id, a = []); if (a.length < 64) a.push(m.q);
      let s = this.seen.get(id); if (!s) this.seen.set(id, s = new Set()); if (s.has(m.q)) return ''; s.add(m.q); if (s.size > 200) s.delete(s.values().next().value);
    }
    switch (m.t) {
      case 'hi': { const e = M.join(id, m.name, now); if (e) this.forget(id); return e; } // le refus peut se perdre en route : la même demande, répétée, le reçoit de nouveau
      case 'bye': M.leave(id); this.forget(id); break;
      case 'ping': M.latency(id, m.l); this.send(id, { t: 'pong', c: m.c, s: now }); break;
      case 'ready': M.ready(id, m.b); break;
      case 'start': M.start(id, m, now); break;
      case 'ld': M.loaded(id, m.r); break;
      case 'st': { const p = M.players.get(id); if (p && p.st === 3) this.states.set(id, m.s); break; }
      case 'fin': M.finish(id, m, now); this.#collect(id); break;
      case 'out': M.giveUp(id, m.r); break;
      case 'gk': M.ghostKill(id, m.g, m.at, now); break;
      case 'gd': M.ghostDerange(id, m.g, m.at, now); break;
      case 'hit': if (M.canHit(id, m.to, now) && this.hits.size < 64) { const k = ++this.hitNo; this.hits.set(k, { by: id, to: m.to, end: now + 1500 }); this.send(m.to, { t: 'hq', k, by: id, p: m.p }); } break;
      case 'hk': { const h = this.hits.get(m.k); if (h && h.to === id) { this.hits.delete(m.k); if (m.ok) M.desync(h.by, h.to, now); } break; }
      case 'bo': { const n = this.boums.get(id) ?? 0; if (M.phase === 'run' && M.players.get(id)?.st === 3 && n < 60) { this.boums.set(id, n + 1); this.broadcast({ t: 'be', by: id, k: m.k }); } break; }
      case 'rc': if (M.attend(id) && m.g === M.gid(id) && this.store.add(m)) this.#collect(id); break;
      case 'rq': this.serve(id, m); break;
    }
    return '';
  }
  serve(id, m) { const g = this.match.ghosts.find(g => g.id === m.g), d = g && this.store.get(g); if (d) for (const i of m.m) if (i * 3000 < d.length) this.send(id, chunk(m.g, d, i)); }
  #collect(id) { const M = this.match, p = M.players.get(id); if (!M.attend(id)) return; const d = this.store.get({ id: M.gid(id), len: p.len, hash: p.hash }); if (d) M.recording(id, d); }
  forget(id) { this.seen.delete(id); this.acks.delete(id); this.states.delete(id); }
  /** Positions en direct, regroupées en un message (transports avec serveur). */
  relay() { if (!this.states.size) return; const a = [...this.states]; this.states.clear(); this.broadcast({ t: 'ps', a }); }
  tick() {
    const M = this.match, now = this.now();
    // un enregistrement annoncé qui n'avance plus : on redemande ce qui manque
    for (const p of [...M.awaiting(), ...M.rendus()]) {
      this.#collect(p.id); if (!M.attend(p.id)) continue;
      const g = M.gid(p.id), got = this.store.got(g), a = this.asked.get(g);
      if (!a) this.asked.set(g, { got, at: now }); else if (a.got !== got) { a.got = got; a.at = now; } else if (now - a.at > 700) { a.at = now; this.send(p.id, { t: 'rq', g, m: this.store.missing({ id: g, len: p.len }) }); }
    }
    M.tick(now);
    const key = M.no + '.' + M.round + M.phase;
    if (key !== this.round) { this.round = key; if (M.phase !== 'lobby' && M.phase !== 'podium') this.#charge(M.era); if (M.phase === 'load') { this.asked.clear(); this.boums.clear(); this.states.clear(); this.store.keep(new Set(M.ghosts.map(g => g.id))); } }
    for (const [k, h] of this.hits) if (now > h.end) this.hits.delete(k);
    for (const [id, a] of this.acks) if (a.length) this.send(id, { t: 'ak', a: a.splice(0) });
    if ((M.rev !== this.sentRev && now - this.sentAt >= this.gap) || now - this.sentAt >= this.beat) this.push(now);
  }
  /** Le graphe de l'époque, au chargement de la manche (ou à la relève). Un échec ne bloque rien : on réessaie à la phase suivante, et au pire les violets de la manche ne tirent pas. */
  #charge(era) { if (!this.nav.navPrete(era)) Promise.resolve(this.nav.chargeNav(era)).catch(e => console.warn('[nav]', era, e?.message ?? e)); }
  push(now = this.now()) { this.sentRev = this.match.rev; this.sentAt = now; this.broadcast(this.match.snapshot(now)); }
}
