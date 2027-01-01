import test from 'node:test'; import assert from 'node:assert/strict';
import { abat, emptySave, loadSave, mergeLoop, storeSave } from './save.js'; import { CACHETTES } from '../story/cachettes.js'; import { ENDINGS, LORE } from '../story/story.js'; import { LORE_SPOTS } from '../level/lore.js'; import { lore as VILLE } from '../sites/ville/postes.js'; import { lore as DESERT } from '../sites/desert/postes.js';
import { aRefaire, acteFini, compteFrise, enBoucles, frise, friseOuverte, reste } from './frise.js';
const L = (ghostKills = 0) => ({ time: 30, rank: 'A', stability: 1, ghostKills, rec: null });
test('la frise reste fermée tant qu’aucune fin n’a été vue', () => { const s = emptySave(); assert.equal(friseOuverte(s), false); assert.equal(friseOuverte(null), false); s.fins.push('poser'); assert.equal(friseOuverte(s), true); });
test('une fin vue se montre, les autres non, et l’acte II attend', () => {
  const s = emptySave(); s.unlocked = [5, 0]; s.fins = ['poser']; for (let c = 0; c < 5; c++) for (let l = 0; l < 4; l++) if (c < 4 || l < 3) s.chapters[c].loops[l] = L(c === 1 && l > 1 ? 2 : 0);
  const [a, b] = frise(s); assert.deepEqual(a.fins.map(f => [f.id, f.vue]), [['stable', false], ['tirer', false], ['poser', true]]); assert.ok(b.fins.every(f => !f.vue && f.id.endsWith('2')));
  assert.deepEqual(a.chapitres.map(c => c.tuees), [0, 4, 0, 0, 0]); assert.ok(a.chapitres.every(c => c.fini && c.ouvert)); assert.equal(a.chapitres[4].boucles[3], null);
  assert.equal(b.ouvert, true); assert.equal(b.fini, false); assert.deepEqual(b.chapitres.map(c => c.ouvert), [true, false, false, false]); assert.equal(b.chapitres[0].tuees, null);
});
test('les deux voies d’un chapitre se gardent : épargner une fois, abattre une autre', () => {
  const s = emptySave(); s.unlocked = [5, 0]; s.fins = ['tirer']; for (let l = 0; l < 4; l++) s.chapters[0].loops[l] = L(0); const voir = () => { const c = frise(s)[0].chapitres[0]; return [c.tuees, c.abattues]; };
  assert.deepEqual(voir(), [0, 0]); assert.equal(abat(s, 0, 2, 1), true); assert.equal(abat(s, 0, 2, 2), false); s.chapters[0].loops[2] = mergeLoop(s.chapters[0].loops[2], L(2)); assert.deepEqual(voir(), [0, 2]); abat(s, 0, 2, 1); assert.deepEqual(voir(), [0, 2]);
});
test('sauvegarde d’avant la 0.8.5 : la dernière course rend les traces abattues, et rien ne se perd en relisant', () => {
  const s = emptySave(), rec = { v: 1, era: 'nuit', spawn: 'quai', time: 30, data: '', kills: [{ k: 'b0', t: 2 }, { k: 'b1', t: 3 }, { k: 'b1', t: 4 }, { k: 'x', t: 5 }] }, avant = globalThis.localStorage; let brut = null; globalThis.localStorage = { getItem: () => brut, setItem: (k, v) => { brut = v; } };
  try { s.chapters[0].loops[1] = { ...L(1) }; s.chapters[0].abattues = [0, 0, 9, 'x']; s.chapters[0].loops[3] = { ...L(0), rec }; storeSave(s); const r = loadSave(); assert.deepEqual(r.chapters[0].abattues, [0, 1, 2, 2]); storeSave(r); assert.deepEqual(loadSave().chapters[0].abattues, [0, 1, 2, 2]); } finally { globalThis.localStorage = avant; }
});
test('chaque enregistrement dit où il est, avec les mots du niveau', () => { const L = [...LORE_SPOTS, ...VILLE, ...DESERT]; assert.equal(L.length, 18); for (const { id } of LORE) { assert.equal(CACHETTES[id][0], L.find(l => l.id === id).lieu); assert.ok(CACHETTES[id][1] >= 1 && CACHETTES[id][1] <= 4); } });
test('boucles à refaire pour épargner ses traces', () => { assert.deepEqual(aRefaire({ boucles: [L(0), L(1), null, L(2)] }), [2, 4]); assert.equal(enBoucles([3]), 'la boucle 3'); assert.equal(enBoucles([2, 3, 4]), 'les boucles 2, 3 et 4'); assert.equal(acteFini({ fins: ['poser2'] }, 1), true); assert.equal(acteFini({ fins: ['poser2'] }, 0), false); });
test('enregistrements : deux par chapitre, comptés une fois', () => { const s = emptySave(); s.seen = ['lore-1', 'lore-18', 'sec-3']; const F = frise(s), T = F.flatMap(a => a.chapitres).flatMap(c => c.bandes); assert.equal(T.length, 18); assert.equal(T.filter(x => x.trouve).length, 2); assert.deepEqual(compteFrise(s), { fins: 0, surFins: 6, bandes: 2, surBandes: 18 }); });
test('carrière finie : le menu dit ce qui reste vraiment', () => { const s = emptySave(), F = Object.keys(ENDINGS); s.fins = F.slice(0, -2); assert.match(reste(s).texte, /2 fins/); s.fins = F.slice(0, -1); assert.match(reste(s).texte, /une fin/);
  s.fins = F; s.seen = LORE.filter(x => x.chapter !== 4).map(x => x.id); assert.equal(reste(s).chapitre, 3); assert.match(reste(s).texte, /2 enregistrements/); s.seen = LORE.map(x => x.id); assert.equal(reste(s).chapitre, null); assert.match(reste(s).texte, /^Tout est trouvé/); });
