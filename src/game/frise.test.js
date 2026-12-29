import test from 'node:test'; import assert from 'node:assert/strict';
import { emptySave } from './save.js'; import { compteFrise, frise, friseOuverte } from './frise.js';
const L = (ghostKills = 0) => ({ time: 30, rank: 'A', stability: 1, ghostKills, rec: null });
test('la frise reste fermée tant qu’aucune fin n’a été vue', () => { const s = emptySave(); assert.equal(friseOuverte(s), false); assert.equal(friseOuverte(null), false); s.fins.push('poser'); assert.equal(friseOuverte(s), true); });
test('une fin vue se montre, les autres non, et l’acte II attend', () => {
  const s = emptySave(); s.unlocked = [5, 0]; s.fins = ['poser']; for (let c = 0; c < 5; c++) for (let l = 0; l < 4; l++) if (c < 4 || l < 3) s.chapters[c].loops[l] = L(c === 1 && l > 1 ? 2 : 0);
  const [a, b] = frise(s); assert.deepEqual(a.fins.map(f => [f.id, f.vue]), [['stable', false], ['tirer', false], ['poser', true]]); assert.ok(b.fins.every(f => !f.vue && f.id.endsWith('2')));
  assert.deepEqual(a.chapitres.map(c => c.tuees), [0, 4, 0, 0, 0]); assert.ok(a.chapitres.every(c => c.fini && c.ouvert)); assert.equal(a.chapitres[4].boucles[3], null);
  assert.equal(b.ouvert, true); assert.equal(b.fini, false); assert.deepEqual(b.chapitres.map(c => c.ouvert), [true, false, false, false]); assert.equal(b.chapitres[0].tuees, null);
});
test('enregistrements : deux par chapitre, comptés une fois', () => { const s = emptySave(); s.seen = ['lore-1', 'lore-18', 'sec-3']; const F = frise(s), T = F.flatMap(a => a.chapitres).flatMap(c => c.bandes); assert.equal(T.length, 18); assert.equal(T.filter(x => x.trouve).length, 2); assert.deepEqual(compteFrise(s), { fins: 0, surFins: 6, bandes: 2, surBandes: 18 }); });
