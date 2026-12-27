import test from 'node:test'; import assert from 'node:assert/strict'; import { departs, MISSIONS } from './data.js';
const g = (i, time, d, kills) => ({ key: 'b' + i, rec: { time, ...(d ? { departs: d } : null), ...(kills ? { kills: kills.map(k => ({ k, t: 9 })) } : null) } }), M = { but: 'x', avance: 4, par: 10 };
test('la dernière trace part à l’avance, les autres gardent leur retard sur elle', () => assert.deepEqual(departs(M, [g(0, 30), g(1, 30, { b0: 6 })]), [10, 4]));
test('celle qui abat décide : la boucle 1 part comme dans la course de la boucle 2', () => assert.deepEqual(departs(null, [g(0, 30), g(1, 30, { b0: 6 }, ['b0']), g(2, 30, { b0: 9, b1: 16 })]), [22, 16, 0]));
test('sans meurtre, la dernière course décide', () => assert.deepEqual(departs(null, [g(0, 30), g(1, 30, { b0: 6 }), g(2, 30, { b0: 9, b1: 1 })]), [9, 1, 0]));
test('jamais avant zéro, et une seule trace part à l’avance', () => { assert.ok(departs(M, [g(0, 30, null), g(1, 30, { b0: 0 }), g(2, 30, { b0: 0, b1: 3 }, ['b1'])]).every(x => x >= 4)); assert.deepEqual(departs(M, [g(0, 30)]), [4]); assert.deepEqual(departs(M, []), []); });
test('ancienne sauvegarde : le départ d’alors est recalculé', () => { for (let c = 0; c < MISSIONS.length; c++) { const D = departs(MISSIONS[c][2] ?? null, [g(0, 25), g(1, 40, null, ['b0'])], c); assert.ok(D.every(Number.isFinite) && D[0] >= D[1], c + ' ' + D); } });
