// Scénarios de la vue subjective, communs à main.js (navigateur) et apercu.js (sans navigateur). gestes(ctx, joueur) -> joue(nom).
// Noms : <arme>_<geste> ou <arme>_<geste>@<temps en ms, ou fraction pour un rechargement>.
export function gestes(ctx, p) {
const keys = new Set(), hits = new Set(); p.enabled = true; p.input.held = a => keys.has(a); p.input.pressed = a => hits.delete(a); let mur = 0, ws = 0; Object.defineProperty(p, 'wallSide', { get: () => mur || ws, set: v => { ws = v; } });
const step = (s) => { for (let i = 0, n = Math.round(s * 120); i < n; i++) { ctx.clock.tick(1 / 120); ctx.physics.update(ctx.clock.t); p.update(ctx.clock.dt); } };
const S = {
  repos() {}, visee() { keys.add('aim'); step(.6); }, recul() { keys.add('fire'); hits.add('fire'); step(.018); }, reculvise() { keys.add('aim'); step(.5); keys.add('fire'); hits.add('fire'); step(.03); },
  sprint() { keys.add('forward').add('sprint'); step(.9); }, glisse() { keys.add('forward').add('sprint'); step(.8); keys.add('crouch'); step(.35); }, lance() { hits.add('grenade'); step(.16); }, lance2() { hits.add('grenade'); step(.24); }, sort() { step(-1); },
  coup() { hits.add('melee'); step(.14); }, coup1() { hits.add('melee'); step(.08); }, coup2() { hits.add('melee'); step(.19); }, coup3() { hits.add('melee'); step(.62); hits.add('melee'); step(.15); },
};
for (const [n, k] of [['r1', .13], ['r2', .30], ['r3', .52], ['r4', .72], ['r5', .8], ['r6', .9]]) S[n] = () => { p.weapon.ammo = 0; hits.add('reload'); step(p.weaponSystem ? { carabine: 2.05, pistolet: 1.5, rail: 2.7 }[p.weapon.id] * k : 0); };
const DUR = { carabine: [1.55, 2.05], pistolet: [1.2, 1.5], rail: [2.3, 2.7] };
const G = {
  plein: (w, v) => { p.weapon.ammo = 3; hits.add('reload'); step(DUR[w][0] * v); }, vide: (w, v) => { p.weapon.ammo = 0; hits.add('reload'); step(DUR[w][1] * v); }, sort: (w, v) => { p.weaponSystem.select(w === 'pistolet' ? 'carabine' : 'pistolet'); step(1); p.weaponSystem.select(w); step(.17 + v / 1000); },
  coupa: (w, v) => { hits.add('melee'); step(v / 1000); }, coupb: (w, v) => { hits.add('melee'); step(.62); hits.add('melee'); step(v / 1000); }, lance: (w, v) => { hits.add('grenade'); step(v / 1000); }, insp: (w, v) => { p.viewmodel.inspect(); step(v / 1000); }, tir: (w, v) => { keys.add('fire'); hits.add('fire'); step(.017); keys.delete('fire'); step(v / 1000); },
  marche: (w, v) => { keys.add('forward'); step(.8 + v / 1000); }, course: (w, v) => { keys.add('forward').add('sprint'); step(.9 + v / 1000); }, glisse: (w, v) => { keys.add('forward').add('sprint'); step(.8); keys.add('crouch'); step(v / 1000); },
  murg: (w, v) => { mur = -1; keys.add('forward'); step(.4 + v / 1000); }, murd: (w, v) => { mur = 1; keys.add('forward'); step(.4 + v / 1000); }, vise: (w, v) => { keys.add('aim'); step(v / 1000); },
};
return name => { const [w, a0] = name.split('_'), [a, val] = a0.split('@'); mur = 0; keys.clear(); hits.clear(); p.spawn({ pos: [0, 0, 0], yaw: 0, pitch: -.03 }); p.weaponSystem.reset(); if (p.weapon.id !== w) p.weaponSystem.select(w); step(1.3); ctx.clock.t = 27.4; val !== undefined ? G[a](w, +val) : S[a](); };
}
