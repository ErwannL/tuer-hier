import test from 'node:test'; import assert from 'node:assert/strict'; globalThis.addEventListener ??= () => {}; const { cleanAgent } = await import('../medals.js'), { arepasser, aptes } = await import('./data.js');
import { REVU } from './data.js';
test('grappin changé : un ancien « apte » est à repasser, le reste est gardé, et on s’en souvient', () => {
  let a = cleanAgent({ xp: 500, aptes: { grappin: 9, carabine: 12 } }); assert.equal(a.aptes.grappin, undefined); assert.equal(a.aptes.carabine, 12); assert.ok(arepasser(a, 'grappin')); assert.equal(a.xp, 500);
  a = cleanAgent(JSON.parse(JSON.stringify(a))); assert.ok(arepasser(a, 'grappin')); a.aptes.grappin = 4; a.revu.grappin = REVU.grappin; a = cleanAgent(JSON.parse(JSON.stringify(a))); assert.equal(a.aptes.grappin, 4); assert.ok(!arepasser(a, 'grappin')); assert.equal(aptes(a), 2);
  assert.ok(!arepasser(cleanAgent({ aptes: { lame: 3 } }), 'grappin')); assert.ok(!arepasser(cleanAgent(null), 'grappin'));
});
