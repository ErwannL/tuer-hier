// Poussière, gerbes d'eau et de neige, fumée de pneus, étincelles, feu, marques au sol. S'appuie sur ctx.vfx ; les marques sont un seul ruban dessiné en un appel.
import * as THREE from 'three';
import { createFlammes } from './flammes.js';
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), p = V(), d = V(), u = V(), w = V();
/** Couleur et tenue de ce que les roues soulèvent. */
const SOUL = { dirt: { rgb: [.34, .27, .2], a: .34, n: 1, s: .55, l: 1.6 }, sable: { rgb: [.62, .47, .31], a: .42, n: 1.7, s: .8, l: 2.6 }, grass: { rgb: [.24, .22, .15], a: .2, n: .5, s: .4, l: 1.1 }, snow: { rgb: [.86, .9, .95], a: .5, n: 1.6, s: .6, l: 1.2 }, rock: { rgb: [.42, .4, .37], a: .22, n: .5, s: .45, l: 1.3 } };
const GOMME = [.62, .62, .63], GOUTTE = [.6, .66, .7];
export function createEffets(ctx, api) {
  const flammes = createFlammes(ctx), ev = ctx.events, N = { low: 300, medium: 700, high: 1400, ultra: 2200 }, max = 2200; let acc = new WeakMap(), marques = null, tete = 0;
  const K = () => ({ low: .35, medium: .65, high: 1, ultra: 1.5 }[ctx.settings.quality] ?? 1);
  // ---------- marques au sol : quads dans un anneau de sommets
  function ruban() {
    const g = new THREE.BufferGeometry(), P = new Float32Array(max * 12), C = new Float32Array(max * 16), I = new Uint32Array(max * 6); for (let i = 0; i < max; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(max * 12).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.name = 'traces-pneus'; m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1; ctx.scene.add(m); return m;
  }
  function marque(R, x, y, z, larg, rgb, al) {
    const m = marques ??= ruban(), L = R.m; if (!L) { R.m = { x, y, z, a: 0, lx: 0, lz: 0, ok: false }; return; } const dx = x - L.x, dz = z - L.z, l = Math.hypot(dx, dz); if (l < .22) return; if (l > 2.5 || Math.abs(y - L.y) > 1) { R.m = null; return; } const sx = -dz / l * larg / 2, sz = dx / l * larg / 2, P = m.geometry.attributes.position, C = m.geometry.attributes.color, i = tete * 4; if (!L.ok) { L.lx = sx; L.lz = sz; }
    const e = .012; P.setXYZ(i, L.x - L.lx, L.y + e, L.z - L.lz); P.setXYZ(i + 1, L.x + L.lx, L.y + e, L.z + L.lz); P.setXYZ(i + 2, x - sx, y + e, z - sz); P.setXYZ(i + 3, x + sx, y + e, z + sz); for (let k = 0; k < 4; k++) C.setXYZW(i + k, rgb[0], rgb[1], rgb[2], k < 2 ? L.a : al); P.addUpdateRange(i * 3, 12); C.addUpdateRange(i * 4, 16); P.needsUpdate = C.needsUpdate = true; tete = (tete + 1) % N[ctx.settings.quality ?? 'high']; L.x = x; L.y = y; L.z = z; L.a = al; L.lx = sx; L.lz = sz; L.ok = true;
  }
  const NOIR = [.018, .018, .02], CREUX = { snow: [.62, .68, .76], sable: [.17, .115, .065], dirt: [.085, .062, .043], grass: [.055, .048, .026] };
  function roues(v, dt) {
    const C = v.corps, k = K(), vit = v.speed, spect = v.genre === 'trace' || v.genre === 'distant'; let A = acc.get(v); if (!A) acc.set(v, A = { p: 0, f: 0, e: 0 });
    let poud = 0, gom = 0; for (const R of C.roues) {
      if (!R.sol) { R.m = null; continue; } const S = SOUL[R.surface], g = spect ? v.derape : R.glisse; if (CREUX[R.surface]) { if (!spect && vit > .6) marque(R, R.point.x, R.point.y, R.point.z, v.T.glisse ? (R.z > 0 ? .4 : .14) : v.T.masse > 5000 ? .42 : R.r * .56, CREUX[R.surface], (R.surface === 'grass' ? .28 : .5) * Math.min(1, vit / 3)); else R.m = null; } else if (!spect && g > .3 && vit > 2.5) marque(R, R.point.x, R.point.y, R.point.z, v.T.masse > 5000 ? .4 : R.r * .54, NOIR, Math.min(.72, (g - .2) * .9)); else R.m = null;
      if (R.z < 0 && C.roues.length > 2) continue; if (S) { poud += dt * k * S.n * (Math.min(vit, 26) * .55 + g * 16) * (vit > 2 || g > .3 ? 1 : 0); while (poud > 1) { poud--; souleve(v, R, S, g); } } else if (g > .32 && vit > 2.5) { gom += dt * k * 26 * g; while (gom > 1) { gom--; gomme(v, R, g); } }
      if (!S && api.monde.mouille > .4 && vit > 6 && Math.random() < dt * k * Math.min(30, vit * 1.4)) { p.copy(R.point); p.y += .08; d.copy(v.vel).multiplyScalar(-.16).setY(1.6); ctx.vfx.smoke(p, { n: 1, size: .5, grow: 3, life: .7, speed: 2.4, spread: 1.2, rgb: GOUTTE, alpha: .16, dir: d.normalize(), rise: -.4, turb: .1 }); }
    }
  }
  function souleve(v, R, S, g) { p.copy(R.point); p.y += .12; p.x += (Math.random() - .5) * .3; p.z += (Math.random() - .5) * .3; d.copy(v.vel).multiplyScalar(-.1); d.y = 1 + g; const f = Math.min(1, v.speed / 16 + g * .6); ctx.vfx.smoke(p, { n: 1, size: S.s * (.6 + f * .9), grow: 3.4, life: S.l * (.6 + f * .6), speed: .8 + f * 2, spread: .9, rgb: S.rgb, alpha: S.a * (.35 + f * .65), dir: d.normalize(), rise: .12, turb: .25, etire: .06 }); /* mottes et sable jetés par la roue : ils retombent derrière */ if (f > .35 && Math.random() < .5) { w.copy(v.vel).multiplyScalar(-1).setY(0).normalize(); w.y = .7 + Math.random() * .5; ctx.vfx.grains?.(p, w.normalize(), 3 + 5 * g, 3 + v.speed * .22, .5, .016, S.rgb, .95, .9); } }
  function gomme(v, R, g) { p.copy(R.point); p.y += .1; d.set(v.vel.x * -.05, 1, v.vel.z * -.05).normalize(); ctx.vfx.smoke(p, { n: 1, size: .5 + g * .5, grow: 3.6, life: 1.5 + g, speed: .8, spread: .7, rgb: GOMME, alpha: .1 + g * .2, dir: d, rise: .35, turb: .3 }); }
  /** Fumée du moteur, feu, échappement froid. */
  function etat(v, dt) {
    if (v.genre === 'distant') return; const k = v.hp / v.T.vie, A = acc.get(v) ?? {}, kk = K(); if (v.alive && k > .5 && !v.feu || v.genre === 'trace' && v.fondu > .6) return; const T = v.T; p.set(0, T.masse > 5000 ? 1.5 : T.taille[1] * .62, T.deux ? 0 : T.roues[0][2] * .95).applyQuaternion(v.quat).add(v.pos);
    const feu = v.feu > 0 || !v.alive && (v.brule ?? 0) > 0; if (!v.alive) v.brule = Math.max(0, (v.brule ?? 0) - dt); if (!v.alive && !feu) return; A.f = (A.f ?? 0) + dt * kk * (feu ? 34 : k < .25 ? 15 : 8);
    while (A.f > 1) { A.f--; w.copy(p); w.x += (Math.random() - .5) * (feu ? 1.1 : .4); w.z += (Math.random() - .5) * (feu ? 1.1 : .4); if (feu) { ctx.vfx.smoke(w, { n: 1, size: .9, grow: 3.2, life: 2.4, speed: 1.4, spread: .4, rgb: [.05, .05, .055], alpha: .5, rise: 1.5, turb: .4 }); if (Math.random() < .55) flammes.pose(w, (T.deux ? .45 : .7) + Math.random() * .5, .5 + Math.random() * .45); if (Math.random() < .06) ctx.vfx.sparks(w, UP, { n: 1, speed: 3.4, spread: .8, life: .9, size: .006, grav: -1 }); } else { const g = k < .25 ? .09 : .5; ctx.vfx.smoke(w, { n: 1, size: .5, grow: 3, life: 1.7, speed: 1, spread: .35, rgb: [g, g, g], alpha: k < .25 ? .4 : .22, rise: 1, turb: .3 }); } }
    if (feu && ctx.player.alive && !api.current && (v.t0 = (v.t0 ?? 0) - dt) <= 0) { v.t0 = .5; if (ctx.player.pos.distanceTo(p) < 1.7) ctx.player.damage(6, null); }
  }
  ev.on('vehicleImpact', ({ vehicle: v, speed, pos, normal, sol }) => {
    if (v.genre === 'trace') return; if (sol) { ctx.vfx.land?.(pos, Math.min(1, speed / 10)); return; } u.copy(normal ?? UP); const k = Math.min(1.5, speed / 12); if (speed > 4) ctx.vfx.sparks(pos, u, { n: 10 + 34 * k, speed: 4 + 6 * k, spread: 1.1, life: .5, size: .009 }); ctx.vfx.smoke(pos, { n: 1 + Math.round(3 * k), size: .5 + k * .4, life: 1.2, speed: 1.2, spread: 1, rgb: [.4, .38, .36], alpha: .22 + .16 * k, dir: u });
  });
  return {
    update(dt) { if (!(dt > 0)) return; flammes.update(dt); const c = ctx.camera.position; for (const v of api.list) { if (!v.vu) continue; if (c.distanceToSquared(v.pos) < 140 ** 2) { if (v.alive && !v.corps.dort && v.speed > .5) roues(v, dt); etat(v, dt); const C = v.corps; if (v.alive && C.frotte > .1 && !C.dort && Math.random() < dt * 60 * C.frotte) { d.copy(v.vel).multiplyScalar(-.06); d.y += .5; ctx.vfx.sparks(C.frotteP, d.normalize(), { n: 4 + 9 * C.frotte, speed: 3 + 6 * C.frotte, spread: .6, life: .4, size: .007 }); } } } },
    explose(v, o) { v.brule = 7; for (let i = 0; i < 3; i++) { d.set(Math.random() - .5, .8, Math.random() - .5).normalize(); ctx.vfx.sparks(o, d, { n: 40, speed: 13, spread: .8, life: 1.4, size: .012 }); } },
    porte() {}, vide() { flammes.vide(); if (marques) { marques.geometry.attributes.color.array.fill(0); marques.geometry.attributes.color.needsUpdate = true; } tete = 0; for (const v of api.list) for (const R of v.corps.roues) R.m = null; },
  };
}
