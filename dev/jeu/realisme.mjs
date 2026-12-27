// Vues serrées sur ce que l'œil regarde le plus. VUES=arme:zenith:carabine:repos,garde:zenith:lourd:4,libre:aube:-6_3.8_169/2_14_120/75  Q=high|ultra NOM=avant N=images de mise en régime
// arme:<époque>:<arme>:<repos|vise|recharge@k|insp@t|course|coup> · garde:<époque>:<garde|eclaireur|lourd|cible>:<distance>[:geste[:champ]] (geste : debout, marche, mort@t, face, dos)
import { writeFileSync } from 'node:fs'; import { debloque } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque), Q = process.env.Q ?? 'high', nom = process.env.NOM ?? 'real', N = +(process.env.N ?? 8);
  await p.evaluate(async Q => { TH.settings.motionBlur = false; TH.game.applySettings({ quality: Q }); await TH.pleineTaille?.(); }, Q); let ere = null;
  for (const v of (process.env.VUES ?? 'arme:zenith:carabine:repos').split(',')) {
    const [genre, e, a, b, g = 'debout', champ = 75] = v.split(':'), t = Date.now();  console.log('vue', v);
    if (e !== ere) { ere = e; await p.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); }, e); await p.evaluate(e => TH.game.startEndless(e), e); await p.evaluate(() => TH.game.begin()); await p.run(4.5, 30); }
    const r = await p.evaluate(async ([genre, a, b, g, champ, N]) => {
      const { player: P, actors: A, camera: c, post, env, level } = TH, W = P.weaponSystem, vm = P.viewmodel, pas = (s, f = 60) => { for (let i = 0, n = Math.round(s * f); i < n; i++) { P.health = 100; TH.step(1 / f, false); } }; let info = {};
      document.querySelectorAll('body > *:not(canvas)').forEach(e => { e.style.visibility = 'hidden'; }); vm.visible = genre === 'arme'; P.enabled = true; const I = P.input; I.h0 ??= I.held; I.p0 ??= I.pressed; const K = new Set(), F = new Set(); I.held = k => K.has(k) || I.h0.call(I, k); I.pressed = k => F.delete(k) || I.p0.call(I, k);
      if (genre === 'arme') { for (const x of [...A.list]) if (x.kind !== 'target') A.remove(x); if (P.weapon.id !== a) W.select(a); pas(1.2); const [n, k] = b.split('@');
        if (n === 'vise') { K.add('aim'); pas(.7); } if (n === 'recharge') { P.weapon.ammo = 0; F.add('reload'); pas(({ carabine: 2.05, pistolet: 1.5, rail: 2.7 })[a] * k); } if (n === 'insp') { vm.inspect(); pas(+k); } if (n === 'course') { K.add('forward').add('sprint'); pas(.8); } if (n === 'coup') { F.add('melee'); pas(+(k ?? .12)); } if (n === 'tir') { K.add('fire'); F.add('fire'); pas(.034); }
      } else if (genre === 'garde') { let x = A.target; const [n, k] = g.split('@');
        for (const y of [...A.list]) if (y.kind !== 'target') A.remove(y); if (a !== 'cible') { const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)], X = P.pos.x + f[0] * b, Z = P.pos.z + f[1] * b; [x] = A.spawnGuards([{ variant: a, yaw: P.yaw + Math.PI + (n === 'dos' ? 2.7 : .5), route: n === 'marche' ? [[X - f[1] * 2, P.pos.y, Z + f[0] * 2], [X + f[1] * 6, P.pos.y, Z - f[0] * 6]] : [[X, P.pos.y, Z]] }]); }
        pas(n === 'marche' ? 1.3 : .5); if (n === 'mort') { x.hit(500, { part: 'body', point: x.chestPos.clone(), dir: x.pos.clone().sub(P.pos).normalize(), by: 'player', weapon: 'carabine' }); pas(+k); }
        const o = x.pos, q = Math.atan2(P.pos.x - o.x, P.pos.z - o.z), h = n === 'mort' ? .5 : 1.05; globalThis.vueDe = () => { c.position.set(o.x + Math.sin(q) * b, o.y + 1.55, o.z + Math.cos(q) * b); c.lookAt(o.x, o.y + h, o.z); c.fov = +champ; c.updateProjectionMatrix(); c.updateMatrixWorld(); }; vueDe(); info.dist = c.position.distanceTo(o); }
      else { const [q, u] = [a, b].map(s => s.split('_').map(Number)); globalThis.vueDe = () => { c.position.set(...q); c.lookAt(...u); c.fov = +champ; c.updateProjectionMatrix(); c.updateMatrixWorld(); }; vueDe(); for (let i = 0; i < 40; i++) { env.update(1 / 30); level.update(1 / 30); } }
      post.clear(); TH.clock.realDt = .05; for (let i = 0; i < N; i++) { if (genre !== 'arme') vueDe(); if (genre === 'libre') env.update(1 / 60); vm.visible = genre === 'arme'; post.render(i ? 1 / 60 : .5); TH.renderer.getContext().finish(); TH.renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); if (i < N - 1) await new Promise(f => setTimeout(f, 10)); /* une image à la fois : sans carte graphique, les commandes en attente mangent la mémoire */ } I.held = I.h0; I.pressed = I.p0; const url = TH.renderer.domElement.toDataURL('image/jpeg', .93); // lue dans la même tâche que le dernier rendu
      return { url, ...info, p: P.pos.toArray().map(v => +v.toFixed(1)), ...post.info };
    }, [genre, a, b, g, champ, N]);
    writeFileSync(`shots/jeu/${nom}-${v.replace(/[:/@]/g, '-')}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; console.log(v, (Date.now() - t) / 1000 | 0, 's', JSON.stringify(r));
  }
};
