// Armes en vrai jeu sur trois époques : /home/claude/nav node tools/essai.mjs dev/player/epoques.mjs 960 540 ; puis python3 dev/player/mosaique.py
import { debloque, pars } from '../jeu/lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque); for (const [c, n] of [[0, 'e0'], [2, 'e2'], [4, 'e4']]) {
    await pars(p, c, 1); await p.evaluate(() => { const I = TH.player.input; if (!TH.K) { TH.K = new Set(); TH.P = new Set(); const h = I.held, q = I.pressed; I.held = a => TH.K.has(a) || h(a); I.pressed = a => TH.P.delete(a) || q(a); } TH.K.clear(); });
    const joue = (arme, geste, s) => p.evaluate(([arme, geste, s]) => { const P = TH.player, W = P.weaponSystem; P.health = 100; TH.K.clear(); W.reset(); if (W.id !== arme) W.select(arme); for (let i = 0; i < 80; i++) TH.step(1 / 60, false); if (geste === 'vide') P.weapon.ammo = 0; if (geste === 'plein') P.weapon.ammo = 2; const t = { vide: 'reload', plein: 'reload', lame: 'melee', grenade: 'grenade' }[geste]; if (t) TH.P.add(t); if (geste === 'course') TH.K.add('forward').add('sprint'); if (geste === 'insp') P.viewmodel.inspect(); for (let i = 0; i < Math.round(s * 60); i++) { P.health = 100; TH.step(1 / 60, false); } }, [arme, geste, s]);
    for (const [a, g, s] of c === 0 ? [['pistolet', 'repos', 0], ['pistolet', 'vide', .81], ['rail', 'repos', 0], ['rail', 'insp', 2.4]] : c === 2 ? [['carabine', 'repos', 0], ['carabine', 'plein', 1.1], ['lame', 'repos', 0], ['lame', 'lame', .14], ['carabine', 'grenade', .16]] : [['rail', 'plein', .4], ['pistolet', 'insp', 1.2], ['carabine', 'course', .5], ['rail', 'repos', 0]]) { await joue(a, g, s); await p.snap(`${n}-${a}-${g}`, true); }
    await p.evaluate(() => TH.game.quit?.()); await p.waitForTimeout(300);
  }
};
