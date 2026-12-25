import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from './protocol.js'; import { Match, PLAUSIBLE, POINTS, checkRun } from './match.js'; import { Interp } from './interp.js'; import { Authority } from './authority.js';
import { Bot, FakeHub, FAST, LOSSY, bigRec, makeRec, pathAt, sleep, until } from './testkit.js';
import { pack, unpack } from '../game/recorder.js';

test('protocole : codes, pseudos, état compact, validation stricte', () => {
  for (let i = 0; i < 500; i++) assert.match(P.makeCode(), /^[A-HJ-NP-RT-Y]{4}$/);
  assert.equal(P.cleanCode(' ab-cd '), 'ABCD'); assert.equal(P.cleanCode('ABIO'), null);
  assert.equal(P.cleanName('\u202e<b>\u0000 Zoé\u200b   Durand-Lachaise </b>'), '<b> Zoé Durand-L'); assert.equal(P.cleanName('\u200b \ud800'), 'Agent');
  const o = P.unpackState(P.packState(12.345, { pos: { x: -132.2, y: 14.1, z: 88.8 }, yaw: 9, pitch: -0.5, flags: 131, weapon: 2, health: 64 }));
  assert.ok(Math.abs(o.x + 132.2) < 0.02 && Math.abs(o.yaw - (9 - 2 * Math.PI)) < 1e-3); assert.deepEqual([o.t, o.flags, o.weapon, o.health], [12.345, 131, 2, 64]);
  assert.equal(P.unpackState('A'.repeat(23)), null);
  const ok = m => P.check(m, P.C2A) !== null;
  assert.ok(ok({ t: 'ready', b: true, q: 3 }));
  for (const m of [null, [], 'x', { t: 'nop' }, { t: '__proto__' }, { t: 'constructor' }, { t: 'ready' }, { t: 'ready', b: 1 }, { t: 'ready', b: true, x: 1 }, { t: 'fin', r: 1, time: NaN, len: 20, hash: 1 }, { t: 'fin', r: 9, time: 5, len: 20, hash: 1 }, { t: 'hit', to: 'p1', p: [1, 2, 1e9] }, { t: 'rc', g: '1.1.p1', i: 0, n: 1, d: '<script>' }, { t: 'rc', g: '1.1.p1', i: 99, n: 100, d: 'AA' }, { t: 'start', era: 'toString' }, { t: 'S' }, JSON.parse('{"t":"ready","b":true,"__proto__":1}')]) assert.ok(!ok(m), JSON.stringify(m));
  assert.equal(P.decode('{"t":"ready","b":true}' + ' '.repeat(9000), P.C2A), null);
});

test('protocole : l’état du match tient dans un message room au pire des cas', () => {
  const big = '😀'.repeat(13) + ' 2', id = i => 'k3v6q2rt7wacd4f' + i;
  const m = new Match({ code: 'ABCD' }); for (let i = 0; i < 8; i++) m.join(id(i), big, 0);
  const S = m.snapshot(1.7e12); S.sp = 'labyrinthe'; S.o = ['quai', 'labyrinthe', 'crete', 'debris', 'hangar', 'foret', 'ravin', 'barrage']; S.at = S.dl = S.u = S.a; S.E = 'crepuscule';
  S.P.forEach((p, i) => { p[1] = big; p[3] = 9999; p[7] = 239.999; p[11] = S.a; p[12] = 9999; p[15] = 64000; p[16] = 0xffffffff; if (i > 6) p[17] = 'téléportation'; });
  S.G = S.P.map((p, i) => [`9999.5.${id(i)}`, id(i), big, i, 239.999, 'labyrinthe', 64000, 0xffffffff, id(i), 239.999]);
  assert.ok(P.check(S, P.A2C)); const n = P.byteLength(JSON.stringify(['*', S])); assert.ok(n <= P.MAX_MSG, n + ' octets'); console.log('  état maximal :', n, 'octets');
});

test('enregistrement de 60 Ko : découpe, désordre, pertes, altération', () => {
  const d = bigRec('quai', 250).data, meta = { id: '1.1.p1', len: d.length, hash: P.hash(d) }; assert.ok(d.length >= 59000 && d.length <= P.MAX_REC, d.length);
  const a = Array.from({ length: P.chunksOf(d.length) }, (_, i) => P.chunk(meta.id, d, i)); for (const c of a) { assert.ok(P.check(c, P.C2A)); assert.ok(P.byteLength(JSON.stringify(['*', c])) < P.MAX_MSG); }
  const s = new P.RecStore(); for (const c of [...a].reverse()) if (c.i % 5) s.add(c); assert.equal(s.get(meta), null); const miss = s.missing(meta); assert.deepEqual(miss, a.filter(c => c.i % 5 === 0).map(c => c.i));
  for (const i of miss) s.add(a[i]); assert.equal(s.get(meta), d);
  const t = new P.RecStore(); for (const c of a) t.add(c.i ? c : { ...c, d: 'B' + c.d.slice(1) }); assert.equal(t.get(meta), null); assert.equal(t.missing(meta).length, a.length);
});

test('triche : parcours vérifiés', () => {
  assert.equal(checkRun(makeRec('quai', 12).data, 12, 'quai'), ''); assert.equal(checkRun(bigRec('quai', 200).data, 200, 'quai'), '');
  assert.equal(checkRun(makeRec('quai', 12).data, 12, 'crete'), 'départ'); assert.equal(checkRun(makeRec('quai', 6).data, 20, 'quai'), 'durée'); assert.equal(checkRun('AAAA', 5, 'quai'), 'illisible');
  const edit = f => { const a = unpack(makeRec('quai', 12).data).slice(); f(a); return checkRun(pack(a), 12, 'quai'); };
  assert.equal(edit(a => { for (let i = 60; i < a.length / 6; i++) a[i * 6 + 2] -= 60 * 60; }), 'téléportation');
  assert.equal(edit(a => { for (let i = 0; i < 60; i++) a[i * 6 + 2] -= i * 3 * 60; for (let i = 60; i < a.length / 6; i++) a[i * 6 + 2] -= 180 * 60; }), 'vitesse');
  assert.equal(edit(a => { for (let i = 90; i < a.length / 6; i++) { const p = pathAt('quai', (i - 90) / 15); a[i * 6] = p.x * 60; a[i * 6 + 2] = p.z * 60; } }), '', 'réapparition permise');
});

test('règles : points, moitié derrière un fantôme, point volé, égalité de départ, désynchronisation', () => {
  const m = new Match({ code: 'ABCD', timing: { minTime: 1 }, rng: () => 0.3 }); let t = 1000; for (let i = 1; i <= 8; i++) m.join('p' + i, 'J', t);
  assert.equal(m.join('p9', 'x', t), 'full'); assert.equal(new Set([...m.players.values()].map(p => p.name)).size, 8); assert.equal(m.start('p2', {}, t), 'refus'); assert.equal(m.start('p1', { era: 'neige' }, t), '');
  const go = () => { for (const p of m.players.values()) m.loaded(p.id, m.round); m.tick(t); assert.equal(m.phase, 'count'); t = m.at; m.tick(t); assert.equal(m.phase, 'run'); };
  const fin = (id, time, at = time) => { t = m.at + at * 1000; const d = makeRec(m.spawn, time).data; m.finish(id, { r: m.round, time, len: d.length, hash: P.hash(d) }, t); m.recording(id, d); };
  go(); for (let i = 1; i <= 8; i++) fin('p' + i, 10 + i); m.tick(t); m.tick(t); assert.equal(m.phase, 'result');
  assert.deepEqual([...m.players.values()].map(p => p.gain), POINTS); assert.equal(m.ghosts.length, 8);
  t = m.until; m.tick(t); assert.equal(m.round, 2); go(); const s1 = m.spawn;
  t = m.at + 5000; const g1 = m.ghosts[0]; assert.equal(g1.owner, 'p1'); m.ghostKill('p2', g1.id, 5, t); m.ghostKill('p3', g1.id, 5, t); assert.equal(m.players.get('p1').score, 9); assert.equal(m.players.get('p2').score, 8); assert.equal(m.players.get('p3').score, 5);
  assert.ok(m.desync('p2', 'p3', t)); assert.ok(!m.desync('p2', 'p3', t + 3900)); assert.ok(!m.canHit('p3', 'p2', t + 1000), 'désynchronisé : ne tire pas'); assert.ok(m.desync('p2', 'p3', t + 4000));
  fin('p2', 11.5); fin('p3', 12.5); m.finish('p4', { r: 2, time: 2, len: 99, hash: 1 }, t = m.at + 14000); assert.equal(m.players.get('p4').bad, 'temps');
  assert.equal(m.deadline, m.at + 11500 + 20000); t = m.deadline + 800; m.tick(t); m.tick(t); assert.equal(m.phase, 'result');
  assert.equal(m.players.get('p2').gain, 10, 'fantôme à 11 s abattu avant'); assert.equal(m.players.get('p3').gain, 4, 'derrière le fantôme à 12 s : 7/2 arrondi au-dessus'); assert.equal(m.players.get('p5').gain, 0);
  m.join('p1', 'x', t); m.leave('p8'); assert.equal(m.join('p9', 'Tard', t), ''); t = m.until; m.tick(t); assert.notEqual(m.spawn, s1); assert.equal(m.players.get('p9').st, 1); m.leave('p1'); assert.equal(m.hostId, 'p2');
  const r = Match.restore(P.check(JSON.parse(JSON.stringify(m.snapshot(t))), P.A2C), 'p3', t); assert.deepEqual(r.snapshot(t).G, m.snapshot(t).G); assert.equal(r.hostId, 'p3'); assert.equal(r.epoch, 2);
});

test('salon plein : le refus est répété tant que la demande revient', () => {
  const m = new Match({ code: 'ABCD' }), a = new Authority({ match: m, now: () => 0, send() {}, broadcast() {} }), hi = (id, q) => a.receive(id, { t: 'hi', v: P.VERSION, name: id, q });
  for (let i = 1; i <= 8; i++) assert.equal(hi('p' + i, 1), ''); assert.equal(hi('p9', 7), 'full'); assert.equal(hi('p9', 7), 'full', 'même demande, réponse perdue'); assert.ok(!a.acks.has('p9'));
  m.leave('p8'); assert.equal(hi('p9', 7), '', 'une place se libère'); assert.equal(hi('p9', 7), ''); assert.equal(m.players.size, 8);
});

test('interpolation : fluide, sans glissade à la réapparition', () => {
  const i = new Interp(), o = {}; let max = 0, last = null; for (let f = 0; f < 240; f++) { const t = f / 60; if (f % 4 === 0) i.push({ t, x: t * 8, y: 0, z: 0, yaw: 3 + t, pitch: 0, flags: 1 }, t + 0.03); if (i.at(t, o) && f > 60) { if (last !== null) max = Math.max(max, Math.abs(o.x - last - 8 / 60)); last = o.x; } }
  assert.ok(max < 0.02, String(max)); assert.equal(i.push({ t: 1 }, 4), false); i.push({ t: 4, x: 200, y: 0, z: 0, yaw: 0, pitch: 0, flags: 0 }, 4.03); i.at(4.05, o); assert.ok(o.x < 40 || o.x === 200);
});

test.afterEach(Bot.stopAll);
async function room(n, hub, plan, opt = {}) {
  const pages = Array.from({ length: n }, () => hub.page()), bots = pages.map((p, i) => new Bot({ env: p.env, timing: LOSSY, ...opt }, 'J' + i, plan?.(i)));
  const r = await bots[0].net.create({ name: 'Hôte' }); assert.ok(r.ok, r.why); for (const b of bots.slice(1)) { const x = await b.net.join({ code: r.code, name: b.name }); assert.ok(x.ok, x.why); }
  await until(() => bots.every(b => b.net.players.length === n), 8000, 'salon plein'); return { pages, bots, code: r.code };
}

test('room : 8 joueurs, 12 % de pertes, match complet de 5 manches et revanche', { timeout: 120000 }, async () => {
  const hub = new FakeHub({ loss: 0.12, lag: [10, 70] }), { bots } = await room(8, hub, i => r => 1 + i * 0.09 + (r % 2) * 0.05);
  assert.equal(bots.filter(b => b.net.isHost).length, 1); assert.notEqual(bots[3].net.startMatch(), ''); bots[3].net.setReady(true); await until(() => bots[0].net.players[3].ready);
  assert.equal(bots[0].net.startMatch({ era: 'zenith' }), ''); await until(() => bots.every(b => b.net.phase === 'podium'), 60000, 'podium');
  const gos = bots.map(b => b.goAt), spread = Math.max(...gos) - Math.min(...gos);
  for (const b of bots) { assert.equal(b.loads.length, 5); assert.equal(b.count('go'), 5); assert.ok(b.states > 200, 'positions reçues ' + b.states); assert.deepEqual(b.net.players.map(p => p.score), bots[0].net.players.map(p => p.score)); }
  for (let r = 0; r < 5; r++) { assert.equal(new Set(bots.map(b => b.loads[r].spawn)).size, 1); for (const b of bots) { assert.equal(b.loads[r].missing, 0, 'fantômes manquants'); assert.equal(b.loads[r].ghosts.length, r ? 8 : 0); assert.deepEqual(b.loads[r].ghosts, bots[0].loads[r].ghosts); } }
  assert.equal(new Set(bots[0].loads.map(l => l.spawn)).size, 5); assert.ok(hub.dropped > 100); assert.equal(hub.over, 0, 'budget dépassé'); assert.ok(hub.big <= 4096); assert.ok(spread < 40, spread + ' ms');
  console.log(`  room : départs écartés de ${spread.toFixed(1)} ms, ${hub.dropped}/${hub.sent} livraisons perdues, pointe ${hub.rate} msg/s par page, plus gros ${hub.big} octets, latence ${bots[4].net.latency} ms`);
  bots[0].net.startMatch(); await until(() => bots.every(b => b.net.phase === 'run'), 8000, 'revanche'); assert.ok(bots[1].net.players.every(p => p.score === 0) && !bots[1].net.ghosts.length); for (const b of bots) await b.stop();
});

test('room : départ poli puis coupure brutale de l’hôte en pleine manche', { timeout: 60000 }, async () => {
  const hub = new FakeHub({ loss: 0.08 }), { bots, pages } = await room(4, hub, i => () => i === 3 ? 2.6 : 1.4 + i * 0.1); bots[0].net.startMatch({ rounds: 3 });
  await until(() => bots.every(b => b.net.phase === 'run'), 8000); await sleep(300); const at = bots[1].net.raceTime(), t0 = performance.now(); await bots[0].stop(); // si son au revoir se perd, la relève attend 1,5 s
  await until(() => bots[1].net.isHost, 4000, 'relève'); const saut = bots[1].net.raceTime() - at - (performance.now() - t0) / 1000; assert.ok(Math.abs(saut) < 0.2, `le chrono continue (${saut} s)`); await until(() => bots.slice(1).every(b => b.net.round === 2 && b.net.phase === 'run'), 15000, 'manche 2');
  assert.equal(bots[2].loads[1].ghosts.length, 3); assert.equal(bots[2].loads[1].missing, 0); pages[1].cut = true; bots[1].freeze();
  await until(() => bots[2].net.isHost && bots[3].net.players.find(p => p.host)?.name === 'J2', 6000, 'deuxième relève'); await until(() => bots.slice(2).every(b => b.net.phase === 'podium'), 25000, 'podium à deux'); assert.equal(bots[2].net.round, 3);
  // l'ancien hôte retrouve la liaison : il ne reprend pas la main
  pages[1].cut = false; await until(() => !bots[1].net.isHost && bots[1].net.players.length === 3, 8000, 'retour'); assert.ok(bots[2].net.isHost); for (const b of bots.slice(1)) await b.stop();
});

test('room : arrivée en cours, tir sur un ami, fantôme abattu, 9e joueur, code inconnu, droits', { timeout: 60000 }, async () => {
  const hub = new FakeHub({ loss: 0.05 }), { bots, code } = await room(3, hub, i => r => r === 1 ? 1.2 + i * 0.1 : i ? null : 2.5); bots[0].net.startMatch({ rounds: 2 });
  await until(() => bots[1].net.phase === 'run'); const late = new Bot({ env: hub.page().env, timing: LOSSY }, 'Tard', () => 2.6); assert.ok((await late.net.join({ code, name: 'Tard' })).ok); assert.equal(late.net.me.spectator, true); assert.equal(late.has('go'), false);
  await until(() => [...bots, late].every(b => b.net.phase === 'run' && b.net.round === 2), 12000); assert.equal(late.net.me.status, 'run'); assert.equal(late.loads[0].ghosts.length, 3);
  await sleep(300); const b1 = bots[1], b2 = bots[2], o = {}; await until(() => b1.net.remoteAt(b2.net.id, o)); const n0 = b2.count('desync'); b1.net.hitPlayer(b2.net.id, { x: o.x, y: o.y + 200, z: o.z }); await sleep(300); assert.equal(b2.count('desync'), n0, 'tir au hasard refusé chez la victime');
  for (let i = 0; i < 6; i++) { b1.net.remoteAt(b2.net.id, o); b1.net.hitPlayer(b2.net.id, o); await sleep(60); } await until(() => b1.has('desync', d => d.player.id === b2.net.id) && b2.has('desync', d => d.me)); await sleep(300); assert.equal(b2.log.filter(([e, d]) => e === 'desync' && d.me).length, 1);
  const g = b1.net.ghosts.find(g => g.ownerId === b2.net.id), before = b1.net.me.score, v = b2.net.me.score; b1.net.ghostKilled(g.id); await until(() => bots.every(b => b.has('ghostDead', d => d.ghost.id === g.id && d.by.id === b1.net.id))); assert.equal(b1.net.me.score, before + 1); assert.equal(b2.net.me.score, v - 1);
  assert.match((await new Bot({ env: hub.page().env }, 'x').net.join({ code: 'AAAA' })).why, /Aucun salon/); assert.match((await new Bot({ env: hub.page().env }, 'x').net.join({ code: '12' })).why, /4 lettres/);
  const more = []; for (let i = 0; i < 4; i++) { const b = new Bot({ env: hub.page().env }, 'p'); assert.ok((await b.net.join({ code })).ok); more.push(b); } const no = new Bot({ env: hub.page().env }, 'p'); assert.match((await no.net.join({ code })).why, /complet/);
  const ro = new Bot({ env: hub.page({ allowed: false }).env }, 'p'); assert.equal((await ro.net.join({ code })).ok, false); for (const b of [...bots, late, no, ro, ...more]) await b.stop();
});

test('room indisponible : raison lisible, délai de garde', async () => {
  const mk = env => new Bot({ env }, 'x').net, L = new URL('https://exemple.invalid/a/');
  let r = await mk({ location: L, roomWait: 200, claude: { use: () => new Promise(() => {}) } }).create({ name: 'x' }); assert.equal(r.ok, false); assert.match(r.why, /salon Claude/);
  r = await mk({ location: L, fetch: async () => new Response('', { status: 404 }) }).available(); assert.equal(r.transport, null); assert.match(r.why, /Aucun serveur/);
  r = await mk({ location: new URL('file:///x/index.html') }).available(); assert.match(r.why, /fichier/);
});

test('local : deux fenêtres (BroadcastChannel)', { timeout: 30000 }, async () => {
  const env = { location: new URL('http://localhost/?reseau=local'), BroadcastChannel }, a = new Bot({ env }, 'A', () => 1.1), b = new Bot({ env }, 'B', () => 1.3);
  const r = await a.net.create({ name: 'A' }); assert.ok(r.ok, r.why); assert.equal(a.net.transport, 'local'); assert.ok((await b.net.join({ code: r.code, name: 'B' })).ok); a.net.startMatch({ rounds: 2 });
  await until(() => a.net.phase === 'podium' && b.net.phase === 'podium', 20000); assert.equal(b.loads[1].ghosts.length, 2); await a.stop(); await until(() => b.net.isHost); await b.stop();
});

test('room : 8 enregistrements de 60 Ko, 12 % de pertes', { timeout: 60000 }, async () => {
  const x = { ...PLAUSIBLE }; PLAUSIBLE.extra = PLAUSIBLE.average = 1e9;
  try {
    const hub = new FakeHub({ loss: 0.12, lag: [10, 70] }), { bots } = await room(8, hub, i => () => 1 + i * 0.05, { timing: { ...LOSSY, load: 20000 } }); for (const b of bots) b.rec = (sp, t) => ({ ...makeRec(sp, t), data: bigRec(sp, 250).data });
    bots[0].net.startMatch({ rounds: 2 }); let a = 0, z = 0; bots[0].net.on('phase', p => { if (p.phase === 'check') a = Date.now(); if (p.phase === 'result') z = Date.now(); }); await until(() => bots.every(b => b.loads.length === 2), 40000);
    const t = Date.now(); for (const b of bots) { assert.equal(b.loads[1].missing, 0); assert.equal(b.loads[1].ghosts.length, 8); assert.deepEqual(b.loads[1].ghosts, bots[0].loads[1].ghosts); assert.ok(b.loads[1].ghosts[0].data.length > 59000); } assert.equal(hub.over, 0);
    console.log(`  room 60 Ko : vérification ${z - a} ms, tous les fantômes chez tout le monde ${t - z} ms après les résultats, pointe ${hub.rate} msg/s par page`);
  } finally { Object.assign(PLAUSIBLE, x); }
});
