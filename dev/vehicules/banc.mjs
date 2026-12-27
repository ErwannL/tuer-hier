// Banc de conduite sans navigateur : la vraie simulation sur une piste d'essai (plat, bosses, tremplin, murs, bordure, escalier, mur en biais, cuvette).
//   node dev/vehicules/banc.mjs [type] ; sert aussi à src/vehicles/sim.test.js
import * as THREE from 'three';
import { createPhysics } from '../../src/player/physics.js'; import { Corps } from '../../src/vehicles/sim.js'; import { TYPES } from '../../src/vehicles/types.js';
export function piste(surface = 'concrete') {
  const L = [], boite = (x, y, z, w, h, d, rx = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.updateMatrixWorld(true); m.userData.surface = surface; L.push(m); return m; };
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 90, 90).rotateX(-Math.PI / 2)); sol.userData.surface = surface; L.push(sol);
  boite(60, 2, 0, 4, 4, 200); boite(-60, 2, 0, .3, 4, 200); // murs le long de x = 58 et -60
  boite(150, 1.2, 0, 14, .4, 16, .22); // tremplin
  for (let i = 0; i < 14; i++) boite(-150, .06, -i * 3, 12, .24, .5); // ralentisseurs
  boite(200, .1, -40, 40, .2, 60); // trottoir de 20 cm
  for (let i = 0; i < 12; i++) boite(-200, .09 + i * .09, -i * .8, 12, .18 + i * .18, .8); // escalier
  boite(-200, 1.05, -30, 12, 2.1, 43); boite(0, 3, -300, 40, 6, 2, 0, .6);
  const ph = createPhysics({}); ph.build(L, []); return ph;
}
/** Roule t secondes ; pilote(corps, t) écrit les commandes. ips : images par seconde. */
export function rouler(ph, type, { pos = [0, .1, 0], yaw = 0, t = 6, ips = 60, mouille = 0, vit = 0, pilote = c => { c.cmd.gaz = 1; }, vu = null, monde = {}, stop = null } = {}) {
  const c = new Corps(type), M = { physics: ph, mouille, ...monde }; c.poser(pos, yaw); c.pilote = true; if (vit) c.vel.copy(c.av).multiplyScalar(vit); c.cmd.main = false; const R = { c, vmax: 0, choc: 0, air: 0, penche: 1, tete: 0, traj: [] };
  for (let k = 0; k * (1 / ips) < t && !stop?.(); k++) { pilote(c, k / ips); c.avance(1 / ips, M); R.vmax = Math.max(R.vmax, c.vel.length()); R.choc = Math.max(R.choc, c.choc); R.air = Math.max(R.air, c.enAir); R.penche = Math.min(R.penche, c.haut.y); vu?.(c, k / ips); }
  return R;
}
if (process.argv[1]?.endsWith('banc.mjs')) {
  const ph = piste(), T = process.argv[2] ? [process.argv[2]] : Object.keys(TYPES), f = x => +x.toFixed(2);
  for (const k of T) {
    const o = {}; let t0 = 0; let r = rouler(ph, k, { t: 9, pos: [0, .1, 300], vu: (c, t) => { if (!t0 && c.vel.length() > 20) t0 = t; } }); o['0-20 m/s'] = f(t0); o.vmax = f(r.vmax); o.droit = f(Math.abs(r.c.pos.x)); o.haut = f(r.c.pos.y);
    r = rouler(ph, k, { t: 3, pos: [0, .1, 300], vit: 25, pilote: c => { c.cmd.gaz = c.vel.dot(c.av) > .3 ? -1 : 0; } }); o['arrêt 25'] = f(300 - r.c.pos.z);
    for (const v of [10, 22]) { let y = 0, yy = null, sl = 0; r = rouler(ph, k, { t: 2.5, pos: [250, .1, 200], vit: v, pilote: c => { c.cmd.gaz = .5; c.cmd.braque = 1; }, vu: c => { if (yy !== null) y += Math.atan2(Math.sin(c.yaw - yy), Math.cos(c.yaw - yy)); yy = c.yaw; sl = Math.max(sl, Math.abs(c.glisseA)); } }); o['virage ' + v] = [f(y / 2.5), 'gl ' + f(sl), 'v ' + f(r.c.vel.length()), 'penche ' + f(r.penche)].join(' '); }
    { let y = 0, yy = null, sl = 0; r = rouler(ph, k, { t: 2.2, pos: [250, .1, 200], vit: 20, pilote: (c, t) => { c.cmd.gaz = 1; c.cmd.braque = 1; c.cmd.main = t < .7; }, vu: c => { if (yy !== null) y += Math.atan2(Math.sin(c.yaw - yy), Math.cos(c.yaw - yy)); yy = c.yaw; sl = Math.max(sl, Math.abs(c.glisseA)); } }); o.derapage = [f(y), 'gl ' + f(sl), 'v ' + f(r.c.vel.length())].join(' '); }
    r = rouler(ph, k, { t: 4, pos: [150, .1, 40], vit: 20 }); o.saut = ['air ' + f(r.air), 'haut.y ' + f(r.c.haut.y), 'z ' + f(r.c.pos.z)].join(' ');
    r = rouler(ph, k, { t: 3, pos: [-150, .1, 15], vit: 18 }); o.bosses = ['penche ' + f(r.penche), 'v ' + f(r.c.vel.length())].join(' ');
    r = rouler(ph, k, { t: 3, pos: [200, .1, 10], vit: 14 }); o.trottoir = ['y ' + f(r.c.pos.y), 'choc ' + f(r.choc), 'v ' + f(r.c.vel.length())].join(' ');
    r = rouler(ph, k, { t: 4, pos: [-200, .1, 15], vit: 12 }); o.escalier = ['y ' + f(r.c.pos.y), 'z ' + f(r.c.pos.z)].join(' ');
    r = rouler(ph, k, { t: 2, pos: [40, .1, 0], yaw: -Math.PI / 2, vit: 25, pilote: c => { c.cmd.gaz = 0; } }); o['mur face'] = ['x ' + f(r.c.pos.x), 'choc ' + f(r.choc), 'v ' + f(r.c.vel.length()), 'h ' + f(r.c.haut.y)].join(' ');
    r = rouler(ph, k, { t: 2.5, pos: [50, .1, 60], yaw: -.35, vit: 25 }); o['mur biais'] = ['x ' + f(r.c.pos.x), 'v ' + f(r.c.vel.length()), 'yaw ' + f(r.c.yaw)].join(' ');
    r = rouler(ph, k, { t: 6, pos: [50, .1, 0], yaw: -Math.PI / 2, vit: 5, pilote: (c, t) => { c.cmd.gaz = t < 3 ? 1 : -1; c.cmd.braque = t < 3 ? 1 : -1; } }); o['coincé'] = ['x ' + f(r.c.pos.x), 'z ' + f(r.c.pos.z)].join(' ');
    { const c = r.c; c.poser([250, 1.6, 200], 0); c.quat.setFromAxisAngle(new THREE.Vector3(0, 0, 1), 3); c.axes(); let td = 0; for (let i = 0; i < 240; i++) { c.cmd.gaz = 0; c.avance(1 / 60, { physics: ph }); if (c.haut.y < .5) td = i / 60; } o.retourne = ['remis en ' + f(td), 'haut.y ' + f(c.haut.y)].join(' '); }
    const a = [20, 30, 60, 144].map(ips => { const r = rouler(ph, k, { t: 5, ips, pos: [250, .1, 200], pilote: (c, t) => { c.cmd.gaz = 1; c.cmd.braque = t > 2 ? Math.sin(t * 2) * .6 : 0; } }); return r.c.pos.clone(); }); o['écart 20/30/60/144 i/s'] = a.map(p => f(p.distanceTo(a[2]))).join(' ');
    const t = performance.now(); rouler(ph, k, { t: 10, pos: [250, .1, 200], pilote: c => { c.cmd.gaz = 1; c.cmd.braque = .2; } }); o['ms/image'] = f((performance.now() - t) / 600); console.log(k); console.table(o);
  }
}
