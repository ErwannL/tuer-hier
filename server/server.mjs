// Serveur de TUER HIER : page statique + salons multijoueurs (WebSocket, ou SSE + POST). Tout est en mémoire : rien n'est écrit sur le disque.
// Réglages : HOST, PORT, DATA (non utilisé : aucune donnée conservée). Voir .env.example.
import http from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream, readFileSync, realpathSync, statSync } from 'node:fs'; import { readFile } from 'node:fs/promises';
import { dirname, extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream';
import { brotliCompress, constants as Z, gzip } from 'node:zlib'; import { promisify } from 'node:util';
import { WebSocketServer } from 'ws';
import { Match } from '../src/net/match.js';
import { Authority } from '../src/net/authority.js';
import { C2A, VERSION, check, decode, makeCode } from '../src/net/protocol.js';

const HERE = dirname(fileURLToPath(import.meta.url));
export const LIMITS = { rooms: 30, roomsPerIp: 6, conns: 260, perIp: 16, posts: 32, late: 6e7, opensPerMin: 60, createsPerMin: 10, missPerMin: 15, msgs: 70, burst: 260, bytes: 90000, bytesBurst: 400000, message: 8192, body: 65536 };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.avif': 'image/avif', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const HEADERS = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin',
};
/** Un foyer reçoit un réseau IPv6 /64 entier : ses adresses comptent pour une seule. Une IPv4 reste telle quelle. */
export function group(a) {
  const v4 = /(\d+\.){3}\d+$/.exec(a); if (v4 || !a.includes(':')) return v4?.[0] ?? a;
  const [h, t] = a.split('::'), x = h.split(':'); if (t !== undefined) { const y = t.split(':'); x.push(...Array(Math.max(0, 8 - x.length - y.length)).fill('0'), ...y); }
  return x.slice(0, 4).map(v => (parseInt(v, 16) || 0).toString(16)).join(':') + '::/64';
}
const now = () => performance.timeOrigin + performance.now(); // jamais de saut si l'horloge du PC est remise à l'heure

export async function startServer({ host = '127.0.0.1', port = 0, dist = join(HERE, '../dist'), base = '/tuer-hier', timing = {}, limits = {}, nav, log = () => {} } = {}) {
  const L = { ...LIMITS, ...limits }, rooms = new Map(), sessions = new Map(), conns = new Set(), tickets = new Map(), perIp = new Map(), posts = new Map(), rates = new Map();
  let closing = false;

  // ---------- limites ----------
  const rate = (ip, kind, max) => { const k = kind + ip, t = Date.now(); let r = rates.get(k); if (!r || t > r.end) rates.set(k, r = { n: 0, end: t + 60000 }); return ++r.n <= max; };
  const peek = (ip, kind, max) => { const r = rates.get(kind + ip); return !r || Date.now() > r.end || r.n < max; };
  /** Derrière un proxy de la même machine, la vraie adresse est la dernière de X-Forwarded-For (celle qu'il a ajoutée). */
  const ipOf = q => { const a = q.socket.remoteAddress ?? '?', f = q.headers['x-forwarded-for']; return group(f && /^(::ffff:)?127\.|^::1$/.test(a) ? String(f).split(',').pop().trim().slice(0, 45) : a); };

  // ---------- salons ----------
  function newRoom(ip) {
    let code; do code = makeCode(); while (rooms.has(code));
    const room = { code, ip, conns: new Map(), seq: 0, emptyAt: 0 }, match = new Match({ code, timing, strict: true });
    room.auth = new Authority({ match, now, nav, send: (id, m) => { const c = room.conns.get(id); if (c) push(c, JSON.stringify(m), m.t === 'pong'); }, broadcast: m => { const s = JSON.stringify(m), live = m.t === 'ps'; for (const c of room.conns.values()) push(c, s, live); } });
    rooms.set(code, room); return room;
  }
  function dropRoom(room) { rooms.delete(room.code); for (const [t, s] of sessions) if (s.room === room) sessions.delete(t); for (const c of [...room.conns.values()]) drop(c); }
  const late = () => { let n = 0; for (const c of conns) n += c.pending(); return n; };
  /** Une position en direct (ou un pong) est sautée si la liaison est engorgée ; une liaison bloquée est coupée, plus tôt si trop d'octets attendent en tout. */
  function push(c, s, live) { const n = c.pending(); if (live && n > 60000) return; if (n > 3e6 || (n > 3e5 && late() > L.late)) return drop(c); c.write(s); }
  /** Ferme poliment, puis coupe net : sans cela, un visiteur qui ne lit plus garderait en mémoire tout ce qui l'attend. */
  function end(c, bye, sock) { const cut = () => sock()?.resetAndDestroy(); if (c.pending() > 3e5) return cut(); bye(); setTimeout(cut, 1500).unref(); }
  /** Premier message : crée, rejoint ou reprend. Rend le message 'welcome' ou un code d'erreur. */
  function enter(c, m) {
    if (m.v !== VERSION) return 'version';
    const s = m.token && sessions.get(m.token); let room, id, token;
    if (s && s.room.auth.match.players.has(s.id)) {
      ({ room, id } = s); token = m.token; const old = room.conns.get(id); if (old) { push(old, '{"t":"err","k":"replaced"}'); old.room = null; drop(old); }
      room.auth.match.online(id, true, now());
    } else {
      if (m.code) { if (!peek(c.ip, 'm', L.missPerMin)) return 'rate'; room = rooms.get(m.code); if (!room) { rate(c.ip, 'm', L.missPerMin); return 'code'; } }
      else { let n = 0; for (const r of rooms.values()) n += r.ip === c.ip; if (rooms.size >= L.rooms || n >= L.roomsPerIp) return 'rooms'; if (!rate(c.ip, 'c', L.createsPerMin)) return 'rate'; room = newRoom(c.ip); }
      id = 'p' + ++room.seq; const e = room.auth.match.join(id, m.name, now()); if (e) return e;
      token = randomBytes(16).toString('hex'); sessions.set(token, { room, id });
    }
    c.room = room; c.id = id; c.token = token; room.conns.set(id, c); room.auth.sentAt = 0; return { t: 'welcome', id, token, code: room.code, now: now() };
  }
  function drop(c) {
    if (!conns.delete(c)) return; const n = perIp.get(c.ip) - 1; if (n > 0) perIp.set(c.ip, n); else perIp.delete(c.ip);
    const r = c.room; c.room = null; if (r && r.conns.get(c.id) === c) { r.conns.delete(c.id); r.auth.match.online(c.id, false, now()); } c.close();
  }
  function add(ip, c) {
    if (closing || conns.size >= L.conns) return 'busy'; if (!rate(ip, 'o', L.opensPerMin) || (perIp.get(ip) ?? 0) >= L.perIp) return 'rate';
    Object.assign(c, { ip, room: null, tokens: L.burst, bytes: L.bytesBurst, last: now(), bad: 0, at: now() }); conns.add(c); perIp.set(ip, (perIp.get(ip) ?? 0) + 1); return '';
  }
  /** Message d'un joueur déjà entré. size : octets reçus. */
  function receive(c, m, size) {
    const t = now(), dt = (t - c.last) / 1000; c.last = t; c.tokens = Math.min(L.burst, c.tokens + dt * L.msgs) - 1; c.bytes = Math.min(L.bytesBurst, c.bytes + dt * L.bytes) - size;
    if (c.tokens < 0 || c.bytes < 0) { c.tokens = Math.max(-50, c.tokens); if (++c.bad > 300) drop(c); return; }
    if (!m || m.t === 'hello' || m.t === 'hi') { if (++c.bad > 20) drop(c); return; }
    if (!c.room) return; const r = c.room; r.auth.receive(c.id, m);
    if (m.t === 'bye') { sessions.delete(c.token); drop(c); }
  }
  let beat = 0;
  const timer = setInterval(() => {
    const t = now(); beat++;
    for (const r of rooms.values()) {
      try { r.auth.relay(); r.auth.tick(); } catch (e) { log('salon fermé après une erreur : ' + e.stack); dropRoom(r); continue; }
      if (!r.auth.match.players.size) { r.emptyAt ||= t; if (t - r.emptyAt > 1000) dropRoom(r); } else r.emptyAt = 0;
    }
    if (beat % 15) return; // une fois par seconde
    for (const c of conns) { if (!c.room && t - c.at > 6000) drop(c); else if (c.idle?.(t)) drop(c); }
    for (const [k, x] of tickets) if (t > x.end) { tickets.delete(k); if (!x.c.res) drop(x.c); }
    const d = Date.now(); for (const [k, r] of rates) if (d > r.end) rates.delete(k);
    for (const [k, s] of sessions) if (!s.room.auth.match.players.has(s.id)) sessions.delete(k);
  }, 1000 / 15);

  // ---------- WebSocket ----------
  const wss = new WebSocketServer({ noServer: true, maxPayload: L.message, perMessageDeflate: false });
  function onSocket(ws, ip, sock) {
    let beatAt = now(), alive = true;
    const c = { pending: () => ws.bufferedAmount, write: s => { if (ws.readyState === 1) ws.send(s); }, close: () => end(c, () => ws.close(), () => sock), idle: t => { if (t - beatAt < 15000) return false; if (!alive) return true; alive = false; beatAt = t; ws.ping(); return false; } };
    ws.on('error', () => {}); ws.on('pong', () => { alive = true; });
    const e = add(ip, c); if (e) { c.write(JSON.stringify({ t: 'err', k: e })); return c.close(); }
    ws.on('message', (data, bin) => {
      const s = bin ? null : data.toString(), m = decode(s, C2A, L.message);
      if (c.room || m?.t !== 'hello') return receive(c, m, data.length);
      if (c.said) return; c.said = true; const w = enter(c, m); if (typeof w === 'string') { c.write(JSON.stringify({ t: 'err', k: w })); return drop(c); } c.write(JSON.stringify(w));
    });
    ws.on('close', () => drop(c));
  }

  // ---------- SSE + POST ----------
  const body = q => new Promise((ok, no) => { let n = 0; const a = []; q.on('data', d => { n += d.length; if (n > L.body) { no(413); q.destroy(); } else a.push(d); }); q.on('end', () => { try { ok({ j: JSON.parse(Buffer.concat(a).toString()), n }); } catch { no(400); } }); q.on('error', () => no(400)); });
  const json = (r, code, o) => { r.writeHead(code, { ...HEADERS, 'content-type': 'application/json', 'cache-control': 'no-store' }); r.end(JSON.stringify(o)); };
  async function api(path, q, r) {
    const ip = ipOf(q);
    if (q.method === 'POST') { const n = posts.get(ip) ?? 0; if (n >= L.posts) return json(r, 429, { k: 'rate' }); posts.set(ip, n + 1); r.on('close', () => { const k = posts.get(ip) - 1; if (k > 0) posts.set(ip, k); else posts.delete(ip); }); } // corps en cours de réception
    if (path === '/api/info' && (q.method === 'GET' || q.method === 'HEAD')) { let n = 0; for (const x of rooms.values()) n += x.conns.size; return json(r, 200, { ok: true, jeu: 'tuer-hier', version: VERSION, ws: true, salons: rooms.size, joueurs: n }); }
    if (path === '/api/open' && q.method === 'POST') {
      const { j } = await body(q), m = check(j, C2A); if (m?.t !== 'hello') return json(r, 400, { k: 'bad' });
      const early = []; let size = 0;
      const c = { res: null, pending: () => c.res ? c.res.writableLength : size, write: s => { if (c.res) c.res.write('data: ' + s + '\n\n'); else { early.push(s); size += s.length; } }, close: () => { if (c.res) end(c, () => c.res.end(), () => c.res.socket); }, idle: t => { if (t - c.last > 90000) return true; if (c.res && t - (c.ka ?? 0) > 12000) { c.ka = t; c.res.write(': .\n\n'); } return false; } };
      const e = add(ip, c); if (e) return json(r, 429, { k: e });
      const w = enter(c, m); if (typeof w === 'string') { drop(c); return json(r, w === 'code' ? 404 : 409, { k: w }); }
      const ticket = randomBytes(16).toString('hex'); tickets.set(ticket, { c, early, end: now() + 10000 }); return json(r, 200, { m: w, ticket });
    }
    if (path === '/api/sse' && q.method === 'GET') {
      const k = new URL(q.url, 'http://x').searchParams.get('k'), x = tickets.get(k); if (!x || !conns.has(x.c)) return json(r, 401, { k: 'lost' }); tickets.delete(k); // jeton à usage unique : il peut finir dans un journal sans danger
      r.writeHead(200, { ...HEADERS, 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' }); r.socket.setNoDelay(true);
      r.write(':' + ' '.repeat(2048) + '\n\n'); x.c.res = r; for (const s of x.early.splice(0)) x.c.write(s); r.on('close', () => drop(x.c)); r.on('error', () => {}); return;
    }
    if (path === '/api/send' && q.method === 'POST') {
      const { j, n } = await body(q), s = typeof j?.token === 'string' ? sessions.get(j.token) : null, c = s?.room.conns.get(s.id);
      if (!c) { if (s && j.m?.[0]?.t === 'bye') { s.room.auth.receive(s.id, { t: 'bye' }); sessions.delete(j.token); } return json(r, 401, { k: 'lost' }); } // l'au revoir peut arriver après la fermeture du flux
      if (!Array.isArray(j.m) || j.m.length > 20) return json(r, 400, { k: 'bad' });
      for (const m of j.m) receive(c, check(m, C2A), n / j.m.length); r.writeHead(204, HEADERS); return r.end();
    }
    json(r, 404, { k: 'bad' });
  }

  // ---------- fichiers ----------
  let root = null; try { root = realpathSync(dist); } catch { log('dist/ absent : lance « npm run build ».'); }
  const zip = new Map(), tags = new Map(), GZ = promisify(gzip), BR = promisify(brotliCompress);
  /** Version compressée d'un texte, faite une fois hors du fil principal : brotli si le navigateur le lit (15 % de moins), sinon gzip. */
  const presse = (f, tag, br) => { const k = (br ? 'b' : 'g') + f; let z = zip.get(k); if (z?.tag !== tag) { if (zip.size > 60) zip.clear(); zip.set(k, z = { tag, b: readFile(f).then(b => br ? BR(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }) : GZ(b, { level: 9 })) }); z.b.catch(() => zip.delete(k)); } return z.b; };
  /** Empreinte du contenu, calculée une fois par fichier : une mise à jour ne fait retélécharger que ce qui a changé. */
  function etag(f, st) { let t = tags.get(f); if (t?.at !== st.mtimeMs || t.size !== st.size) { if (tags.size > 500) tags.clear(); tags.set(f, t = { at: st.mtimeMs, size: st.size, tag: `"${createHash('sha256').update(readFileSync(f)).digest('base64url').slice(0, 22)}"` }); } return t.tag; }
  function file(path, q, r) {
    const no = (code = 404) => { r.writeHead(code, { ...HEADERS, 'content-type': 'text/plain; charset=utf-8' }); r.end(code === 404 ? 'Introuvable' : 'Refusé'); };
    if (q.method !== 'GET' && q.method !== 'HEAD') return no(405);
    let p; try { p = decodeURIComponent(path); } catch { return no(400); }
    if (/[\0\\]/.test(p) || p.split('/').some(x => x.startsWith('.'))) return no();
    if (p.endsWith('/')) p += 'index.html';
    let f, st; const inside = (dir, name) => { try { const x = realpathSync(join(dir, name)); if (x.startsWith(dir + sep) && (st = statSync(x)).isFile()) return x; } catch {} return null; };
    f = root && inside(root, p); if (!f && /^\/confidentialite\.(html|css)$/.test(p)) f = inside(realpathSync(HERE), p); if (!f) return no();
    const ext = extname(f).toLowerCase(), tag = etag(f, st);
    const h = { ...HEADERS, 'content-type': TYPES[ext] ?? 'application/octet-stream', etag: tag, vary: 'accept-encoding', 'cache-control': /^\/(assets\/p\/[\w-]+-[0-9a-f]{10}\.bin|js\/[\w-]+-[0-9A-Z]{8}\.js)$/.test(p) ? 'public, max-age=31536000, immutable' : 'no-cache' }; // nom qui contient l'empreinte : gardé pour toujours ; le reste est gardé, mais revérifié à chaque lancement : jamais deux versions mélangées
    if (q.headers['if-none-match']?.includes(tag)) { r.writeHead(304, h); return r.end(); }
    const ae = q.headers['accept-encoding'] ?? '', br = /\bbr\b/.test(ae); if (/\.(html|js|css|json|svg|txt)$/.test(ext) && st.size < 8e6 && (br || /\bgzip\b/.test(ae))) {
      return void presse(f, tag, br).then(b => { if (r.destroyed) return; r.writeHead(200, { ...h, 'content-encoding': br ? 'br' : 'gzip', 'content-length': b.length }); r.end(q.method === 'HEAD' ? undefined : b); }, () => { if (!r.headersSent) no(500); });
    }
    r.writeHead(200, { ...h, 'content-length': st.size }); if (q.method === 'HEAD') return r.end();
    pipeline(createReadStream(f), r, () => {}); // ferme le fichier même si le visiteur coupe en route
  }

  // ---------- aiguillage : le proxy peut garder ou retirer le préfixe ----------
  const local = u => { let p = u.split(/[?#]/)[0]; if (base && p.startsWith(base + '/')) p = p.slice(base.length); return p; };
  const server = http.createServer((q, r) => {
    const p = local(q.url); if (base && p === base) { r.writeHead(308, { location: base.slice(base.lastIndexOf('/') + 1) + '/' }); return r.end(); }
    if (!p.startsWith('/api/')) return file(p, q, r);
    api(p, q, r).catch(e => { if (!r.headersSent && !r.destroyed) json(r, typeof e === 'number' ? e : 500, { k: 'bad' }); if (typeof e !== 'number') log('api : ' + e.stack); });
  });
  server.headersTimeout = 60000; server.requestTimeout = 75000; server.keepAliveTimeout = 65000; server.maxHeadersCount = 60; // un navigateur ouvre des liaisons d'avance, muettes jusqu'à la première demande : il les ferme lui-même bien avant une minute
  server.on('upgrade', (q, s, head) => { s.on('error', () => {}); if (closing || local(q.url) !== '/api/ws') return s.end('HTTP/1.1 404 Not Found\r\nconnection: close\r\n\r\n'); wss.handleUpgrade(q, s, head, ws => onSocket(ws, ipOf(q), s)); });
  /** Une liaison muette trop longtemps est fermée sans un mot : une réponse 400 que personne n'a demandée serait prise pour celle de la demande suivante. */
  server.on('clientError', (e, s) => { if (e.code === 'ERR_HTTP_REQUEST_TIMEOUT' || e.code === 'ECONNRESET' || !s.writable || s._httpMessage) return s.destroy(); s.end('HTTP/1.1 400 Bad Request\r\nconnection: close\r\n\r\n'); });
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, host, ok); });

  return { port: server.address().port, rooms, conns, stats: () => ({ salons: rooms.size, liaisons: conns.size, memoire: process.memoryUsage().rss }),
    async close() {
      if (closing) return; closing = true; clearInterval(timer); for (const c of [...conns]) { c.write('{"t":"err","k":"stop"}'); drop(c); }
      rooms.clear(); sessions.clear(); await new Promise(ok => { const h = setTimeout(ok, 3000); server.close(() => { clearTimeout(h); ok(); }); setTimeout(() => server.closeAllConnections(), 300); });
    } };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { HOST = '127.0.0.1', PORT = '8080', BASE = '/tuer-hier' } = process.env, log = s => console.log(new Date().toISOString(), s);
  const s = await startServer({ host: HOST, port: Number(PORT), base: BASE.replace(/\/+$/, ''), log }); log(`TUER HIER : http://${HOST}:${s.port}/`);
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, async () => { log('arrêt'); await s.close(); process.exit(0); });
}
