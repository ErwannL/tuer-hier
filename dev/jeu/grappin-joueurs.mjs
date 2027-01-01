// Le grappin joué par un joueur nul, moyen et pro, sur les trois cartes : « je veux monter là-haut ». Vraie physique, sans image.
// ESSAI=$PWD/dev/jeu/grappin-joueurs.mjs node dev/jeu/integral-node.mjs essai   (N=60 essais par joueur et par carte, SITES=0,3,6, VOIR=1 : le détail des ratés)
// Chacun vise le haut d'un mur avec une erreur de main (écart-type en degrés) puis appuie UNE fois ; il avance ensuite ou non. Réussi : debout là-haut.
export default async ({ partir }) => {
  const G = TH.game, P = TH.player, I = P.input, R = (() => { let s = 7; return () => { s = s * 16807 % 2147483647; return s / 2147483647; }; })(), gauss = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.283 * R());
  const J = [['nul PC', { e: 4.5, avance: .5, regarde: 0 }], ['nul téléphone', { e: 6.5, avance: .35, regarde: 0 }], ['moyen PC', { e: 2, avance: .85 }], ['moyen téléphone', { e: 3, avance: .75 }], ['pro PC', { e: .5, avance: 1 }], ['pro téléphone', { e: 1.1, avance: 1 }]], N = +(process.env.N ?? 60);
  G.resetSave(); G.save.unlocked = [8, 3]; for (let i = 0; i < 9; i++) G.save.cine.push('intro' + i);
  for (const c of (process.env.SITES ?? '0,3,6').split(',').map(Number)) {
    G.startCareer(c, 0); await partir(); const ph = TH.physics, V = P.pos.clone().constructor, o = new V(), d = new V(), bas = new V(0, -1, 0); P.safe = true; for (const a of TH.actors.list) a.freeze?.(1e6);
    /* où un joueur a envie de monter : un mur entre 5 et 24 m, un toit plat derrière, de 3 à 14 m plus haut */
    const L = []; const S0 = P.pos.clone(); for (let essai = 0; essai < 60000 && L.length < N; essai++) {
      const a = R() * 6.283, r = Math.sqrt(R()) * 130, x = S0.x * .3 + Math.cos(a) * r, z = S0.z * .3 + Math.sin(a) * r, y = ph.ground(x, z, 60); if (y == null || !ph.fits(x, y + .06, z, .4, 1.8)) continue; const s = R() * 6.283; o.set(x, y + 1.6, z); d.set(-Math.sin(s), 0, -Math.cos(s));
      const h = ph.raycast(o, d, 24); if (!h || h.distance < 5 || Math.abs(h.normal.y) > .2 || h.object?.name === 'col-bord' || h.mover || /terrain|tronc|foret|roche/i.test(h.object?.name ?? '')) continue; const D = h.distance, mx = h.point.x, mz = h.point.z, nx = h.normal.x, nz = h.normal.z, t = ph.raycast(o.set(mx - nx * .7, y + 17, mz - nz * .7), bas, 14.5); if (!t || t.normal.y < .85 || t.point.y - y < 3 || t.point.y - y > 14) continue; const ty = t.point.y; if (!ph.fits(mx - nx * .9, ty + .1, mz - nz * .9, .4, 1.8)) continue;
      o.set(x, y + 1.6, z); d.set(mx + nx * .05 - x, ty - .35 - y - 1.6, mz + nz * .05 - z); const l = d.length(); if (l > 26 || l < 5) continue; const w = ph.raycast(o, d.normalize(), l + 1); if (!w || Math.abs(w.distance - l) > 1) continue; L.push({ p: [x, y + .05, z], v: [mx, ty - .35, mz], ty, D: l });
    }
    console.log(`carte ${c} : ${L.length} murs, hauteur moyenne ${(L.reduce((s, t) => s + t.ty - t.p[1], 0) / L.length).toFixed(1)} m`);
    for (const [nom, j] of J.filter(x => !process.env.QUI || x[0].includes(process.env.QUI))) {
      let un = 0, trois = 0, appuis = 0; const W = {}, B = [];
      for (const t of L) {
        TH.clock.t = 1; P.spawn({ pos: t.p, yaw: 0 }); P.enabled = P.lookEnabled = true; P.health = 100; P.grapple.reset(); let k = 0, ok = false; I.held = () => false; I.pressed = () => false; I.moveX = I.moveY = 0; pas(6); let va = R() < j.avance, vise = false; I.held = b => vise && b === 'forward';
        for (; k < 3 && !ok; k++) {
          for (let i = 0; i < 240 && P.grapple.charges < 1; i++) pas(1); o.set(...t.v).sub(P.eye); const D = o.length(); P.yaw = Math.atan2(-o.x, -o.z) + gauss() * j.e / 57.3; P.pitch = Math.asin(o.y / D) + gauss() * j.e / 57.3; pas(3); let mort = false; P.weaponSystem.outil(true); I.pressed = b => b === 'fire' && !mort && (mort = true); vise = va; let pris = false, fin = '', trace = '';
          for (let i = 0; i < 260; i++) { pas(1); if (P.grapple.on) pris = true; if (pris && !P.grapple.on && !fin) { fin = P.grapple.why; if (process.env.VOIR) trace = `bord ${P.grapple.bord} n ${P.grapple.normal.toArray().map(v => v.toFixed(2))} ancre-toit ${(P.grapple.anchor.y - t.ty).toFixed(2)} écart ${Math.hypot(P.grapple.anchor.x - t.v[0], P.grapple.anchor.z - t.v[2]).toFixed(1)} pieds-toit ${(P.pos.y - t.ty).toFixed(2)} dist ${Math.hypot(P.grapple.anchor.x - P.pos.x, P.grapple.anchor.z - P.pos.z).toFixed(2)} état ${P.state}`; } if (i > 20 && P.body.grounded && !P.grapple.busy) break; } vise = false; ok = P.body.grounded && P.pos.y > t.ty - .7; appuis++; if (!ok) { const w = pris ? 'accroché puis tombé (' + fin + ')' : 'rien accroché'; W[w] = (W[w] ?? 0) + 1; if (!k && B.length < 14) B.push(`${t.p.map(v => v.toFixed(1))} haut ${(t.ty - t.p[1]).toFixed(1)} à ${t.D.toFixed(1)} : ${w} ${trace}, fini ${(P.pos.y - t.ty).toFixed(1)} av ${va}`); } if (ok && !k) un++; if (!ok && P.pos.distanceTo(o.set(...t.p)) > 12) { P.spawn({ pos: t.p, yaw: 0 }); P.enabled = true; pas(6); } }
        if (ok) trois++;
      }
      console.log(`  ${nom.padEnd(16)} du premier coup ${Math.round(un / L.length * 100)} %   en trois ${Math.round(trois / L.length * 100)} %   ${JSON.stringify(W)}`); if (process.env.VOIR) for (const b of B) console.log('      ', b);
    } G.quit();
  }
  function pas(n) { for (let i = 0; i < n; i++) TH.step(1 / 60, false); }
};
