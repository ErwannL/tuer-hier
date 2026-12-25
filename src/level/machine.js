// L'anneau de la machine à remonter le temps : deux anneaux mécaniques en cardan, cœur lumineux. Géométrie fusionnée par anneau.
import * as THREE from 'three';
import { Kit, TAU, RAD } from './builder.js';
import { C, ICE, rebar, rock } from './parts.js';

function ringGeo(R, seg, w, d, k, { from = 0, to = 360 } = {}) { // anneau vertical dans le plan xy
  const n = Math.round(seg * (to - from) / 360);
  for (let i = 0; i < n; i++) {
    const a = (from + (i + .5) * 360 / seg) * RAD, L = 2 * R * Math.sin(Math.PI / seg) * 1.02;
    k.at(Math.cos(a) * R, Math.sin(a) * R, 0, 0, () => {
      const big = i % 3 === 0; k.box('panel', 0, -w / 2, 0, L * .97, w, d, { c: .07, col: big ? C.dark : [.62, .64, .66], uo: i * .13 });
      if (big) { k.box('steel', 0, -w * .72, 0, L * .7, w * 1.44, d * 1.25, { c: .1, col: C.dark }); for (const s of [-1, 1]) { k.box('steel', 0, -w * .2, s * d * .66, L * .4, w * .4, .14, { c: .03, col: C.grey }); k.light(0, -.06, s * (d * .66 + .075), L * .28, .12, .03, ICE, { mat: 'led' }); } }
      else { for (const s of [-1, 1]) k.light(0, -w * .5 - .03, s * d * .22, L * .8, .05, .1, ICE, { mat: 'led' }); k.box('steel', 0, w * .5, 0, L * .5, .16, d * .5, { c: .02 }); }
      k.tube('dark', [[-L / 2, w * .3, d * .56], [0, w * .38, d * .62], [L / 2, w * .3, d * .56]], .06, 5);
    }, 0, a + Math.PI / 2);
  }
  if (to - from < 359) for (const e of [from, to]) { const a = e * RAD, p = [Math.cos(a) * R, Math.sin(a) * R, 0], s = e === from ? -1 : 1; for (let q = 0; q < 12; q++) rebar(k, [p[0] + k.r.s(.5), p[1] + k.r.s(.5), k.r.s(.4)], [-Math.sin(a) * s, Math.cos(a) * s, k.r.s(.5)], k.r.r(.6, 2)); }
}
export function createMachine(M, y, decay) {
  const group = new THREE.Group(); group.position.y = y; group.name = 'machine';
  const mk = f => { const k = new Kit({ era: '', decay: decay > .55 ? .3 : 0, seed: 3, H: () => 0 }); f(k); const g = new THREE.Group(); for (const b of k.buckets.values()) { const m = new THREE.Mesh(b.geometry(), M[b.mat]); m.castShadow = b.mat === 'panel'; g.add(m); } group.add(g); return g; };
  const ruin = decay > .9, old = decay > .55;
  const outer = mk(k => ringGeo(11.6, 36, 1.7, 1.9, k, ruin ? { from: 62, to: 330 } : {})), inner = mk(k => ringGeo(8.4, 27, 1.1, 1.3, k, ruin ? { from: 150, to: 385 } : {}));
  const core = new THREE.Group(), geo = new THREE.IcosahedronGeometry(1, 4); for (const s of [2.5, 1.5]) { const m = new THREE.Mesh(geo, M.core); m.scale.setScalar(s); m.renderOrder = 5; core.add(m); } group.add(core);
  return { group, core, update(t) {
    if (ruin) { outer.rotation.set(.34, .5, .1); inner.rotation.set(-.6, -.35 + Math.sin(t * .11) * .03, .5); core.scale.setScalar(1.15 + Math.sin(t * 2.1) * .05 + Math.sin(t * 7.7) * .03); }
    else { const w = old ? .35 : 1; outer.rotation.set(Math.sin(t * .13) * .12, t * .22 * w, 0); inner.rotation.set(t * .31 * w, t * .17 * w, 0); core.scale.setScalar(.86 + Math.sin(t * 1.3) * .04); }
  }, dispose() { group.traverse(o => o.geometry?.dispose()); } };
}
