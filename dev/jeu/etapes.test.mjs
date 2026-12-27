// Chaque situation a ses étapes, courtes, et la ligne en cours existe toujours.
import test from 'node:test'; import assert from 'node:assert/strict'; import { MISSIONS, RENCONTRE } from '../../src/game/missions/data.js'; import { ETAPES } from '../../src/game/missions/etapes.js';
test('une fiche par situation, lisible en marchant', () => {
  for (const m of MISSIONS.flat()) { if (RENCONTRE.has(m.type)) continue; const f = ETAPES[m.type]; assert.ok(f, m.type + ' sans étapes'); assert.ok(f.L.length >= 2 && f.L.length <= 3, m.type); for (const t of f.L) assert.ok(t.length >= 8 && t.length <= 76, `${m.type} : ${t.length} signes : ${t}`);
    for (const D of [2, 28, 90]) for (const ok of [false, true]) for (const t of [0, 5, 9, 12.5]) { const T = { alive: true, bulle: !ok, yaw: 0, pos: { x: 0, y: 0, z: 0 } }, c = { m, D, t, T, E: { ok, k: +ok, i: 0, g: 3, pres: 0, h: [1, 0, 0] }, player: { pos: { x: D, y: 0, z: 0 }, weapons: [] }, relais: [], leurres: [] }, i = f.i(c), k = f.k?.(c); assert.ok(Number.isInteger(i) && i >= 0 && i < f.L.length, `${m.type} rend ${i}`); assert.ok(k == null || k >= 0 && k <= 1, `${m.type} jauge ${k}`); } }
});
test('missions finales, défi et boucle infinie : la ligne en cours existe toujours', () => {
  for (const n of ['libre', 'finale', 'premier']) { const f = ETAPES[n]; assert.ok(f, n); for (const t of f.L) assert.ok(t.length >= 8 && t.length <= 76, t); for (const D of [2, 28, 90]) for (const fin of [undefined, 'nu', 'loin']) { const i = f.i({ D, fin, t: 3, T: { alive: true, pos: { x: 0, y: 0, z: 0 } }, E: {}, player: { pos: { x: D, y: 0, z: 0 } } }); assert.ok(Number.isInteger(i) && i >= 0 && i < f.L.length, `${n} rend ${i} à ${D} m`); } }
  assert.equal(ETAPES.finale.i({ D: 2, fin: 'nu', T: { pos: { x: 0, y: 0, z: 0 } }, player: { pos: { x: 2, y: 0, z: 0 } } }), 2);
});
