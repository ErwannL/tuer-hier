import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from './protocol.js'; import { Match, PLAUSIBLE, POINTS, checkRun, garde, readGhost } from './match.js'; import { boutDe, destins, finDe, lieuDe } from './causality.js'; import { Authority } from './authority.js'; import { ERAS, SPAWNS, spawnsDe } from '../world/layout.js'; import { Interp } from './interp.js';
import { Bot, FakeHub, FAST, FAUXNAV, LOSSY, bigRec, makeRec, pathAt, sleep, until } from './testkit.js';
import { Playback, fates, pack, unpack } from '../game/recorder.js';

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

test('écart : un fantôme touché rate le meurtre prévu, sa victime dévie ; avant ou après, rien ne change', () => {
  const g = der => [G('1.1.a', 60), G('1.2.b', 50, [['1.1.a', 30]], { der })], d = der => destins(g(der));
  assert.equal(d([]).get('1.1.a').mort.t, 30); assert.equal(d([10]).get('1.1.a').mort.t, 30); assert.equal(d([31]).get('1.1.a').mort.t, 30);
  const x = d([28]); assert.equal(x.get('1.1.a').mort, null); assert.equal(x.get('1.1.a').violet, 30); assert.equal(x.get('1.2.b').tir, 50);
});
test('protocole : l’état du match tient dans un message room au pire des cas', () => {
  const big = '😀'.repeat(13) + ' 2', id = i => 'k3v6q2rt7wacd4f' + i;
  const m = new Match({ code: 'ABCD' }); for (let i = 0; i < 8; i++) m.join(id(i), big, 0);
  const S = m.snapshot(1.7e12); const long = Object.keys(SPAWNS).sort((a, b) => b.length - a.length); S.sp = long[0]; S.o = Object.keys(ERAS).map(e => spawnsDe(e)).sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0]; S.at = S.dl = S.u = S.a; S.E = 'crepuscule';
  S.P.forEach((p, i) => { p[1] = big; p[3] = 9999; p[7] = 239.999; p[11] = S.a; p[12] = 9999; p[15] = 64000; p[16] = 0xffffffff; if (i > 6) p[17] = 'téléportation'; });
  S.G = S.P.map((p, i) => [`9999.5.${id(i)}`, id(i), big, i, 239.999, long[0], 64000, 0xffffffff, id(i), 239.999, [], i % 2, [-409.9, -39.9, -409.9], P.plieEcarts([239.9, 239.9])]); let arcs = 0; for (let i = 1; i < 8; i++) for (let j = 0; j < i && arcs < 28; j++, arcs++) S.G[i][10].push([j, 239.999]); // pire que tout match réel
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
  assert.equal(m.deadline, m.at + 11500 + 20000); t = m.deadline + 800; m.tick(t); m.tick(t); assert.equal(m.phase, 'check', 'on attend les parcours inachevés'); m.tick(t + 2900); assert.equal(m.phase, 'check'); t += 3000; m.tick(t); assert.equal(m.phase, 'result', 'mais pas plus de 3 s'); assert.ok(m.ghosts.every(g => g.fini)); assert.ok(m.players.get('p5').bad === '', 'sans punition');
  assert.equal(m.players.get('p2').gain, 10, 'fantôme à 11 s abattu avant'); assert.equal(m.players.get('p3').gain, 4, 'derrière le fantôme à 12 s : 7/2 arrondi au-dessus'); assert.equal(m.players.get('p5').gain, 0);
  m.join('p1', 'x', t); m.leave('p8'); assert.equal(m.join('p9', 'Tard', t), ''); t = m.until; m.tick(t); assert.notEqual(m.spawn, s1); assert.equal(m.players.get('p9').st, 1); m.leave('p1'); assert.equal(m.hostId, 'p2');
  const r = Match.restore(P.check(JSON.parse(JSON.stringify(m.snapshot(t))), P.A2C), 'p3', t); assert.deepEqual(r.snapshot(t).G, m.snapshot(t).G); assert.equal(r.hostId, 'p3'); assert.equal(r.epoch, 2);
});

const G = (id, time, kills = [], o = {}) => ({ id, time, fini: 1, kills: kills.map(([g, t]) => ({ g, t })), dead: '', deadAt: 0, bout: [1, 2, 3], ...o }), tue = (by, t) => ({ dead: by, deadAt: t });
const appels = [], NAVT = { era: 'nuit', lieu: (g, t) => [t, 0, 0], violet: a => { appels.push(a); return { T: a.t0 + 10, pts: [], tir: [0, 0, 0] }; } }, D = gs => destins(gs, NAVT);
const bleu = (d, tir) => { assert.equal(d.mort, null); assert.equal(d.violet, null); assert.equal(d.traj, null); assert.equal(d.tir, tir); };
test('destins : un fantôme refait les meurtres de son parcours', () => {
  const a = G('1.1.x', 20), b = G('1.2.y', 25, [['1.1.x', 12]]), at = (gs, id) => D(gs).get(id); assert.deepEqual(at([a, b], '1.1.x'), { mort: { t: 12, by: '1.2.y', live: false }, violet: null, traj: null, tir: null }); bleu(at([a, b], '1.2.y'), 25);
  assert.equal(at([a, { ...b, ...tue('z', 13) }], '1.1.x').mort.t, 12, 'tueur abattu après : trop tard'); assert.ok(at([a, G('1.2.y', 25, [['1.1.x', 22]])], '1.1.x').mort.t < 20, 'tombe toujours avant de tirer');
  assert.deepEqual(at([{ ...a, ...tue('z', 5) }, b], '1.1.x').mort, { t: 5, by: 'z', live: true }); bleu(at([a, G('1.1.w', 25, [['1.1.x', 3]])], '1.1.x'), 20); bleu(at([G('1.2.y', 25, [['1.1.absent', 3]])], '1.2.y'), 25);
  assert.deepEqual(at([{ ...a, ...tue('z', 21) }], '1.1.x'), { mort: { t: 21, by: 'z', live: true }, violet: null, traj: null, tir: 20 }, 'abattu après son tir : le tir reste');
});
test('destins : A a tué B, C et D ; un joueur abat A avant', () => {
  const gs = o => [G('1.1.b', 20), G('1.1.c', 22), G('1.1.d', 24), G('1.2.a', 30, [['1.1.b', 6], ['1.1.c', 10], ['1.1.d', 14]], o)];
  let d = D(gs()); for (const v of ['b', 'c', 'd']) assert.equal(d.get('1.1.' + v).mort.by, '1.2.a');
  d = D(gs(tue('B', 8))); assert.equal(d.get('1.1.b').mort.t, 6, 'déjà tombé'); for (const [v, t] of [['c', 10], ['d', 14]]) { const x = d.get('1.1.' + v); assert.equal(x.mort, null); assert.equal(x.violet, t); assert.equal(x.tir, t + 10); assert.equal(x.traj.T, t + 10); } assert.equal(d.get('1.2.a').tir, null);
  appels.length = 0; D(gs(tue('B', 8))); assert.deepEqual(appels[0], { gid: '1.1.c', era: 'nuit', t0: 10, p: [10, 0, 0] });
  d = D(gs(tue('B', 6))); assert.equal(d.get('1.1.b').violet, 6, 'égalité : le tir du joueur passe d’abord');
  const e = destins(gs(tue('B', 8))).get('1.1.c'); assert.deepEqual(e, { mort: null, violet: 10, traj: null, tir: null }, 'sans graphe : la bascule reste juste, sans tir'); assert.equal(destins(gs(tue('B', 8)), { ...NAVT, violet: () => null }).get('1.1.c').tir, null);
  destins(gs(tue('B', 8)), { ...NAVT, lieu: () => null, violet: a => { assert.deepEqual(a.p, [1, 2, 3]); return null; } });
});
test('destins : chaîne de trois', () => {
  const a = G('1.1.x', 20), b = (o, t = 12) => G('1.2.y', 25, [['1.1.x', t]], o), c = (t, o) => G('1.3.z', 30, [['1.2.y', t]], o);
  bleu(D([a, b(), c(8)]).get('1.1.x'), 20); assert.equal(D([a, b(), c(15)]).get('1.1.x').mort.by, '1.2.y'); // personne n'intervient : tout reste bleu
  let d = D([a, b(), c(8, tue('j', 5))]); assert.equal(d.get('1.2.y').violet, 8); assert.equal(d.get('1.1.x').violet, 12, 'le tueur dévie à 8 s, sa victime à son tour à 12 s'); assert.equal(d.get('1.1.x').mort, null);
  d = D([a, b(), c(15, tue('j', 5))]); assert.equal(d.get('1.2.y').violet, 15); assert.equal(d.get('1.1.x').mort.t, 12, 'acte d’avant la bascule : il a lieu');
  d = D([a, b(tue('k', 10)), c(8, tue('j', 5))]); assert.deepEqual(d.get('1.2.y').mort, { t: 10, by: 'k', live: true }); assert.equal(d.get('1.2.y').tir, null); assert.equal(d.get('1.1.x').violet, 12, 'violet abattu : sa victime dévie quand même');
  d = D([a, b(tue('k', 5)), c(8)]); assert.equal(d.get('1.2.y').mort.by, 'k'); bleu(d.get('1.1.x'), 20); // x n'était pas condamné par le plan
  const q = [G('1.1.a', 40), G('1.2.b', 41, [['1.1.a', 20]]), G('1.3.c', 42, [['1.2.b', 15]]), G('1.4.d', 43, [['1.3.c', 10]], tue('j', 1))]; d = D(q); assert.deepEqual(q.map(g => d.get(g.id).violet), [20, 15, 10, null]);
});
test('destins : deux tueurs pour une victime, égalités d’heure', () => {
  const a = G('1.1.x', 20), b = (t, o) => G('1.2.y', 25, [['1.1.x', t]], o), c = (t, o) => G('1.3.z', 30, [['1.1.x', t]], o), x = (...g) => D([a, ...g]).get('1.1.x');
  assert.equal(x(b(9), c(5)).mort.by, '1.3.z'); assert.equal(x(b(9, tue('j', 2)), c(5)).mort.by, '1.3.z');
  let d = x(b(9), c(5, tue('j', 2))); assert.equal(d.violet, 5); assert.equal(d.mort, null, 'violet : le second meurtre enregistré ne le touche plus'); assert.equal(x(b(9), c(5, tue('j', 7))).mort.t, 5);
  assert.equal(x(b(5), c(5)).mort.by, '1.3.z', 'à égalité, le plus récent'); assert.equal(D([a, b(5), G('1.3.z', 30, [['1.2.y', 5]])]).get('1.1.x').mort, null, 'tueur tombé à la même seconde');
  assert.deepEqual(D([{ ...a, ...tue('j', 5) }, b(5)]).get('1.1.x').mort, { t: 5, by: 'j', live: true });
  const v = G('1.2.v', 25), w = G('1.2.w', 26), h = G('1.3.h', 27, [['1.2.v', 5]]), k = G('1.3.k', 28, [['1.2.v', 5]]); assert.deepEqual(D([v, w, h, k]).get('1.2.v').mort, D([k, h, w, v]).get('1.2.v').mort, 'jamais l’ordre de la liste');
});
test('destins : violet abattu avant ou après T', () => {
  const b = G('1.2.y', 25, [['1.1.x', 12]], tue('j', 3)), x = t => D([G('1.1.x', 20, [], tue('k', t)), b]).get('1.1.x');
  assert.equal(x(15).tir, null); assert.equal(x(15).violet, 12); assert.equal(x(15).mort.t, 15); assert.equal(x(21.9).tir, null); assert.equal(x(22).tir, null); assert.equal(x(22.1).tir, 22, 'abattu après son tir : le tir reste'); assert.equal(x(11).violet, null); assert.equal(x(12).violet, null);
});
test('destins : fantômes inachevés', () => {
  const u = (o, k = []) => G('1.1.u', 30, k, { fini: 0, bout: [7, 8, 9], ...o }); appels.length = 0; let d = D([u()]).get('1.1.u'); assert.deepEqual([d.mort, d.violet, d.tir], [null, 30, 40]); assert.deepEqual(appels[0].p, [7, 8, 9]);
  const t = (s, o) => D([u(), G('1.2.y', 50, [['1.1.u', s]], o)]).get('1.1.u'); assert.equal(t(10).mort.t, 10); assert.equal(t(10).violet, null); assert.equal(t(29.9).mort.t, 29.9, 'pas de marge : il ne tire pas à la fin'); assert.equal(t(30).mort.t, 30); assert.equal(t(35).mort, null); assert.equal(t(35).violet, 30);
  assert.equal(t(10, tue('j', 4)).violet, 10, 'condamné avant sa fin, sauvé : il dévie à cette heure-là'); assert.equal(D([u(tue('j', 33))]).get('1.1.u').tir, null); assert.equal(D([u(tue('j', 41))]).get('1.1.u').tir, 40);
  const w = G('1.2.w', 15, [['1.1.a', 9], ['1.1.b', 15]], { fini: 0 }); d = D([G('1.1.a', 20), G('1.1.b', 20), w]); assert.equal(d.get('1.1.a').mort.t, 9, 'ses meurtres comptent'); assert.equal(d.get('1.1.b').mort.t, 15, 'même au dernier instant'); assert.equal(d.get('1.2.w').violet, 15);
});
test('destins : une annonce tardive donne le même résultat, dans tous les ordres', () => {
  const a = G('1.1.x', 20), b = G('1.2.y', 25, [['1.1.x', 12]]), av = D([a, b]).get('1.1.x'); assert.equal(av.mort.t, 12);
  const ap = D([a, { ...b, ...tue('j', 11) }]).get('1.1.x'); assert.equal(ap.mort, null); assert.equal(ap.violet, 12, 'tué chez nous, puis le tir d’un ami arrive : il est violet depuis 12 s');
  assert.equal(D([{ ...a, ...tue('k', 11.5) }, { ...b, ...tue('j', 11) }]).get('1.1.x').violet, null, 'abattu avant sa bascule');
});
test('destins : au hasard, règles toujours vraies', () => {
  // sans joueur et sans inachevé, même résultat que la règle du solo
  for (let n = 0; n < 300; n++) { const gs = Array.from({ length: 6 }, (_, i) => G(`1.${i + 1}.p`, 10 + Math.random() * 20)); gs.forEach((g, i) => { for (let j = 0; j < i; j++) if (Math.random() < 0.4) g.kills.push({ g: gs[j].id, t: Math.random() * g.time }); }); const f = fates(gs.map(g => ({ key: g.id, time: g.time, alive: true, kills: g.kills.map(k => ({ k: k.g, t: k.t })) }))); assert.deepEqual(new Map([...f].map(([g, x]) => [g.key, x.t]).sort()), new Map([...D(gs)].filter(([, d]) => d.mort).map(([k, d]) => [k, d.mort.t]).sort())); }
  for (let n = 0; n < 1500; n++) {
    const gs = Array.from({ length: 8 }, (_, i) => G(`1.${1 + (i >> 1)}.p${i}`, 10 + Math.round(Math.random() * 20), [], { fini: +(Math.random() < .7) }));
    gs.forEach((g, i) => { for (let j = 0; j < i; j++) if (Math.random() < .35) g.kills.push({ g: gs[j].id, t: Math.round(Math.random() * g.time) }); });
    const plan = D(gs); for (const g of gs) { const d = plan.get(g.id); assert.ok(d.violet === null || (!g.fini && d.violet === g.time), 'personne n’intervient : bleu'); assert.ok(!(d.mort && d.violet !== null)); }
    for (const g of gs) if (Math.random() < .3) Object.assign(g, tue('j', Math.round(Math.random() * 35)));
    const r = D(gs), mele = D([...gs].reverse());
    for (const g of gs) {
      const d = r.get(g.id), p = plan.get(g.id); assert.deepEqual(mele.get(g.id), d); if (g.dead && !d.mort) assert.fail('un fantôme abattu est mort'); if (d.mort && !d.mort.live) { assert.equal(d.violet, null); assert.deepEqual(d.mort, p.mort); }
      if (d.violet !== null && g.fini) assert.ok(d.violet < g.time); if (p.mort && !d.mort) assert.ok(d.violet <= p.mort.t); if (d.tir !== null) assert.equal(d.tir, d.violet !== null ? d.traj.T : g.time);
    }
  }
});
test('position lue dans un enregistrement : la même que le lecteur, à 0,1 m', () => {
  const r = makeRec('quai', 12), p = new Playback(r), o = {}, lieu = lieuDe(g => g === 'a' ? r.data : g === 'v' ? r.data + '*x:moto:1:2:::AAAA' : null); assert.equal(lieu('absent', 3), null);
  for (const t of [0, .01, 3.333, 7, 11.99, 12, 40]) { p.at(t, o); const l = lieu('a', t); assert.deepEqual(lieu('v', t), l); for (const [i, k] of ['x', 'y', 'z'].entries()) assert.ok(Math.abs(l[i] - o[k]) <= .051, `${t} ${k}`); }
  assert.ok(Math.abs(finDe(r.data) - 12) < .07); p.at(99, o); assert.ok(Math.abs(boutDe(r.data)[0] - o.x) <= .051); assert.ok(!boutDe(r.data).some(v => Object.is(v, -0)));
});

test('causalité : trois manches, score et relève', () => {
  const m = new Match({ code: 'ABCD', timing: { minTime: 1 }, rng: () => 0.3, nav: FAUXNAV, lire: g => recs.get(g) }), recs = new Map(); let t = 1000; for (const i of [1, 2, 3]) m.join('p' + i, 'J', t); m.start('p1', {}, t);
  const go = () => { if (m.phase === 'result') { t = m.until; m.tick(t); } for (const p of m.players.values()) m.loaded(p.id, m.round); m.tick(t); t = m.at; m.tick(t); assert.equal(m.phase, 'run'); }, end = () => { for (const p of m.players.values()) m.giveUp(p.id, m.round); m.tick(t); for (const p of m.players.values()) m.giveUp(p.id, m.round); m.tick(t); assert.equal(m.phase, 'result'); };
  const fin = (id, time) => { t = m.at + time * 1000; const d = makeRec(m.spawn, time).data; recs.set(m.gid(id), d); m.finish(id, { r: m.round, time, len: d.length, hash: P.hash(d) }, t); m.recording(id, d); }, kill = (id, g, s) => { t = m.at + s * 1000; m.ghostKill(id, g, s, t); }, gain = id => [m.players.get(id).gain, m.players.get(id).half];
  go(); fin('p1', 10); end(); const g1 = m.gid('p1');
  go(); kill('p2', g1, 6); fin('p2', 14); assert.deepEqual(gain('p2'), [0, 0]); kill('p2', g1, 14.5); end(); const g2 = m.gid('p2'); assert.deepEqual(m.ghosts.find(g => g.id === g2).kills, [{ g: g1, t: 6 }]); assert.deepEqual(gain('p2'), [10, 0]);
  go(); const pts = m.players.get('p3').score; kill('p3', g1, 7); assert.equal(m.players.get('p3').score, pts, 'déjà abattu à 6 s par le fantôme de p2 : rien à prendre');
  const S = P.check(JSON.parse(JSON.stringify(m.snapshot(t))), P.A2C); assert.ok(S); const r = Match.restore(S, 'p3', t); assert.deepEqual(r.ghosts, m.ghosts); assert.deepEqual(destins(S.G.map(a => readGhost(a, S.G))), destins(m.ghosts));
  fin('p3', 12); end(); assert.deepEqual(gain('p3'), [10, 0], 'le fantôme à 10 s est tombé à 6 s : points entiers');
  go(); kill('p3', g2, 4); fin('p3', 12); let d = m.destins(); const T = d.get(g1).tir; assert.equal(d.get(g1).violet, 6); assert.ok(T >= 14 && T === d.get(g1).traj.T); end(); assert.deepEqual(gain('p3'), [10, 0], 'tueur abattu à 4 s : le fantôme à 10 s dévie à 6 s et ne tire qu’à T');
  go(); kill('p3', g2, 4); fin('p3', T + 1); end(); assert.deepEqual(gain('p3'), [5, 1], 'derrière le tir du violet : moitié');
  const bad = JSON.parse(JSON.stringify(S)); for (const k of [[[8, 1]], [[0, -1]], [[0, 1, 2]], [[0.5, 1]], 'x', Array(9).fill([0, 1])]) { bad.G[0][10] = k; assert.equal(P.check(bad, P.A2C), null, JSON.stringify(k)); }
  for (const [i, v] of [[11, 2], [11, true], [12, [1, 2]], [12, [1, 2, 1e9]], [12, null]]) { const b = JSON.parse(JSON.stringify(S)); b.G[0][i] = v; assert.equal(P.check(b, P.A2C), null, JSON.stringify(v)); }
});

/** Match au pas à pas : parcours gardés comme chez l'autorité. */
function partie(n, opt = {}) {
  const recs = new Map(), m = new Match({ code: 'ABCD', timing: { minTime: 1 }, rng: () => 0.3, nav: FAUXNAV, lire: g => recs.get(g), ...opt }), o = { m, recs, t: 1000 }; for (let i = 1; i <= n; i++) m.join('p' + i, 'J' + i, o.t); m.start('p1', {}, o.t);
  o.go = () => { if (m.phase === 'result') m.tick(o.t = m.until); for (const p of m.players.values()) m.loaded(p.id, m.round); m.tick(o.t); m.tick(o.t = m.at); assert.equal(m.phase, 'run'); };
  o.fin = (id, s) => { o.t = m.at + s * 1000; const d = makeRec(m.spawn, s).data; recs.set(m.gid(id), d); m.finish(id, { r: m.round, time: s, len: d.length, hash: P.hash(d) }, o.t); m.recording(id, d); };
  o.stop = s => { o.t = m.at + s * 1000; for (const p of m.players.values()) m.giveUp(p.id, m.round); m.tick(o.t); assert.equal(m.phase, 'check'); };
  o.rend = (id, s, d = makeRec(m.spawn, s).data) => { recs.set(m.gid(id), d); m.finish(id, { r: m.round, time: s, len: d.length, hash: P.hash(d), fini: 0 }, o.t); m.recording(id, d); };
  o.kill = (id, g, s) => { o.t = m.at + s * 1000; m.ghostKill(id, g, s, o.t); }; o.fini = () => { m.tick(o.t); assert.equal(m.phase, 'result'); }; o.g = id => m.ghosts.find(g => g.id === id); return o;
}
test('match : les parcours inachevés sont collectés, sans bloquer ni punir', () => {
  const o = partie(5), { m } = o; o.go(); o.fin('p1', 10); o.stop(12); assert.deepEqual(m.rendus().map(p => p.id), ['p2', 'p3', 'p4', 'p5']); assert.ok(!m.attend('p2'), 'rien d’annoncé'); m.tick(o.t); assert.equal(m.phase, 'check');
  o.rend('p2', 11.9); const u = m.gid('p2'); m.giveUp('p3', 1); o.rend('p4', 1.2); /* 11 m : trop près du départ */ o.rend('p5', 11.9, 'AAAA'.repeat(40) + '=.:-'); /* illisible */ o.rend('p2', 5); m.recording('p2', makeRec(m.spawn, 5).data); o.fini();
  assert.deepEqual(m.ghosts.map(g => [g.owner, g.fini]), [['p1', 1], ['p2', 0]]); const g = o.g(u); assert.ok(g.time > 11.8 && g.time <= 11.9, 'fin de l’enregistrement ' + g.time); assert.equal(g.bout.length, 3); for (const p of m.players.values()) assert.equal(p.bad, ''); assert.equal(m.players.get('p2').gain, 0);
  // manche 2 : bleu, puis violet à la fin de son parcours, et son tir compte
  o.go(); let d = m.destins().get(u); assert.equal(d.violet, g.time); assert.equal(d.tir, d.traj.T); o.kill('p3', m.ghosts[0].id, 3); o.fin('p3', 15); o.fin('p4', d.tir + 1); o.stop(d.tir + 2); for (const p of m.players.values()) m.giveUp(p.id, 2); o.fini(); assert.deepEqual([m.players.get('p3').half, m.players.get('p4').half, m.players.get('p4').gain], [0, 1, 4]);
  // manche 3 : abattu violet avant T, il ne tire pas ; et ce meurtre ne laisse rien au parcours du tueur
  o.go(); o.kill('p5', m.ghosts.find(g => g.owner === 'p1').id, 2); o.kill('p5', m.ghosts.find(g => g.owner === 'p3').id, 3); o.kill('p5', u, 16); assert.equal(m.players.get('p5').kills, 3); o.fin('p5', d.tir + 1.5); assert.equal(m.destins().get(u).tir, null); o.stop(d.tir + 2); for (const p of m.players.values()) m.giveUp(p.id, 3); o.fini(); assert.deepEqual([m.players.get('p5').gain, m.players.get('p5').half], [5, 1], 'le tir de p4 passe avant'); assert.equal(o.g('1.3.p5').kills.length, 2); assert.equal(o.g(u).dead, 'p5'); o.go(); assert.equal(o.g(u).dead, '', 'il revient');
});
test('match : 3 s au plus, joueurs partis jamais attendus, tir arrivé trop tard gardé comme inachevé', () => {
  let o = partie(3), { m } = o; o.go(); o.stop(20); const t0 = o.t; m.online('p2', false, o.t); m.tick(o.t); assert.equal(m.phase, 'check'); m.leave('p2'); o.rend('p1', 19); m.tick(t0 + 2999); assert.equal(m.phase, 'check'); m.tick(o.t = t0 + 3000); assert.equal(m.phase, 'result'); assert.equal(m.ghosts.length, 1);
  o.go(); o.t = m.at + m.T.limit + 800; m.tick(o.t); assert.equal(m.phase, 'check'); const d = makeRec(m.spawn, 30).data; m.finish('p3', { r: 2, time: 30, len: d.length, hash: P.hash(d) }, o.t); m.recording('p3', d); assert.equal(m.players.get('p3').st, 5); m.giveUp('p1', 2); o.fini(); assert.equal(o.g('1.2.p3').fini, 0); assert.equal(m.players.get('p3').gain, 0);
  o = partie(2); m = o.m; o.go(); m.giveUp('p1', 1); m.finish('p1', { r: 1, time: 5, len: 99, hash: 1, fini: 0 }, m.at + 5000); assert.equal(m.players.get('p1').rendu, 0, 'pas pendant la manche'); m.finish('p2', { r: 1, time: 5, len: 99, hash: 1, fini: 0 }, m.at + 5000); assert.equal(m.players.get('p2').st, 3);
  m.giveUp('p2', 1); m.tick(m.at + 5000); m.finish('p1', { r: 1, time: 50, len: 99, hash: 1, fini: 0 }, m.at + 5000); assert.equal(m.players.get('p1').rendu, 1, 'plus long que la manche : ignoré');
});
test('match : meurtres d’un parcours inachevé, choix des fantômes gardés', () => {
  const o = partie(3), { m } = o; o.go(); o.fin('p1', 10); o.fin('p2', 14); o.stop(15); m.giveUp('p3', 1); o.fini(); o.go(); o.kill('p3', '1.1.p1', 4); o.kill('p3', '1.1.p2', 9.05); o.stop(9.1); m.giveUp('p1', 2); m.giveUp('p2', 2); o.rend('p3', 9); o.fini();
  const w = o.g('1.2.p3'); assert.deepEqual(w.kills, [{ g: '1.1.p1', t: 4 }, { g: '1.1.p2', t: w.time }]); o.go(); let d = m.destins(); assert.equal(d.get('1.1.p1').mort.by, w.id); assert.equal(d.get('1.1.p2').mort.t, w.time); assert.equal(d.get(w.id).violet, w.time); o.kill('p1', w.id, 6); d = m.destins(); assert.equal(d.get('1.1.p1').mort.t, 4); assert.equal(d.get('1.1.p2').violet, w.time);
});
test('match : huit fantômes au plus, d’abord ceux qui ont fini', () => {
  const g = (id, time, fini) => ({ id, time, fini }), L = [...Array.from({ length: 5 }, (_, i) => g(`1.1.a${i}`, 30 - i, 1)), ...[1, 2, 3, 4].map(r => g(`1.${r}.u`, 5 + r, 0)), g('1.4.v', 60, 0)];
  assert.deepEqual(garde(L).map(x => x.id), ['1.1.a4', '1.1.a3', '1.1.a2', '1.1.a1', '1.1.a0', '1.4.v', '1.4.u', '1.3.u']); assert.deepEqual(garde([...L].reverse()), garde(L));
  assert.ok(garde([...L, ...Array.from({ length: 4 }, (_, i) => g(`1.5.b${i}`, 90, 1))]).every(x => x.fini));
});
test('match : l’autorité attend le graphe des violets, mais pas indéfiniment ; relève en pleine vérification', () => {
  let pret = false; const o = partie(2, { nav: { ...FAUXNAV, navPrete: () => pret } }), { m } = o; o.go(); o.stop(12); o.rend('p1', 11.9); m.giveUp('p2', 1); o.fini(); // aucun fantôme violet dans cette manche : rien à attendre
  o.go(); o.fin('p2', 30); o.stop(31); m.giveUp('p1', 2); m.tick(o.t); assert.equal(m.phase, 'check', 'heure de tir inconnue'); pret = true; o.fini(); assert.equal(m.players.get('p2').half, 1);
  pret = false; o.go(); o.fin('p2', 30); o.stop(31); m.giveUp('p1', 3); m.tick(o.t + 6900); assert.equal(m.phase, 'check'); m.tick(o.t + 7000); assert.equal(m.phase, 'result', 'jamais bloqué');
  const q = partie(3), M = q.m; q.go(); q.stop(12); const d = makeRec(M.spawn, 11.9).data; M.finish('p2', { r: 1, time: 11.9, len: d.length, hash: P.hash(d), fini: 0 }, q.t); const S = P.check(JSON.parse(JSON.stringify(M.snapshot(q.t))), P.A2C), r = Match.restore(S, 'p3', q.t, { timing: { minTime: 1 } });
  assert.deepEqual([...r.players.values()].map(p => p.rendu), [1, 2, 1]); assert.ok(r.attend('p2')); r.recording('p2', d); r.tick(q.t + 3000); assert.equal(r.phase, 'result'); assert.equal(r.ghosts[0].fini, 0);
});
test('autorité : graphe demandé au chargement, parcours inachevé reçu en morceaux et redemandé', async () => {
  const sent = [], demandes = []; let t = 1000; const m = new Match({ code: 'ABCD', timing: { minTime: 1 }, rng: () => 0.3 }), a = new Authority({ match: m, now: () => t, broadcast: () => {}, send: (id, x) => sent.push([id, x]), nav: { ...FAUXNAV, navPrete: () => false, chargeNav: e => { demandes.push(e); return Promise.reject(new Error('panne')); } } }), warn = console.warn; console.warn = () => {};
  try {
    for (const id of ['p1', 'p2']) a.receive(id, { t: 'hi', v: 3, name: id }); a.tick(); assert.deepEqual(demandes, []); a.receive('p1', { t: 'start', era: 'neige' }); a.tick(); assert.deepEqual(demandes, ['neige']); await sleep(5);
    for (const id of ['p1', 'p2']) a.receive(id, { t: 'ld', r: 1 }); a.tick(); t = m.at; a.tick(); t += 12000; for (const id of ['p1', 'p2']) a.receive(id, { t: 'out', r: 1 }); a.tick(); assert.equal(m.phase, 'check');
    const d = makeRec(m.spawn, 11.9).data, g = m.gid('p2'), fin = { t: 'fin', r: 1, time: 11.9, len: d.length, hash: P.hash(d), fini: 0, q: 9 }; assert.ok(P.check(fin, P.C2A)); assert.equal(P.check({ ...fin, fini: 2 }, P.C2A), null);
    a.receive('p2', P.chunk(g, d, 0)); assert.equal(a.store.got(g), 0, 'pas annoncé'); a.receive('p2', fin); a.receive('p1', { t: 'out', r: 1, q: 1 }); a.receive('p1', P.chunk(g, d, 0)); a.tick(); assert.equal(m.phase, 'check'); t += 800; a.tick(); assert.deepEqual(sent.filter(x => x[1].t === 'rq'), [['p2', { t: 'rq', g, m: [0] }]]); a.receive('p2', P.chunk(g, d, 0)); a.tick(); assert.equal(m.phase, 'result'); assert.equal(m.ghosts[0].fini, 0);
  } finally { console.warn = warn; }
});

test('interpolation : fluide, sans glissade à la réapparition', () => {
  const i = new Interp(), o = {}; let max = 0, last = null; for (let f = 0; f < 240; f++) { const t = f / 60; if (f % 4 === 0) i.push({ t, x: t * 8, y: 0, z: 0, yaw: 3 + t, pitch: 0, flags: 1 }, t + 0.03); if (i.at(t, o) && f > 60) { if (last !== null) max = Math.max(max, Math.abs(o.x - last - 8 / 60)); last = o.x; } }
  assert.ok(max < 0.02, String(max)); assert.equal(i.push({ t: 1 }, 4), false); i.push({ t: 4, x: 200, y: 0, z: 0, yaw: 0, pitch: 0, flags: 0 }, 4.03); i.at(4.05, o); assert.ok(o.x < 40 || o.x === 200);
});

test('salon plein : le refus est répété tant que la demande revient', () => {
  const m = new Match({ code: 'ABCD' }), a = new Authority({ match: m, now: () => 0, send() {}, broadcast() {} }), hi = (id, q) => a.receive(id, { t: 'hi', v: P.VERSION, name: id, q });
  for (let i = 1; i <= 8; i++) assert.equal(hi('p' + i, 1), ''); assert.equal(hi('p9', 7), 'full'); assert.equal(hi('p9', 7), 'full', 'même demande, réponse perdue'); assert.ok(!a.acks.has('p9'));
  m.leave('p8'); assert.equal(hi('p9', 7), '', 'une place se libère'); assert.equal(hi('p9', 7), ''); assert.equal(m.players.size, 8);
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

test('room : inachevés rendus malgré les pertes, violets identiques chez tous, annonces', { timeout: 60000 }, async () => {
  const hub = new FakeHub({ loss: 0.1 }), { bots } = await room(4, hub, i => r => r === 1 ? (i ? null : 2.6) : null, { timing: { ...LOSSY, finish: 700, rendre: 8000 } }); /* un parcours rendu demande plusieurs messages, répétés au bout de 0,6 s : 2 s ne suffisaient pas toujours */ Object.defineProperty(bots[3], 'fin', { get: () => 0, set() {} }); // le quatrième n'a rien à rendre
  assert.equal(bots[0].net.startMatch({ rounds: 2 }), ''); let a = 0, z = 0; bots[0].net.on('phase', p => { if (p.phase === 'check' && !a) a = Date.now(); if (p.phase === 'result' && !z) z = Date.now(); }); await until(() => bots.every(b => b.net.phase === 'run' && b.net.round === 2), 20000);
  assert.ok(!bots[0].has('rendre') && bots.slice(1).every(b => b.count('rendre') === 1)); assert.ok(z - a < 7500, `${z - a} ms`); for (const b of bots) { assert.ok(!b.has('rejected')); const L = b.loads[1]; assert.deepEqual(L.ghosts.map(g => g.fini), [1, 0, 0]); assert.equal(L.missing, 0); assert.ok(L.ghosts[1].time > 2.5); }
  const N = bots.map(b => b.net), [f, u, v] = N[0].ghosts, D = N.map(n => n.destins()); for (const d of D) assert.deepEqual(d, D[0]); assert.equal(D[0].get(u.id).violet, u.time); assert.ok(D[0].get(u.id).tir > u.time + 7); assert.equal(D[0].get(f.id).tir, f.time); assert.equal(N[0].destins(), D[0], 'gardé en mémoire');
  N[1].ghostKilled(v.id); assert.equal(N[1].destins().get(v.id).mort.by, N[1].id, 'notre tir compte tout de suite'); await until(() => N.every(n => n.destins().get(v.id).mort?.live)); assert.equal(N[2].destins().get(v.id).tir, null); for (const b of bots) await b.stop();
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

test('actes : le fantôme emporte ses explosions ; en direct, les amis les reçoivent une seule fois', { timeout: 30000 }, async () => {
  const hub = new FakeHub({ loss: 0.05, lag: [10, 40] }), { bots } = await room(3, hub, i => () => 1.6 + i * 0.1), acts = [{ a: 'x', k: 'fut:-12,3,40', t: 0.5 }]; for (const b of bots) { b.rec = (sp, t) => ({ ...makeRec(sp, t), acts }); b.vu = []; b.net.on('boum', e => b.vu.push(e)); }
  bots[0].net.startMatch({ rounds: 2 }); await until(() => bots.every(b => b.net.phase === 'run')); hub.loss = 0; /* une explosion en direct n'est envoyée qu'une fois, exprès : perdue, elle revient avec le fantôme */ bots[1].net.boum('fut:-12,3,40'); bots[1].net.boum('<script>'); bots[0].net.boum('bonbonne:4,0,9'); await sleep(200); hub.loss = 0.05;
  await until(() => bots.every(b => b.loads.length === 2), 15000); for (const b of bots) assert.deepEqual(b.net.ghosts.map(g => g.rec.acts), [acts, acts, acts]);
  assert.deepEqual(bots[1].vu.map(e => e.k), ['bonbonne:4,0,9']); assert.deepEqual(bots[0].vu.map(e => [e.id, e.k]), [[bots[1].net.id, 'fut:-12,3,40']]); assert.ok(bots[2].vu.length <= 2); for (const b of bots) await b.stop();
});
