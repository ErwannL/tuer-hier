// Transports interchangeables. Deux familles :
//  - avec serveur (ws, sse) : open(hello) -> message 'welcome' ; send(msg) ; onmsg(msg) ; ondown() ; close()
//  - entre joueurs (room, local) : open(nom) ; me ; send(à, msg) ; presence(texte) ; others() ; onmsg(de, à, msg) ; onpresence(de, texte) ; onfatal(code) ; connected() ; close()
import { A2C, check, decode, byteLength, MAX_MSG } from './protocol.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
export const withTimeout = (p, ms, v = null) => { let h; return Promise.race([Promise.resolve(p).catch(() => v), new Promise(r => { h = setTimeout(r, ms, v); })]).finally(() => clearTimeout(h)); };
const fail = k => Object.assign(new Error(k), { k });
/** Adresse relative à la page : marche dans n'importe quel sous-dossier. */
export const url = (env, path, ws) => { const u = new URL(path, env.location.href); u.search = u.hash = ''; if (ws) u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; return u; };

export class WsLink {
  kind = 'ws'; rto = 1200;
  constructor(env) { this.env = env; }
  open(hello) {
    return new Promise((ok, no) => {
      let up = false, over = false; const s = this.s = new this.env.WebSocket(url(this.env, 'api/ws', true).href);
      const end = k => { if (over) return; over = true; clearTimeout(h); try { s.close(); } catch {} if (up) { if (this.s === s) this.ondown?.(); } else no(fail(k)); };
      const h = setTimeout(end, 5000, 'lost'); this.kill = () => { over = true; clearTimeout(h); try { s.close(); } catch {} };
      s.onopen = () => s.send(JSON.stringify(hello));
      s.onmessage = e => { const m = decode(e.data, A2C, 16384); if (!m) return; if (up) return this.onmsg(m); if (m.t === 'welcome') { up = true; clearTimeout(h); ok(m); } else if (m.t === 'err') end(m.k); };
      s.onclose = s.onerror = () => end('lost');
    });
  }
  send(m) { if (this.s?.readyState === 1 && this.s.bufferedAmount < 300000) this.s.send(JSON.stringify(m)); }
  close() { this.kill?.(); this.s = null; }
}

/** Repli HTTP : EventSource pour recevoir, POST groupés (un seul à la fois) pour envoyer. */
export class SseLink {
  kind = 'sse'; rto = 1500;
  constructor(env) { this.env = env; this.q = []; }
  #post(path, body, extra) { return this.env.fetch(url(this.env, path).href, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000), ...extra }); }
  async open(hello) {
    this.close(); this.q.length = 0; this.busy = false;
    let r; try { r = await this.#post('api/open', hello); } catch { throw fail('lost'); }
    let j; try { j = await r.json(); } catch { throw fail('lost'); }
    if (!r.ok || !j.m) throw fail(typeof j.k === 'string' ? j.k : 'lost');
    const w = check(j.m, A2C); if (w?.t !== 'welcome') throw fail('version');
    this.token = w.token;
    await new Promise((ok, no) => {
      const u = url(this.env, 'api/sse'); u.search = 'k=' + encodeURIComponent(j.ticket);
      const es = this.es = new this.env.EventSource(u.href); let up = false; const h = setTimeout(() => es.onerror(), 6000);
      es.onopen = () => { up = true; clearTimeout(h); ok(); };
      es.onmessage = e => { const m = decode(e.data, A2C, 16384); if (m) this.onmsg(m); };
      es.onerror = () => { clearTimeout(h); es.close(); if (this.es !== es) return no(fail('lost')); this.es = null; if (up) this.ondown?.(); else no(fail('lost')); };
    });
    return w;
  }
  send(m) {
    if (m.t === 'st') this.q = this.q.filter(x => x.t !== 'st'); // seule la dernière position compte
    this.q.push(m); if (this.q.length > 200) this.q.shift(); this.#pump();
  }
  async #pump() {
    if (this.busy || !this.es) return; this.busy = true; const es = this.es;
    while (this.q.length && this.es === es) {
      const n = Math.min(12, this.q.length), m = this.q.slice(0, n); this.q.splice(0, n);
      try { const r = await this.#post('api/send', { token: this.token, m }); if (r.status === 401) throw 0; } catch { if (this.es === es) { es.close(); this.es = null; this.ondown?.(); } break; }
      await sleep(30);
    }
    if (this.es === es || !this.es) this.busy = false;
  }
  /** Dernier message en quittant la page. */
  flush(m) { if (this.token) try { this.#post('api/send', { token: this.token, m: [m] }, { keepalive: true }).catch(() => {}); } catch {} }
  close() { this.es?.close(); this.es = null; }
}

/** Artifact claude.ai : capacité `room`. Sujets déclarés : m (messages), r (morceaux). Budget : ~20 messages/s, le reste pour la présence. */
export class RoomBus {
  kind = 'room'; rto = 450; rate = 20;
  constructor(env, room) { this.env = env; this.room = room; this.q = []; this.tokens = 25; this.last = performance.now(); this.off = []; }
  async open(name) {
    try { this.r = await withTimeout(this.room.join('th-' + name.toLowerCase()), 12000); } catch { this.r = null; }
    if (!this.r) throw fail('lost');
    const r = this.r, dead = e => { if (this.r === r) this.onfatal?.(e?.code === 'not_permitted' ? 'rights' : 'lost'); };
    const hear = e => { if (e.sameTab || e.kind !== 'viewer' || !Array.isArray(e.data) || e.data.length !== 2) return; const [to, x] = e.data; if (typeof to !== 'string') return; this.onmsg(e.peer, to, x); };
    this.off = [r.on('m', hear, dead), r.on('r', hear, dead), r.onPeers(c => {
      for (const p of c.peers) if (p.sameTab) this.me = p.peer;
      for (const p of [...c.joined, ...c.updated]) if (!p.sameTab && typeof p.presence?.s === 'string') this.onpresence?.(p.peer, p.presence.s);
    }, dead)];
    for (let i = 0; i < 100 && !this.#self(); i++) await sleep(50); // notre étiquette arrive avec la première réponse de la salle
    if (!this.me) { this.close(); throw fail('lost'); }
    r.presence({ v: 1 }).catch(() => {});
    this.timer = setInterval(() => this.#pump(), 25); return this.me;
  }
  #self() { const p = this.r.peers().find(p => p.sameTab); if (p) this.me = p.peer; return p && this.r.connected(); }
  connected() { return !!this.r && this.r.connected(); }
  others() { return this.r ? this.r.peers().filter(p => !p.sameTab && p.kind === 'viewer').map(p => p.peer) : []; }
  send(to, m) {
    if (m.t === 'S') { const i = this.q.findIndex(x => x[1].t === 'S'); if (i >= 0) { this.q[i][1] = m; return; } } // l'état le plus récent remplace celui en attente
    const e = [to, m];
    if (m.t === 'rc') this.q.push(e); else { let i = this.q.findIndex(x => x[1].t === 'rc'); if (i < 0) i = this.q.length; this.q.splice(i, 0, e); } // les morceaux passent après
    if (this.q.length > 400) this.q.pop(); this.#pump();
  }
  #pump() {
    const t = performance.now(); this.tokens = Math.min(25, this.tokens + (t - this.last) / 1000 * this.rate); this.last = t;
    if (!this.r || !this.r.connected()) return;
    while (this.q.length && this.tokens >= 1) {
      const e = this.q.shift(); this.tokens--; if (byteLength(JSON.stringify(e)) > MAX_MSG) { console.warn('[net] message trop gros', e[1].t); continue; }
      this.r.emit(e[1].t === 'rc' ? 'r' : 'm', e).catch(x => { if (x?.code === 'not_permitted') this.onfatal?.('rights'); });
    }
  }
  presence(s) { this.r?.presence({ s }).catch(() => {}); }
  /** Vide la file (départ) puis quitte. */
  async close() { const r = this.r; if (!r) return; this.#pump(); this.r = null; clearInterval(this.timer); this.q.length = 0; for (const f of this.off) f?.(); await withTimeout(r.leave(), 2000); }
}

/** Essai sans réseau : BroadcastChannel entre deux fenêtres du même navigateur. */
export class LocalBus {
  kind = 'local'; rto = 400;
  constructor(env) { this.env = env; this.seen = new Map(); }
  async open(name) {
    this.me = 't' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
    this.c = new this.env.BroadcastChannel('tuer-hier.' + name);
    this.c.onmessage = e => {
      const d = e.data; if (!Array.isArray(d) || d.length !== 4 || typeof d[1] !== 'string' || typeof d[2] !== 'string' || d[1] === this.me) return;
      const [k, from, to, x] = d; if (k === 'x') { this.seen.delete(from); return; }
      const fresh = !this.seen.has(from); this.seen.set(from, performance.now()); if (fresh) this.#beat();
      if (k === 'm') this.onmsg(from, to, x); else if (k === 's' && typeof x === 'string') this.onpresence?.(from, x);
    };
    this.timer = setInterval(() => { this.#beat(); const t = performance.now(); for (const [id, at] of this.seen) if (t - at > 4500) this.seen.delete(id); }, 800);
    this.#beat(); return this.me;
  }
  #beat() { this.c?.postMessage(['b', this.me, '', 0]); }
  connected() { return !!this.c; }
  others() { return [...this.seen.keys()]; }
  send(to, m) { this.c?.postMessage(['m', this.me, to, m]); }
  presence(s) { this.c?.postMessage(['s', this.me, '', s]); }
  async close() { if (!this.c) return; clearInterval(this.timer); this.c.postMessage(['x', this.me, '', 0]); this.c.close(); this.c = null; this.seen.clear(); }
}

/** Choisit le meilleur transport. Rend { transport, why, make } ; transport vaut null si le multi est impossible. */
export async function detect(env, force) {
  const has = env.location && /^https?:$/.test(env.location.protocol);
  if (force === 'local' || (!force && env.location && /[?&]reseau=local\b/.test(env.location.search ?? ''))) {
    return env.BroadcastChannel ? { transport: 'local', why: 'Essai entre deux fenêtres de ce navigateur.', make: () => new LocalBus(env) } : { transport: null, why: 'Ce navigateur ne permet pas l’essai entre deux fenêtres.' };
  }
  if ((!force || force === 'room') && typeof env.claude?.use === 'function') {
    const room = await withTimeout(env.claude.use('room'), env.roomWait ?? 12000);
    return room ? { transport: 'room', why: 'Salon Claude : tes amis doivent avoir cette page ouverte.', make: () => new RoomBus(env, room) }
      : { transport: null, why: 'Le salon Claude ne répond pas. Il faut être connecté à claude.ai et avoir accès à cette page. Le mode carrière marche sans.' };
  }
  if (has && force !== 'room') {
    let info = null; try { const r = await env.fetch(url(env, 'api/info').href, { signal: AbortSignal.timeout(4000), cache: 'no-store' }); info = r.ok ? await r.json() : null; } catch {}
    if (info?.jeu === 'tuer-hier') {
      if (force !== 'sse' && info.ws && env.WebSocket && await wsWorks(env)) return { transport: 'ws', why: 'Serveur du jeu, liaison directe.', make: () => new WsLink(env) };
      if (force !== 'ws' && env.EventSource) return { transport: 'sse', why: 'Serveur du jeu, liaison de secours (un peu plus lente).', make: () => new SseLink(env) };
      return { transport: null, why: 'Le serveur répond, mais ce navigateur ou ce réseau bloque la liaison.' };
    }
    return { transport: null, why: 'Aucun serveur de jeu à cette adresse : seul le mode solo est disponible.' };
  }
  return { transport: null, why: 'Page ouverte depuis un fichier : le multijoueur a besoin d’un serveur ou de claude.ai.' };
}
/** Un proxy peut laisser passer le HTTP et bloquer les WebSockets : on ouvre vraiment avant de choisir. */
function wsWorks(env) {
  return new Promise(ok => { let s; const end = v => { clearTimeout(h); if (s) { s.onopen = s.onclose = s.onerror = null; try { s.close(); } catch {} } ok(v); }, h = setTimeout(end, 4000, false);
    try { s = new env.WebSocket(url(env, 'api/ws', true).href); s.onopen = () => end(true); s.onerror = s.onclose = () => end(false); } catch { end(false); } });
}
