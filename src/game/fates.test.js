import test from 'node:test'; import assert from 'node:assert/strict'; import { fates, Recorder, cleanKills, validRecording } from './recorder.js'; import { checkRun } from '../net/match.js'; import { SPAWNS } from '../world/layout.js';
const g = (key, time, kills = [], alive = true) => ({ key, time, kills, alive });
test('la boucle 2 a abattu la boucle 1 : elle l’abat encore', () => { const a = g('b0', 20), b = g('b1', 25, [{ k: 'b0', t: 12 }]), f = fates([a, b]); assert.equal(f.get(a).t, 12); assert.equal(f.get(a).by, b); assert.equal(f.has(b), false); });
test('le tueur abattu : la victime est sauvée', () => { const a = g('b0', 20), b = g('b1', 25, [{ k: 'b0', t: 12 }], false); assert.equal(fates([a, b]).size, 0); });
test('une trace ralentie puis abattue après son heure tombe quand même avant de tirer', () => { const a = g('b0', 20), b = g('b1', 25, [{ k: 'b0', t: 23 }]); assert.ok(fates([a, b]).get(a).t < 20); });
test('chaîne : la 3 tue la 2 avant qu’elle ne tue la 1', () => { const a = g('b0', 20), b = g('b1', 25, [{ k: 'b0', t: 12 }]), c = g('b2', 30, [{ k: 'b1', t: 8 }]), f = fates([a, b, c]); assert.equal(f.has(a), false); assert.equal(f.get(b).by, c); c.kills[0].t = 15; assert.equal(fates([a, b, c]).get(a).by, b); });
test('enregistrement et relecture', () => { const r = new Recorder({}); r.kill('b0', 3.14159); assert.deepEqual(r.finish(5).kills, [{ k: 'b0', t: 3.142 }]); assert.deepEqual(cleanKills([{ k: 'b0', t: 1 }, { k: 1, t: 2 }, null, { k: 'b1', t: 'x' }]), [{ k: 'b0', t: 1 }]); assert.deepEqual(cleanKills('x'), []); });
test('une mort loin du départ reste un saut net : le parcours est accepté, le fantôme ne vole pas', () => {
  const s = SPAWNS.quai.pos, k = Math.hypot(s[0], s[2]), r = new Recorder({}), at = d => ({ pos: { x: s[0] * (1 - d / k), y: s[1], z: s[2] * (1 - d / k) }, yaw: 0, pitch: 0, flags: 1 }); let t = 0, d = 0;
  for (; d < 80; t += 1 / 60, d += .15) r.sample(t, at(d)); t += 1.6; for (d = 0; d < 100; t += 1 / 60, d += .15) r.sample(t, at(d)); assert.ok(!checkRun(r.finish(t).data, t, 'quai'));
});
test('enregistrement tronqué ou au base64 abîmé : écarté avant la lecture', () => {
  const r = new Recorder({ name: 'x', spawn: 'quai', era: 'nuit' }); for (let t = 0; t < 5; t += 1 / 60) r.sample(t, { pos: { x: 1, y: 2, z: 3 }, yaw: 0, pitch: 0, flags: 1 }); const R = r.finish(5);
  assert.ok(validRecording(R)); assert.ok(!validRecording({ ...R, data: R.data.slice(0, 401) })); assert.ok(!validRecording({ ...R, data: R.data.slice(0, 40) + '=' + R.data.slice(41) }));
});
