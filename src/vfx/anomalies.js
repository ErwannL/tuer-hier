// Anomalies temporelles autour du Noyau : le monde bégaie, de plus en plus fort au fil des chapitres.
// Purement visuel : aucune collision, aucun tirage partagé avec le jeu. Le calendrier dépend de l'époque et du chrono : chaque boucle revoit les mêmes, à la même seconde.
import * as THREE from 'three';
import { TILE } from './particles.js';
import { ECHO } from './shards.js';
import { REMANENCE } from '../world/couleurs.js';
import { CORE, siteDe } from '../world/layout.js';

const FORCE = { nuit: .35, crepuscule: .5, zenith: .65, neige: .82, aube: 1 }, RANG = { nuit: 1, crepuscule: 2, zenith: 3, neige: 4, aube: 5 };
/** Matière suspendue selon le temps qu'il fait : tuile, éclat, taille, couleur. */
const GOUTTE = {
  nuit: { tile: TILE.drop, add: 1, s: .044, c: [.75, 1.1, 1.35], a: .9 }, crepuscule: { tile: TILE.ember, add: 1, s: .036, c: [4.2, 1.1, .2], a: 1 }, zenith: { tile: TILE.glow, add: 1, s: .034, c: [1.7, 1.45, 1], a: 1 },
  neige: { tile: TILE.drop, add: 1, s: .042, c: [.8, .95, 1.1], a: 1 }, aube: { tile: TILE.drop, add: 1, s: .038, c: [1.4, 1.15, .8], a: .9 },
};
const hash = (a, b) => { let x = Math.imul(a * 374761393 + b * 668265263, 1274126177); x = Math.imul(x ^ x >>> 13, 1103515245); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const VERT = new THREE.Color(REMANENCE).toArray(), ICE = [.30, .70, .88], CHAUD = [1, .24, .04], NOYAU = new THREE.Vector3(CORE.x, CORE.terraceY + 2, CORE.z);

export function createAnomalies(ctx, k) {
  const { U, q, glow, shards, tracers, ondes, lev } = k, p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), col = [0, 0, 0];
  let F = FORCE[ctx.era] ?? .35, G = GOUTTE[ctx.era] ?? GOUTTE.nuit, rang = 1, T = 0, slot = -1, bat = 0, sursaut = 0, grain = 0, dernierT = 0;
  /** Le Noyau n'existe qu'à l'Institut. */
  const noyau = () => siteDe(ctx.era).id === 'institut';
  const dire = (kind, pos, radius, phase, plus) => ctx.events?.emit('anomaly', { kind, pos: pos.clone(), radius, phase, ...plus });

  /** Cailloux posés sur l'esplanade et la terrasse, une fois par époque. */
  function poser() {
    lev.ring.clear(); const g = ctx.physics?.ground; if (!g || !noyau()) return;
    for (let i = 0; i < k.max; i++) {
      const h = j => hash(i + 1, rang * 31 + j), haut = i % 5 < 2, r = haut ? 10.5 + 12 * h(0) : 25 + 21 * Math.sqrt(h(0)), an = h(1) * 6.283, x = Math.cos(an) * r, z = Math.sin(an) * r, y = g(x, z, haut ? 27.4 : 22.4), Y = typeof y === 'number' ? y : y?.y ?? y?.point?.y; if (!Number.isFinite(Y) || Y < 12) continue;
      const passage = haut && r > 15.5 && r < 20.5, s = passage ? .03 + .04 * h(2) : .035 + .17 * h(2) ** 3, t = .7 + .5 * h(3); // petit là où la cible marche : on la voit toujours
      lev.leve(x, Y, z, 1.6 + 9 * h(4) * (passage ? .5 : 1), 13 + 14 * h(5), h(6), s, (h(7) - .5) * 9, .36 * t, .35 * t, .34 * t, h(8) * 400);
    }
  }
  /** Poche où la pluie (neige, cendre, poussière) reste en l'air, puis repart, parfois vers le haut. */
  function poche(c, r, n, envers) {
    const L = 3.4 + 2 * F, m = n * k.K; for (let i = 0; i < m; i++) {
      const u = Math.random() * 6.283, v = Math.random() * 2 - 1, w = Math.sqrt(1 - v * v), l = r * Math.cbrt(Math.random()), x = c.x + Math.cos(u) * w * l, y = c.y + v * l * .8, z = c.z + Math.sin(u) * w * l, s = G.s * (.6 + Math.random() * .9), D = Math.random() * .5 + l / r * .25;
      q.reset(); q.x = x; q.y = y; q.z = z; q.delay = D; q.life = L - D; q.s0 = s * .7; q.s1 = s; q.rot = Math.random() * .4 - .2; q.tile = G.tile; q.add = G.add; q.col(G.c[0], G.c[1], G.c[2], G.a); q.vy = -.02; q.drag = 1; glow.emit();
      q.reset(); q.x = x; q.y = y; q.z = z; q.delay = L - .02; q.life = .55 + Math.random() * .4; q.s0 = q.s1 = s; q.rot = 0; q.tile = G.tile; q.add = G.add; q.col(G.c[0], G.c[1], G.c[2], G.a); q.grav = envers ? -13 : 11; q.floor = -1e5; glow.emit(); // tout repart d'un coup
    }
    k.post()?.heat?.(c, { radius: r * 1.1, strength: .22, ms: L * 1000 }); ondes.fire(c, { r: r * 1.25, w: .10, life: .9, k: .55, col: ICE, mode: 0 }); dire('suspension', c, r, 'start', { seconds: L, reverse: envers });
    k.after(L, (x => () => { ondes.fire(x, { r: r * 1.6, w: .12, life: .6, k: .7, col: ICE, mode: 0, inv: envers }); dire('suspension', x, r, 'end'); })(c.clone()));
  }
  /** Éclair rembobiné : il part du sol et remonte se ranger dans le ciel du Noyau. */
  function eclair(i) {
    const N = 15, an = hash(i, rang + 60) * 6.283, r = 27 + 17 * hash(i, rang + 61), x = Math.cos(an) * r, z = Math.sin(an) * r, y = k.floorUnder(x, 24, z, 12), y0 = y > -9e4 ? y : 20, e = k.soft() ? .35 : 1; let px = x, py = y0, pz = z;
    k.light(p.set(x, y0 + 1, z), .5, .8, 1, 46 * e, 15, .4); k.glowAt(glow, p, 1.6 * e, 3.2 * e, 4 * e, .3, 1.7, .16); k.sparks(p, d.set(0, 1, 0), { n: 26, speed: 9, spread: .5, life: .6, rgb: [.5, .85, 1], floor: -1e5, grav: -2 }); ondes.fire(p, { r: 6, w: .16, life: .5, k: .8 * e, col: ICE, mode: 0, inv: true });
    for (let j = 1; j <= N; j++) {
      const t = j / N, m = (1 - t) * 5.5; a.set(px, py, pz); px = x * (1 - t * .85) + (hash(i * 40 + j, 7) - .5) * m; pz = z * (1 - t * .85) + (hash(i * 40 + j, 8) - .5) * m; py = y0 + (92 - y0) * t ** 1.15; b.set(px, py, pz);
      const w = j * .020; tracers.put(a, b, 24, .9 * e, 1.4 * e, 1.9 * e, .15 - .06 * t, w); tracers.put(a, b, 24, .7 * e, 1.1 * e, 1.5 * e, .12 - .05 * t, w + .09); tracers.put(a, b, 24, .10 * e, .24 * e, .42 * e, .75 - .3 * t, w);
      if (j % 4 === 2 && j < 12) { d.set(px + (hash(i * 40 + j, 9) - .5) * 15, py - 4 - 5 * t, pz + (hash(i * 40 + j, 10) - .5) * 15); tracers.put(d, b, 60, .5 * e, .85 * e, 1.2 * e, .07, w - .02); } // les branches rejoignent le tronc
    }
    dire('eclair', p, 9, 'start');
  }
  /** Image rémanente : la même silhouette en plusieurs instants, le long d'un pas, verte et coupée en tranches. Jamais entière, jamais longtemps, sans nom ni arme tenue en joue : on ne la prend pas pour une trace. */
  function echo(c, yaw) {
    let src = null; for (const z of ctx.game?.state.ghosts ?? []) if (z.alive && z.actor?.object3D?.visible) { src = z.actor; break; } src ??= ctx.actors?.target; if (!src?.alive || !shards.releve(src.object3D, 240)) return;
    const n = 3 + Math.round(2 * F), o = src.pos, dy = yaw - (src.yaw ?? 0), sx = -Math.sin(yaw), sz = -Math.cos(yaw); for (let j = 0; j < n; j++) shards.echo(o.x, o.y, o.z, c.x + sx * j * .85, c.y, c.z + sz * j * .85, dy, sx * .5, 0, sz * .5, j * .22, ECHO.VERT, .055);
    k.light(p.set(c.x + sx * n * .4, c.y + 1.1, c.z + sz * n * .4), ...VERT, 7, 6, 1.9, 1.2); // le sol verdit sous elle
    for (let j = 0, m = 26 * k.K; j < m; j++) { const s = Math.random() * n * .85; q.reset(); q.x = c.x + sx * s + (Math.random() - .5) * .7; q.z = c.z + sz * s + (Math.random() - .5) * .7; q.y = c.y + Math.random() * 1.7; q.vy = .15 + Math.random() * .4; q.drag = .3; q.turb = .05; q.delay = Math.random() * .9; q.life = .8 + Math.random(); q.s0 = .006 + Math.random() * .010; q.s1 = .002; q.col(VERT[0] * 3, VERT[1] * 3, VERT[2] * 3); glow.emit(); }
    dire('echo', c, 2, 'start', { count: n });
  }
  /** Où montrer : une fois sur deux près du Noyau, sinon devant le joueur, sur le côté de sa course. */
  function lieu(i, haut) {
    const cam = ctx.camera.position, V = ctx.player?.vel, loin = cam.x * cam.x + cam.z * cam.z > 72 * 72;
    if (!loin && hash(i, 5) < .55) { const an = hash(i, 11) * 6.283, r = 24.5 + 18 * hash(i, 12); p.set(Math.cos(an) * r, 24, Math.sin(an) * r); }
    else { const s = V ? Math.hypot(V.x, V.z) : 0; if (s > 2) d.set(V.x / s, 0, V.z / s); else d.set(0, 0, -1).applyQuaternion(ctx.camera.quaternion).setY(0).normalize(); const l = 13 + 9 * hash(i, 13), c = (hash(i, 14) < .5 ? -1 : 1) * (3.6 + 4 * hash(i, 15)); p.set(cam.x + d.x * l - d.z * c, cam.y + 3, cam.z + d.z * l + d.x * c); }
    const y = k.floorUnder(p.x, p.y, p.z, 12); if (y < -9e4) return false; p.y = y + haut; return true;
  }
  /** Battement du Noyau. reste : secondes avant que la trace la plus rapide ne tire, ou null. */
  function battement(reste) {
    if (!noyau()) return;
    const pres = reste === null ? 0 : 1 - reste / 10, w = Math.max(F * .7, pres); for (let i = 0; i < 3; i++) col[i] = ICE[i] + (CHAUD[i] - ICE[i]) * Math.min(1, Math.max(0, (pres - .45) * 2.2));
    ondes.fire(NOYAU, { r: 30 + 34 * w, w: .13 + .12 * w, life: reste === null ? 1.9 : 1.05, k: .35 + .9 * w, col, mode: 3, pow: 1.2 }); sursaut = Math.max(sursaut, .35 + .9 * w);
    if (ctx.camera && ctx.camera.position.distanceToSquared(NOYAU) < 6400) k.post()?.shock?.(NOYAU, { radius: 26 + 18 * w, strength: .22 + .4 * w, ms: 900 }); dire('pouls', NOYAU, 30 + 34 * w, 'start', { remain: reste, strength: w });
  }

  ctx.events?.on('era', e => { F = FORCE[e.id] ?? F; G = GOUTTE[e.id] ?? G; rang = RANG[e.id] ?? 1; poser(); slot = -1; });
  return {
    get force() { return F; }, poche, eclair, echo, battement, poser,
    clear() { slot = -1; bat = 1.2; sursaut = 0; },
    update(dt) {
      if (!(dt > 0) || !ctx.camera || !ctx.game) return; const S = ctx.game.state, course = S.phase === 'run', t = course ? ctx.clock.t : T; T += dt; if (Math.abs(t - dernierT) > 1) slot = -1; dernierT = t;
      sursaut *= Math.exp(-2.6 * dt); U.uLev.value += (.35 + .65 * F + sursaut - U.uLev.value) * (1 - Math.exp(-9 * dt));
      // le pouls : lent d'ordinaire, puis calé sur les secondes qui restent avant le tir de la trace
      const r = course && S.timeToBeat != null ? S.timeToBeat - t : 99; if (r > 0 && r <= 10) { const pas = r > 5 ? 1 : .5, n = Math.ceil(r / pas); if (n !== bat) { bat = n; battement(r); } } else { if (bat >= 1000 || bat <= 20) bat = 1000 + t; if (t - (bat - 1000) > 9.5 - 4.5 * F) { bat = 1000 + t; battement(null); } if (bat - 1000 > t) bat = 1000 + t; }
      if (!course && S.mode) return; // écran titre : le Noyau vit aussi ; pendant une mise en place, il se tait
      const P = 5.4 - 2.6 * F, i = Math.floor(t / P); if (i !== slot) { const neuf = slot >= 0; slot = i; if (neuf || i === 0) { const h = hash(i, rang * 17 + 3); if (h < .24) eclair(i); else if (h < .66) { if (lieu(i, 2.3)) poche(p, 2.2 + 1.6 * F, 150 + 170 * F, hash(i, 4) < .3 + .4 * F); } else if (lieu(i, 0)) echo(p, hash(i, 16) * 6.283); } }
      // poussière de temps qui remonte le long de la tour
      if (noyau() && ctx.camera.position.x ** 2 + ctx.camera.position.z ** 2 < 4900) { grain += dt * (8 + 26 * F) * k.K; while (grain > 1) { grain--; const an = Math.random() * 6.283, l = 9.6 + Math.random() * 13; q.reset(); q.x = Math.cos(an) * l; q.z = Math.sin(an) * l; q.y = CORE.terraceY + .1 + Math.random() * 3; q.vy = .8 + Math.random() * 2.4; q.turb = .3; q.drag = .05; q.life = 2.5 + Math.random() * 3; q.s0 = .006 + Math.random() * .016; q.s1 = q.s0; q.col(.8, 1.7, 2.1, 1); glow.emit(); } }
    },
  };
}
