// Noms des touches : ce que voit un joueur selon sa langue, l'annonce du navigateur et ce qu'il frappe.
import test from 'node:test'; import assert from 'node:assert/strict';
let n = 0; const ZQSD = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
/** Charge une copie neuve du module dans un navigateur simulé. */
async function joueur({ langues = ['en-US'], fuseau = 'Asia/Tokyo', plan = null, garde = {} }) {
  let frappe = null; const LS = { ...garde }, F = Intl.DateTimeFormat.prototype.resolvedOptions;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { languages: langues, language: langues[0], keyboard: plan ? { getLayoutMap: async () => new Map(Object.entries(plan)) } : undefined } });
  globalThis.localStorage = { getItem: k => LS[k] ?? null, setItem: (k, v) => { LS[k] = String(v); } }; globalThis.addEventListener = (t, f) => { if (t === 'keydown') frappe = f; };
  Intl.DateTimeFormat.prototype.resolvedOptions = function () { return { ...F.call(this), timeZone: fuseau }; };
  try { const m = await import(`./keys.js?${++n}`); await new Promise(r => setTimeout(r)); return { m, LS, tape: (code, key) => frappe({ code, key }), dit: () => ZQSD.map(m.keyName).join('') }; } finally { Intl.DateTimeFormat.prototype.resolvedOptions = F; }
}
const US = { KeyQ: 'q', KeyA: 'a', KeyW: 'w', KeyS: 's', KeyD: 'd', KeyZ: 'z' }, FR = { ...US, KeyQ: 'a', KeyA: 'q', KeyW: 'z', KeyZ: 'w' };
test('langue française, clavier inconnu : ZQSD', async () => assert.equal((await joueur({ langues: ['fr-FR', 'en'] })).dit(), 'ZQSD'));
test('navigateur anglais mais fuseau de Paris : ZQSD', async () => assert.equal((await joueur({ fuseau: 'Europe/Paris' })).dit(), 'ZQSD'));
test('québécois : WASD', async () => assert.equal((await joueur({ langues: ['fr-CA'], fuseau: 'America/Toronto' })).dit(), 'WASD'));
test('annonce vide : la langue tranche', async () => assert.equal((await joueur({ langues: ['fr'], plan: { Foo: 'x' } })).dit(), 'ZQSD'));
test('annonce AZERTY sur un navigateur anglais : ZQSD', async () => assert.equal((await joueur({ plan: FR })).dit(), 'ZQSD'));
test("une frappe l'emporte sur une annonce fausse, et reste en mémoire", async () => {
  const j = await joueur({ langues: ['fr'], plan: US }); assert.equal(j.dit(), 'WASD'); let dit = 0; j.m.onLayout(() => dit++); j.tape('KeyW', 'z'); assert.equal(j.dit(), 'ZQSD'); assert.equal(dit > 0, true);
  assert.equal((await joueur({ langues: ['fr'], plan: US, garde: j.LS })).dit(), 'ZQSD');
});
test('retour au QWERTY dès la première lettre', async () => { const j = await joueur({ langues: ['fr'] }); j.tape('KeyA', 'a'); assert.equal(j.dit(), 'WASD'); });
test('le réglage du joueur passe avant tout', async () => { const j = await joueur({ plan: US }); j.m.setLayout('azerty'); assert.equal(j.dit(), 'ZQSD'); });
