import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import net from 'node:net'; import { spawn } from 'node:child_process'; import { mkdtempSync, mkdirSync, readdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { WebSocket as WS } from 'ws';
import { group, startServer } from './server.mjs'; import { VERSION, chunk, hash } from '../src/net/protocol.js';
import { Bot, FAST, FAUXNAV, bigRec, makeRec, nodeEnv, sleep, until } from '../src/net/testkit.js';

const dir = mkdtempSync(join(tmpdir(), 'th-')), dist = join(dir, 'dist'); mkdirSync(join(dist, 'assets'), { recursive: true });
writeFileSync(join(dist, 'index.html'), '<!doctype html><script type="module" src="main.js"></script>'); writeFileSync(join(dist, 'main.js'), 'export {};' + ' '.repeat(5000)); writeFileSync(join(dist, 'assets/a b.webp'), 'x'); writeFileSync(join(dir, 'secret.txt'), 'SECRET'); writeFileSync(join(dist, '.env'), 'SECRET'); symlinkSync(join(dir, 'secret.txt'), join(dist, 'lien.txt'));
let open = []; const up = async o => { const s = await startServer({ dist, timing: FAST, nav: FAUXNAV, ...o }); open.push(s); return s; };
test.afterEach(async () => { await Bot.stopAll(); for (const s of open) await s.close(); open = []; }); test.after(() => rmSync(dir, { recursive: true }));
/** Proxy qui garde ou retire /tuer-hier (HTTP, SSE et WebSocket). */
async function proxy(port, strip, ws = true) {
  const path = u => strip ? u.replace(/^\/tuer-hier(?=\/)/, '') : u;
  const p = http.createServer((q, r) => { const x = http.request({ port, host: '127.0.0.1', path: path(q.url), method: q.method, headers: { ...q.headers, 'x-forwarded-for': '203.0.113.9' } }, y => { r.writeHead(y.statusCode, y.headers); y.pipe(r); }); x.on('error', () => r.destroy()); r.on('close', () => x.destroy()); q.pipe(x); });
  p.on('upgrade', (q, s, h) => { s.on('error', () => {}); if (!ws) return s.end('HTTP/1.1 400 Bad Request\r\n\r\n'); const x = net.connect(port, '127.0.0.1', () => { x.write(`GET ${path(q.url)} HTTP/1.1\r\n` + Object.entries(q.headers).map(([k, v]) => `${k}: ${v}\r\n`).join('') + '\r\n'); x.write(h); x.pipe(s); s.pipe(x); }); x.on('error', () => s.destroy()); s.on('close', () => x.destroy()); });
  await new Promise(k => p.listen(0, '127.0.0.1', k)); open.push({ close: () => { p.closeAllConnections(); p.close(); } }); return `http://127.0.0.1:${p.address().port}/tuer-hier/`;
}
async function lobby(page, n, force, plan) {
  const bots = Array.from({ length: n }, (_, i) => new Bot({ env: nodeEnv(page), force }, 'J' + i, plan?.(i))), r = await bots[0].net.create({ name: 'Hôte' }); assert.ok(r.ok, r.why);
  for (const b of bots.slice(1)) { const x = await b.net.join({ code: r.code.toLowerCase(), name: b.name }); assert.ok(x.ok, x.why); } await until(() => bots.every(b => b.net.players.length === n)); return { bots, code: r.code };
}

for (const [mode, strip] of [['ws', true], ['ws', false], ['sse', true], ['sse', false]]) test(`${mode} : 8 joueurs derrière un proxy qui ${strip ? 'retire' : 'garde'} le préfixe`, { timeout: 60000 }, async () => {
  const s = await up(), page = await proxy(s.port, strip, mode === 'ws'), { bots } = await lobby(page, 8, undefined, i => r => 1 + i * 0.08 + r * 0.03);
  assert.equal(bots[0].net.transport, mode, 'détection automatique'); assert.equal(bots[0].net.startMatch({ era: 'aube' }), ''); await until(() => bots.every(b => b.net.phase === 'podium'), 45000, 'podium');
  const g = bots.map(b => b.goAt), spread = Math.max(...g) - Math.min(...g), first = bots[0];
  for (const b of bots) { assert.equal(b.loads.length, 5); assert.deepEqual(b.loads, first.loads); assert.ok(b.loads.slice(1).every(l => l.ghosts.length === 8 && !l.missing)); assert.ok(b.states > 300, 'positions ' + b.states); assert.equal(b.net.era, 'aube'); assert.ok(!b.has('rejected'), JSON.stringify(b.log.find(x => x[0] === 'rejected'))); assert.deepEqual(b.net.players.map(p => p.score), first.net.players.map(p => p.score)); }
  assert.equal(bots.reduce((n, b) => n + b.net.me.wins, 0), 5); assert.ok(spread < 30, String(spread)); console.log(`  ${mode} : départs écartés de ${spread.toFixed(1)} ms, latence ${first.net.latency} ms, ${Math.round(bots[3].states / 7)} positions reçues par ami`);
});

test('ws : coupure courte puis reprise de la même place ; hôte parti : relève', { timeout: 40000 }, async () => {
  const s = await up(), page = `http://127.0.0.1:${s.port}/`, { bots } = await lobby(page, 3, 'ws', i => () => 1.9 + i * 0.1); bots[0].net.startMatch({ rounds: 2 }); await until(() => bots.every(b => b.net.phase === 'run'));
  const id = bots[1].net.id; for (const c of s.conns) if (c.id === id) c.close(); await until(() => bots[1].has('status', d => d.status === 'reconnecting')); await until(() => bots[1].net.status === 'on'); assert.equal(bots[1].net.id, id); await until(() => bots[1].net.me.status === 'done', 5000); assert.ok(bots[0].has('away') && bots[0].has('back'));
  await bots[0].stop(); await until(() => bots[1].net.isHost && bots[2].net.players.length === 2); await until(() => bots[1].net.phase === 'podium' && bots[2].net.phase === 'podium', 15000); assert.equal(bots[2].loads[1].ghosts.length, 3, 'les fantômes du partant restent'); await bots[1].stop(); await bots[2].stop(); await until(() => s.rooms.size === 0, 4000, 'salon vide supprimé');
});
test('sse : coupure courte puis reprise', { timeout: 20000 }, async () => {
  const s = await up(), { bots } = await lobby(`http://127.0.0.1:${s.port}/`, 2, 'sse'); const id = bots[1].net.id; for (const c of s.conns) if (c.id === id) c.res.destroy(); await until(() => bots[1].has('status', d => d.status === 'reconnecting')); await until(() => bots[1].net.status === 'on'); assert.equal(bots[1].net.id, id); bots[1].net.setReady(true); await until(() => bots[0].net.players[1].ready);
});

/** Client brut, pour tricher. */
class Raw { constructor(port, ip) { this.got = []; this.s = new WS(`ws://127.0.0.1:${port}/api/ws`, ip && { headers: { 'x-forwarded-for': ip } }); this.s.on('error', () => {}); this.s.on('message', d => this.got.push(JSON.parse(d))); this.up = new Promise(k => this.s.on('open', k)); this.closed = new Promise(k => this.s.on('close', k)); }
  send(m) { this.s.send(typeof m === 'string' ? m : JSON.stringify(m)); } get S() { return this.got.findLast(m => m.t === 'S'); } async enter(code, name = 'Tricheur') { await this.up; const m = { t: 'hello', v: VERSION, name }; if (code) m.code = code; this.send(m); await until(() => this.got[0]); return this.got[0]; } }
test('triche et messages hostiles', { timeout: 60000 }, async () => {
  const s = await up({ timing: { ...FAST, limit: 3000, minTime: 0.8 } }), { bots, code } = await lobby(`http://127.0.0.1:${s.port}/`, 2, 'ws', () => r => r === 1 ? 1.2 : null), c = new Raw(s.port), w = await c.enter(code, '<img src=x onerror=alert(1)>\u202e'); assert.equal(w.t, 'welcome');
  for (const bad of ['pas du json', '[]', '{}', '{"t":"S"}', '{"t":"ready","b":"oui"}', '{"t":"__proto__"}', '{"t":"start"}', '{"t":"hi","v":1,"name":"x"}']) c.send(bad);
  await sleep(150); assert.equal(bots[0].net.phase, 'lobby', 'un invité ne lance pas la partie'); bots[0].net.startMatch({ rounds: 3 });
  const round = async (r, f) => { await until(() => c.S?.r === r && c.S.p === 'load'); c.send({ t: 'ld', r }); await until(() => c.S.p === 'run' && c.S.r === r, 9000); await f(c.S); await until(() => ['result', 'podium'].includes(c.S.p), 9000); return c.S.P.find(p => p[0] === w.id); };
  const push = (S, time, rec, q) => { const g = `${S.n}.${S.r}.${w.id}`; c.send({ t: 'fin', r: S.r, time, len: rec.data.length, hash: hash(rec.data), q }); for (let i = 0; i * 3000 < rec.data.length; i++) c.send(chunk(g, rec.data, i)); };
  let p = await round(1, async S => { await sleep(1000); push(S, 0.1, makeRec(S.sp, 0.1 + 1), 1); }); assert.ok(p[17] || p[7] > 0.55, 'temps ramené à l’horloge du serveur : ' + p[7]);
  p = await round(2, async S => { await sleep(1100); const rec = makeRec(S.sp === 'quai' ? 'crete' : 'quai', 1.1); push(S, 1.1, rec, 2); }); assert.equal(p[17], 'départ'); assert.equal(p[9], 0);
  p = await round(3, async S => { await sleep(1100); c.send({ t: 'fin', r: S.r, time: 1.1, len: 400, hash: 5, q: 3 }); }); assert.equal(p[17], 'parcours', 'pas d’enregistrement, pas de points'); assert.ok(!c.S.G.some(g => g[1] === w.id && g[0].split('.')[1] !== '1'));
  const flood = new Raw(s.port); await flood.enter(code); for (let i = 0; i < 1500; i++) flood.send({ t: 'ready', b: i % 2 === 0 }); await Promise.race([flood.closed, sleep(4000).then(() => assert.fail('inondation non coupée'))]);
  const fat = new Raw(s.port); await fat.enter(code); fat.send('x'.repeat(20000)); await Promise.race([fat.closed, sleep(3000).then(() => assert.fail('message géant accepté'))]); assert.equal(bots[0].net.status, 'on');
});
test('limites par adresse, codes au hasard, salons', { timeout: 20000 }, async () => {
  const s = await up({ limits: { perIp: 5, missPerMin: 3, rooms: 2 } }), a = []; for (let i = 0; i < 4; i++) { const r = new Raw(s.port); a.push((await r.enter('AAAA')).k); } assert.deepEqual(a, ['code', 'code', 'code', 'rate']); await sleep(100);
  const k = []; for (let i = 0; i < 6; i++) { const r = new Raw(s.port); const w = await r.enter(); k.push(w.k ?? w.t); if (i < 2) continue; } assert.deepEqual(k.slice(0, 3), ['welcome', 'welcome', 'rooms']);
  const many = Array.from({ length: 6 }, () => new Raw(s.port)); await Promise.all(many.map(r => r.up)); await until(() => many.some(r => r.got[0]?.k === 'rate'));
  const j = await fetch(`http://127.0.0.1:${s.port}/api/open`, { method: 'POST', body: 'x'.repeat(70000) }).then(r => r.status, () => 413); assert.equal(j, 413); assert.equal((await fetch(`http://127.0.0.1:${s.port}/api/send`, { method: 'POST', body: '{"token":"x","m":[]}' })).status, 401); assert.equal((await fetch(`http://127.0.0.1:${s.port}/api/open`, { method: 'POST', body: '{' })).status, 400);
});
test('un seul visiteur (même réseau IPv6 /64) ne prend pas tous les salons ; corps POST retenus', { timeout: 20000 }, async () => {
  for (const [a, b] of [['203.0.113.9', '203.0.113.9'], ['::ffff:203.0.113.9', '203.0.113.9'], ['::1', '0:0:0:0::/64'], ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'], ['2001:0DB8:1:2::9', '2001:db8:1:2::/64'], ['2001:db8::1:2:3:4', '2001:db8:0:0::/64'], ['2001::1:2:3:4:5', '2001:0:0:1::/64'], ['2001:db8::', '2001:db8:0:0::/64'], ['?', '?']]) assert.equal(group(a), b);
  const s = await up(), k = []; for (let i = 0; i < 7; i++) { const w = await new Raw(s.port, `198.51.100.1, 2001:db8:1:2::${i + 1}`).enter(); k.push(w.k ?? w.t); } assert.deepEqual(k, [...Array(6).fill('welcome'), 'rooms']);
  assert.equal((await new Raw(s.port, '2001:db8:1:3::1').enter()).t, 'welcome', 'un autre visiteur joue');
  const slow = Array.from({ length: 32 }, () => { const q = http.request({ port: s.port, host: '127.0.0.1', path: '/api/send', method: 'POST', agent: false, headers: { 'x-forwarded-for': '192.0.2.1', 'content-length': 900 } }); q.on('error', () => {}); q.write('x'); return q; }), post = ip => fetch(`http://127.0.0.1:${s.port}/api/send`, { method: 'POST', body: '{"token":"x","m":[]}', headers: { 'x-forwarded-for': ip } }).then(r => r.status);
  await sleep(300); assert.equal(await post('192.0.2.1'), 429); assert.equal(await post('192.0.2.2'), 401); for (const q of slow) q.destroy(); await sleep(200); assert.equal(await post('192.0.2.1'), 401, 'places rendues');
});
test('visiteurs qui ne lisent plus : liaison vraiment coupée, mémoire bornée ; téléchargement interrompu : fichier refermé', { timeout: 20000 }, async () => {
  const s = await up({ limits: { late: 5e5 } }), { m, ticket } = await fetch(`http://127.0.0.1:${s.port}/api/open`, { method: 'POST', body: JSON.stringify({ t: 'hello', v: VERSION, name: 'x' }) }).then(r => r.json());
  const [c] = s.conns, room = c.room, es = http.get({ port: s.port, host: '127.0.0.1', path: '/api/sse?k=' + ticket, agent: false }); es.on('error', () => {}); await new Promise(k => es.on('response', r => { r.on('error', () => {}); r.pause(); k(); }));
  const sock = c.res.socket; for (let i = 0; i < 4000 && s.conns.size; i++) { room.auth.send(m.id, { t: 'x', d: 'x'.repeat(3000) }); if (i % 50 === 0) await sleep(1); } assert.equal(s.conns.size, 0); await until(() => sock.destroyed, 3000, 'flux SSE resté ouvert'); es.destroy();
  const a = new Raw(s.port), w = await a.enter(), b = new Raw(s.port); await b.enter(w.code); const [x, y] = s.conns; x.pending = () => 4e5; await sleep(1300); assert.equal(s.conns.size, 2, 'une liaison en retard, seule, est gardée'); y.pending = () => 4e5; await until(() => s.conns.size === 1, 3000, 'plafond commun');
  let n; try { n = () => readdirSync('/proc/self/fd').length; n(); } catch { return; } // compte les fichiers ouverts : Linux seulement
  writeFileSync(join(dist, 'gros.bin'), Buffer.alloc(8e6)); const n0 = n(); for (let i = 0; i < 20; i++) await new Promise(k => { const q = http.get({ port: s.port, host: '127.0.0.1', path: '/gros.bin', agent: false }, r => r.once('data', () => { r.destroy(); k(); })); q.on('error', () => {}); }); await until(() => n() < n0 + 5, 3000, 'fichiers restés ouverts');
});
test('fichiers : types, sécurité, traversée, préfixe', async () => {
  const s = await up(), u = `http://127.0.0.1:${s.port}`, raw = path => new Promise(k => http.get({ port: s.port, host: '127.0.0.1', path }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => k({ s: r.statusCode, b, h: r.headers })); }));
  for (const b of ['', '/tuer-hier']) { const r = await raw(b + '/'); assert.equal(r.s, 200); assert.match(r.h['content-security-policy'], /script-src 'self';/); assert.ok(!/unsafe/.test(r.h['content-security-policy'])); assert.equal((await raw(b + '/main.js')).h['content-type'], 'text/javascript; charset=utf-8'); assert.equal((await raw(b + '/assets/a%20b.webp')).h['content-type'], 'image/webp'); assert.equal((await raw(b + '/confidentialite.html')).s, 200); const i = await fetch(u + b + '/api/info'); assert.equal(i.status, 200); assert.equal((await i.json()).ok, true); }
  for (const p of ['/../secret.txt', '/..%2fsecret.txt', '/%2e%2e/secret.txt', '/assets/..%2f..%2fsecret.txt', '/..%5csecret.txt', '/lien.txt', '/.env', '/%00', '/server.mjs', '/assets', '/%']) { const r = await raw(p); assert.ok(r.s >= 400, p); assert.ok(!r.b.includes('SECRET'), p); }
  assert.equal((await raw('/tuer-hier')).h.location, 'tuer-hier/'); const e = (await raw('/main.js')).h.etag; assert.equal((await fetch(u + '/main.js', { headers: { 'if-none-match': e } })).status, 304); assert.equal((await fetch(u + '/main.js', { method: 'DELETE' })).status, 405);
});
test('charge : 12 salons pleins, 96 joueurs, longs enregistrements, < 120 Mo ; arrêt propre', { timeout: 90000 }, async () => {
  const code = `import { startServer } from ${JSON.stringify(fileURLToPath(new URL('./server.mjs', import.meta.url)))}; const s = await startServer({ limits: { perIp: 200, posts: 200, roomsPerIp: 12, opensPerMin: 1000, createsPerMin: 100 }, timing: { load: 6000, count: 300, limit: 9000, finish: 4000, late: 300, check: 6000, result: 800, minTime: 0.8 } }); console.log(s.port); let m = 0, c = process.cpuUsage(), t0 = Date.now(); setInterval(() => { m = Math.max(m, process.memoryUsage().rss); }, 100); process.on('SIGTERM', async () => { const u = process.cpuUsage(c); console.log(JSON.stringify({ rss: m / 1048576, cpu: (u.user + u.system) / 10 / (Date.now() - t0), rooms: s.rooms.size })); await s.close(); process.exit(0); });`;
  const f = join(dir, 'charge.mjs'); writeFileSync(f, code); const pr = spawn(process.execPath, [f], { stdio: ['ignore', 'pipe', 'inherit'] }); let out = ''; pr.stdout.on('data', d => out += d); await until(() => out.includes('\n')); const page = `http://127.0.0.1:${parseInt(out)}/`; out = '';
  const long = s => bigRec(s, 250).data; let sent = 0; const all = [];
  try {
    for (let r = 0; r < 12; r++) { const { bots } = await lobby(page, 8, r % 3 ? 'ws' : 'sse', i => () => 1 + i * 0.05); all.push(bots); for (const b of bots) b.rec = (sp, t) => { sent++; return makeRec(sp, t); }; }
    // transfert de gros morceaux en plus des positions : 96 × 60 Ko annoncés comme parcours (refusés ensuite pour durée incohérente)
    for (const [i, bots] of all.entries()) { if (i % 2) for (const b of bots) b.rec = (sp, t) => { sent++; return { ...makeRec(sp, t), data: long(sp) }; }; bots[0].net.startMatch({ rounds: 3 }); }
    await until(() => all.every(b => b.every(x => x.net.phase === 'podium')), 60000, 'podiums'); for (const [i, bots] of all.entries()) for (const b of bots) if (i % 2) assert.ok(b.has('rejected', d => d.why === 'durée')); else assert.equal(b.loads[2].ghosts.length, 8);
  } finally { pr.kill('SIGTERM'); } const code2 = await new Promise(k => pr.on('exit', k)); const m = JSON.parse(out.trim()); console.log(`  charge : ${m.rss.toFixed(0)} Mo au plus, ${m.cpu.toFixed(0)} % d’un cœur, ${sent} parcours envoyés`); assert.equal(code2, 0); assert.ok(m.rss < 120, m.rss + ' Mo'); await until(() => all[0][1].net.status !== 'on', 3000);
});
