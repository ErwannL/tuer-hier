// Combien de mains au volant ? Chaque engin, vu du siège : pistolet sorti, rechargement, stase, arme rangée. Compte les bras visibles (1 gauche, 1 droit au plus) et VUES=1 dessine.
// VUES=1 ENGINS=moto,camion node tools/essai.mjs dev/jeu/mains.mjs 800 450
import { FANTOME, debloque } from './lib.mjs';
export default async ({ open }) => {
  const V = !!process.env.VUES, p = await open('#essai', (V ? '' : FANTOME) + `(${debloque})();`), S = (f, a) => p.evaluate(f, a), B = await S(() => 0);
  await S(() => { TH.game.startEpreuve('moto'); }); await p.waitForFunction(() => TH.game.state.phase === 'countdown' && !TH.ui.current, null, { polling: 50 }); await S(() => { for (let i = 0; i < 110; i++) TH.step(1 / 60, false); });
  for (const type of (process.env.ENGINS ?? 'berline,4x4,moto,camion,motoneige').split(',')) for (const arme of V ? ['pistolet'] : ['pistolet', 'carabine', 'rail', 'lame', 'grappin']) {
    await S(([type, arme]) => { const P = TH.player, V = TH.vehicles; TH.clock.t = 1; /* le temps de l’épreuve ne finit jamais */ if (P.vehicle) V.exit(); for (let i = 0; i < 20; i++) TH.step(1 / 60, false); P.setLoadout(['carabine', 'pistolet', 'rail', 'lame', 'grenade']); P.weaponSystem.select(arme); for (let i = 0; i < 60; i++) TH.step(1 / 60, false); if (window.__v) V.retire(window.__v); const v = V.essai(type, P.pos.clone().set(96, 12.3, 147.5), -Math.PI / 2, 1); window.__v = v.id; V.enter(v, { force: true }); for (let i = 0; i < 60; i++) TH.step(1 / 60, false); P.pitch = -.75; }, [type, arme]);
    const etat = () => S(() => { const P = TH.player, vm = P.viewmodel, c = TH.scene.children.concat(), cond = TH.vehicles.conduite.bras?.() ?? null, vu = !vm.cache; let g = 0, d = 0; if (vu) { const A = vm.root.children; d++; if (A[4].visible) g++; } return { arme: P.weaponSystem.id, etat: P.weaponSystem.state, vm: [g, d], corps: cond }; });
    for (const [nom, k, n] of [['range', null, 1], ['tir', 'fire', 8], ['recharge', 'reload', 40], ['stase', 'grenade', 14], ['apres', null, 200]]) {
      const suite = await S(async ([k, n]) => { const I = TH.player.input, o = []; if (k) { I.appuie(k); } for (let i = 0; i < n; i++) { TH.step(1 / 60, false); if (i === 2 && k) I.relache(k); TH.player.pitch = -.75; const vm = TH.player.viewmodel, b = TH.vehicles.conduite.bras(), A = vm.root.children, g = (vm.cache ? 0 : +A[4].visible) + b[0], d = (vm.cache ? 0 : 1) + b[1]; if (g > 1 || d > 1 || g + d < 1) o.push([i, g, d]); } return o; }, [k, n]); const e = await etat();
      if (suite.length) process.exitCode = 1; if (suite.length || V || arme === "pistolet") console.log(suite.length ? 'NON' : 'ok ', type, arme, nom, JSON.stringify(e), JSON.stringify(suite.slice(0, 3))); if (V) await p.snap(`mains-${type}-${nom}`); if (nom === 'recharge' || nom === 'stase') await S(() => { for (let i = 0; i < 110; i++) TH.step(1 / 60, false); });
    } if (!V) console.log('vu', type, arme);
  }
};
