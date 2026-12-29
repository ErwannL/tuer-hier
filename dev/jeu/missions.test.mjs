// Règles pures des missions : node --test dev/jeu/missions.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { MISSIONS, missionOf, decale, reste, LEURRES } from '../../src/game/missions/data.js'; import { fuite, ronde, phases } from '../../src/game/missions/trajets.js';
import { Recorder, Playback, fates } from '../../src/game/recorder.js'; import { CHAPTERS } from '../../src/story/story.js';
const rec = (T, kills = []) => { const r = new Recorder({ spawn: 'quai', era: 'nuit' }); for (let t = 0; t <= T; t += 1 / 60) r.sample(t, { pos: { x: t * 5, y: 2, z: 100 }, yaw: 0, pitch: 0, flags: 3 }); for (const [k, t] of kills) r.kill(k, t); return r.finish(T); };

test('trente-six boucles, trente-six situations différentes, la première simple et la dernière intacte', () => {
  const t = MISSIONS.flat().map(m => m.type); assert.equal(t.length, 36); assert.equal(new Set(t).size, 36); assert.equal(t[0], 'simple'); assert.equal(t[19], 'finale'); assert.equal(CHAPTERS[4].loops[3].finale, true); assert.equal(t[35], 'premier'); assert.equal(CHAPTERS[8].loops[3].finale, true); assert.equal(CHAPTERS.length, 9); assert.equal(missionOf(9, 9), null);
  for (const m of MISSIONS.flat()) { assert.ok(m.par >= 15 && m.par <= 47, m.type + ' ' + m.par); assert.ok(m.avance >= 0 && m.avance <= 20, m.type + ' avance ' + m.avance); if (!['simple', 'finale', 'premier'].includes(m.type)) assert.ok(m.but.length > 20 && m.but.length < 110, m.type); }
});
test('la place de la cible ne dépend que du chrono et de l’alarme, et ne saute jamais (sauf saut de phase)', () => {
  for (const m of MISSIONS.flat()) if (m.chemin) for (const tA of [null, 6.3]) { const a = {}, b = {}; m.chemin(33.3, b, { tA }); m.chemin(4, {}, { tA }); m.chemin(33.3, a, { tA }); assert.deepEqual(a, b); if (m.type === 'phases') continue; let p = null; for (let t = 0; t < 120; t += 1 / 30) { m.chemin(t, a, { tA }); assert.ok([a.x, a.y, a.z, a.yaw, a.vx, a.vz].every(Number.isFinite)); if (p) assert.ok(Math.hypot(a.x - p[0], a.z - p[1]) < (/poursuite|camion|tram|front/.test(m.type) ? .5 : .2), `${m.type} saute à ${t.toFixed(2)}`); p = [a.x, a.z]; } }
});
test('leurres : aucune copie ne marche sur l’original', () => { for (let t = 0; t < 60; t += .5) for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) { const a = LEURRES[i](t, {}), b = LEURRES[j](t, {}); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 3); } });
test('saut de phase : quatre stations, dans l’ordre, aux bonnes secondes', () => { const m = MISSIONS[1][3]; assert.deepEqual([0, 8.9, 9.1, 18.1, 27.1, 36.1].map(t => m.chemin(t).i), [0, 0, 1, 2, 3, 0]); });
test('effondrement : chaque vanne rend du temps', () => { const m = MISSIONS[0][2]; assert.equal(reste(m, 10, 0), m.delai - 10); assert.equal(reste(m, m.delai, 2), 2 * m.gain); });
test('avance : la trace attend, puis refait exactement la même course, meurtres compris', () => {
  const r = rec(10, [['b0', 4]]), d = decale(r, 8), P = new Playback(r), D = new Playback(d); assert.equal(decale(r, 0), r); assert.ok(Math.abs(d.time - 18) < 1e-9); assert.ok(Math.abs(d.kills[0].t - 12) < 1e-9); assert.equal(r.kills[0].t, 4); assert.equal(D.at(3).x, P.at(0).x); assert.equal(D.at(3).vx, 0);
  for (const t of [0, 2.5, 7, 9.9]) assert.ok(Math.abs(D.at(t + 8).x - P.at(t).x) < 1e-6);
});
test('avance : la chaîne des meurtres entre traces ne change pas', () => {
  const L = [rec(14), rec(12, [['b0', 9]])], F = a => { const rows = L.map((r, i) => { const d = decale(r, a); return { key: 'b' + i, time: d.time, alive: true, kills: d.kills ?? [] }; }), f = fates(rows); return [f.has(rows[0]), f.has(rows[1]), +(f.get(rows[0]).t - a).toFixed(3)]; }; assert.deepEqual(F(0), F(10)); assert.deepEqual(F(0), [true, false, 9]);
});
test('fuite : plus vite que la marche, avec une pause pour viser', () => { const b = ronde([{ p: [0, 26, 18], wait: 3 }, { p: [18, 26, 0], wait: 2 }]), f = t => fuite(b, t, 5, {}); assert.ok(Math.hypot(f(8).x - f(7).x, f(8).z - f(7).z) > 3.5); assert.ok(Math.hypot(f(14).x - f(13).x, f(14).z - f(13).z) < .1); });
test('étapes : chaque situation a sa fiche, chaque touche citée existe', async () => { const { ETAPES } = await import('../../src/game/missions/etapes.js'), { DEFAULT_KEYS } = await import('../../src/player/input.js'); for (const C of MISSIONS) for (const m of C) assert.ok(ETAPES[m.type ?? 'simple'], m.type); for (const [k, f] of Object.entries(ETAPES)) for (const t of f.L) for (const x of t.match(/\{\w+\}/g) ?? []) assert.ok(x === '{poser}' || DEFAULT_KEYS[x.slice(1, -1)], k + ' ' + x); });
