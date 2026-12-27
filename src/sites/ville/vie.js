// Un peu de vie dans les rues : pigeons qui picorent et s'envolent, mouettes sur le lac, vapeur des bouches les soirs de pluie. Décor seul : aucune règle n'en dépend.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../../level/builder.js';
import { sol } from './relief.js';
const T0 = .14, NID = [[-17, -8], [9, 19.5], [22, -14], [-6, -24], [2, 58], [-20, 206], [34, 206]], PAR = 11, MOUETTES = 9;
/** Grilles et bouches d'où monte la vapeur : [x, z]. */
const BOUCHES = [[-4.6, 86], [-26, -8], [19, 24], [-6, 136], [5.4, 176], [-55, 116], [108, 4], [-107, 30], [60, 4.6], [-60, -4.6], [4.4, -84], [150, 113]];
const teinte = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); c.set(v, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
/** Corps d'oiseau, avant vers -z, 33 cm : ventre, cou irisé, bec, queue. */
function corps() {
  const v = new THREE.SphereGeometry(.075, 9, 7).scale(1, .95, 1.75).rotateX(.22).translate(0, .13, 0), t = new THREE.SphereGeometry(.037, 7, 6).translate(0, .235, -.125), cou = new THREE.CylinderGeometry(.03, .055, .11, 7).rotateX(-.55).translate(0, .185, -.095), bec = new THREE.ConeGeometry(.011, .04, 5).rotateX(-Math.PI / 2).translate(0, .23, -.175), q = new THREE.BoxGeometry(.07, .012, .15).rotateX(.18).translate(0, .11, .19), L = [v, t, cou, bec, q]; for (const s of [-1, 1]) L.push(new THREE.CylinderGeometry(.006, .006, .08, 4).translate(s * .025, .04, .01));
  return teinte(mergeGeometries(L.map(g => g.toNonIndexed())), (x, y, z) => y < .078 ? [.42, .16, .12] : z < -.155 ? [.2, .18, .17] : z < -.07 && y > .15 && y < .215 ? [.12, .22, .17] : z > .19 ? [.09, .1, .12] : [.26, .28, .32]);
}
/** Une aile, attachée en x = 0, étendue vers +x. */
function aile() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.06, .16, .012, -.085, .16, 0, .05, 0, 0, -.06, .16, 0, .05, 0, 0, .085, .16, .012, -.085, .31, 0, -.01, .16, 0, .05], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(18), 2)); g.computeVertexNormals(); return teinte(g, (x, y, z) => x > .2 || z > .045 ? [.08, .09, .11] : [.33, .35, .39]); }

export function createVie(ctx) {
  const g = new THREE.Group(), r = rng(811), n = NID.length * PAR, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide }), blanc = new THREE.MeshStandardMaterial({ color: 0xdedcd6, roughness: .8, side: THREE.DoubleSide }), gC = corps(), gA = aile(), gM = gC.clone(), gB = gA.clone(); g.name = 'vie';
  const faire = (geo, m, k) => { const x = new THREE.InstancedMesh(geo, m, k); x.frustumCulled = false; x.castShadow = x.receiveShadow = false; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(x); return x; };
  const C = faire(gC, mat, n), A = faire(gA, mat, n * 2), MC = faire(gM, blanc, MOUETTES), MA = faire(gB, blanc, MOUETTES * 2), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(), qa = new THREE.Quaternion(), d = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const vols = NID.map(([x, z], i) => ({ x, z, y: 0, t: -1, i, sens: i % 2 ? 1 : -1 })), O = Array.from({ length: n }, (_, k) => { const V = vols[k / PAR | 0], a = r() * 6.283, R = .5 + Math.sqrt(r()) * 2.3; return { V, x: V.x + Math.cos(a) * R, z: V.z + Math.sin(a) * R, a: r() * 6.283, f: r() * 20, d: r() * .7, o: r() * 6.283, h: 7 + r() * 5, l: 5 + r() * 4 }; });
  let T = 0, actif = false, pluie = false, vap = 0, prochain = 0; const VOL = 15;
  const ailes = (M, k, bat, sc) => { qa.setFromAxisAngle(Z, bat); for (const c of [0, 1]) {  m4.compose(p, q, s.set(c ? -sc : sc, sc, sc)); m4.multiply(loc.makeRotationFromQuaternion(qa).setPosition(.03, .16, 0)); M.setMatrixAt(k * 2 + c, m4); } }, loc = new THREE.Matrix4();
  /** Un coup de feu ou un souffle : tout ce qui est à moins de R mètres s'envole. */
  const effraie = (P, R) => { if (!actif || !P || !g.parent?.parent) return; for (const V of vols) if (V.t < 0 && Math.hypot(V.x - P.x, V.z - P.z) < R) leve(V); }, leve = V => { V.t = 0; const c = ctx.camera?.position; if (c && Math.hypot(V.x - c.x, V.z - c.z) < 26) ctx.audio?.play?.('pas_tissu', { pos: d.set(V.x, V.y + 1, V.z), vol: .35, rate: 1.7 }); };
  ctx.events?.on('shot', x => effraie(x.pos, 34)); ctx.events?.on('explosion', x => effraie(x.point, 70));
  function pose() { for (const o of O) { o.y = sol(o.z) + T0; o.V.y = o.y; } }
  function oiseaux(cam, dt) {
    for (const V of vols) { if (V.t < 0) { if (Math.abs(cam.y - V.y) < 5 && Math.hypot(V.x - cam.x, V.z - cam.z) < 6.5) leve(V); } else if ((V.t += dt) > VOL) V.t = -1; }
    for (let k = 0; k < n; k++) {
      const o = O[k], V = o.V, loinV = Math.hypot(V.x - cam.x, V.z - cam.z) > 90; if (loinV) { m4.makeScale(0, 0, 0); C.setMatrixAt(k, m4); A.setMatrixAt(k * 2, m4); A.setMatrixAt(k * 2 + 1, m4); continue; }
      const t = V.t - o.d; if (V.t < 0 || t <= 0) { // au sol : il picore, fait trois pas, se retourne
        const u = T * .5 + o.f, c = Math.floor(u), f = u - c, pic = f < .35 ? Math.max(0, Math.sin(f * 18)) : 0, a = o.a + Math.sin(c * 12.9) * 1.4, pas = Math.sin(c * 7.3) * .25 * Math.min(1, f * 3); p.set(o.x - Math.sin(a) * pas, o.y, o.z - Math.cos(a) * pas); q.setFromEuler(e.set(-pic * .75, a, 0)); m4.compose(p, q, s.set(1, 1, 1)); C.setMatrixAt(k, m4); ailes(A, k, 0, .001); continue;
      }
      const m = VOL - o.d, w = Math.min(1, t / 2.6), b = Math.min(1, Math.max(0, m - t) / 2.6), mont = Math.min(w * (2 - w), b * (2 - b)), a = o.o + V.sens * t * .95, R = o.l * mont; const ax = V.x + (o.x - V.x) * (1 - mont) + Math.cos(a) * R, az = V.z + (o.z - V.z) * (1 - mont) + Math.sin(a) * R; // il tourne au-dessus de la place, puis revient à son pavé
      p.set(ax, o.y + mont * o.h, az); const cap = Math.atan2(Math.sin(a) * V.sens, -Math.cos(a) * V.sens); q.setFromEuler(e.set(b < 1 ? -.1 : (1 - w) * .7, cap, V.sens * -.35 * mont)); m4.compose(p, q, s.set(1, 1, 1)); C.setMatrixAt(k, m4); ailes(A, k, Math.sin(T * 44 + o.f * 9) * .95 + .15, 1);
    }
    C.instanceMatrix.needsUpdate = A.instanceMatrix.needsUpdate = true;
  }
  function mouettes() { for (let k = 0; k < MOUETTES; k++) { const a = T * (.13 + k * .008) + k * 2.4, R = 16 + k * 5, x = -30 + (k % 3) * 46 + Math.cos(a) * R, z = 272 + (k % 2) * 24 + Math.sin(a) * R * .7, y = 12 + k * 1.7 + Math.sin(T * .4 + k) * 1.6, plane = Math.sin(T * .7 + k * 1.9) > .15; p.set(x, y, z); q.setFromEuler(e.set(0, Math.atan2(Math.sin(a), -Math.cos(a) * .7), -.28)); m4.compose(p, q, s.set(1.5, 1.5, 1.5)); MC.setMatrixAt(k, m4); ailes(MA, k, plane ? .14 : Math.sin(T * 13 + k) * .5, 1.9); } MC.instanceMatrix.needsUpdate = MA.instanceMatrix.needsUpdate = true; }
  /** Vapeur : quatre bouffées par seconde, à la bouche la plus proche seulement. */
  function vapeur(cam, dt) { if ((vap -= dt) > 0) return; vap = .24; let n = 0; for (let k = 0; k < BOUCHES.length; k++) { const b = BOUCHES[(prochain + k) % BOUCHES.length]; if (Math.hypot(b[0] - cam.x, b[1] - cam.z) > 46) continue; ctx.vfx?.smoke?.(p.set(b[0], sol(b[1]) + T0 + .1, b[1]), VAPEUR); if (++n === 2) break; } prochain++; }
  const VAPEUR = { n: 1, size: .75, grow: 2.4, life: 3.4, speed: .5, spread: .4, alpha: .16, rise: 1.1, rgb: [.42, .44, .48] };
  pose(); return { group: g, epoque(L) { pluie = L.weather?.kind === 'rain'; actif = !pluie; C.visible = A.visible = MC.visible = MA.visible = actif; for (const V of vols) V.t = -1; },
    update(cam, dt) { if (!(dt > 0)) return; T += dt; if (pluie) return vapeur(cam, dt); if (ctx.settings.quality !== 'low' || (T * 30 | 0) % 2) { oiseaux(cam, dt); if (cam.z > 90) mouettes(); } } };
}
