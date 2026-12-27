// L'anneau de la machine à remonter le temps : deux anneaux mécaniques en cardan, cœur lumineux. Géométrie fusionnée par anneau.
import * as THREE from 'three';
import { Kit, TAU, RAD } from './builder.js';
import { C, ICE, rebar, rock } from './parts.js';
import { gaine, tour, boulon, vers } from './props/fins.js';

function ringGeo(R, seg, w, d, k, { from = 0, to = 360 } = {}) { // anneau vertical dans le plan xy
  const n = Math.round(seg * (to - from) / 360);
  for (let i = 0; i < n; i++) {
    const a = (from + (i + .5) * 360 / seg) * RAD, L = 2 * R * Math.sin(Math.PI / seg) * 1.02;
    k.at(Math.cos(a) * R, Math.sin(a) * R, 0, 0, () => {
      const big = i % 3 === 0, g = big ? C.dark : [.62, .64, .66]; k.box('panel', 0, -w / 2 + .05, 0, L * .97, w - .1, d - .1, { col: g.map(v => v * .8), uo: i * .13 });
      // peau : quatre tôles vissées, joints creux entre elles
      for (const s of [-1, 1]) for (const e of [-1, 1]) { k.box('panel', e * L * .243, -w * .44, s * (d / 2 - .03), L * .46, w * .88, .06, { c: .014, col: g, uo: i * .13 + e * .4 }); for (const v of [-1, 1]) boulon(k, e * L * .433, v * w * .36, s * d / 2, .022, s > 0 ? 'z' : '-z'); if (e > 0) k.box('panel', 0, s * (w / 2 - .03) - .03, 0, L * .95, .06, d * .84, { c: .014, col: g }); }
      if (big) { // bloc bobine : carcasse, ailettes, brides boulonnées, voyant sous capot
        k.box('steel', 0, -w * .72, 0, L * .56, w * 1.44, d * 1.2, { c: .07, col: C.dark }); for (const u of [-1, 1]) { k.box('steel', u * L * .31, -w * .75, 0, .09, w * 1.5, d * 1.28, { c: .025, col: C.grey }); for (const s of [-1, 1]) for (const q of [-1, 0, 1]) boulon(k, u * (L * .31 + .045), q * w * .6, s * d * .56, .04, u > 0 ? 'x' : '-x'); }
        for (let q = 0; q < 7; q++) { const x = (q / 6 - .5) * L * .46; for (const s of [-1, 1]) k.box('steel', x, s * w * .76 - .05, 0, .028, .12, d * 1.1, { col: C.black }); }
        for (const s of [-1, 1]) { k.box('steel', 0, -w * .24, s * d * .62, L * .42, w * .48, .14, { c: .03, col: C.grey }); k.box('dark', 0, -w * .17, s * (d * .62 + .062), L * .34, w * .34, .02); k.light(0, -.06, s * (d * .62 + .08), L * .28, .12, .03, ICE, { mat: 'led' }); } }
      else { for (const s of [-1, 1]) k.light(0, -w * .5 - .03, s * d * .22, L * .8, .05, .1, ICE, { mat: 'led' }); k.box('steel', 0, w * .5, 0, L * .5, .16, d * .5, { c: .02 });
        if (i % 3 === 1) for (let q = -1; q < 2; q++) vers(k, q * L * .15, w * .5 + .16, 0, 'y', () => tour(k, 'laque', [[.09, 0, .6], [.06, .03], [.1, .06], [.06, .09], [.1, .12], [.06, .15], [.08, .18], [.03, .2], [.03, .26]], 7, { col: [.78, .76, .7], vif: .2 })); } // isolateurs
      // faisceau : deux conduites cuivrées et une gaine noire, tenues par des colliers
      for (const s of [-1, 1]) { gaine(k, 'dark', [[-L / 2, w * .3, s * d * .56], [0, w * .36, s * (d * .56 + (big ? .1 : .03))], [L / 2, w * .3, s * d * .56]], .055, 6); for (const e of [0, 1]) gaine(k, 'steel', [[-L / 2, -w * (.3 + e * .09), s * d * .55], [0, -w * (.3 + e * .09), s * (d * .55 + (big ? .11 : .02))], [L / 2, -w * (.3 + e * .09), s * d * .55]], .026, 4, { col: [.62, .4, .24] }); if (!big) { k.box('steel', 0, -w * .43, s * d * .555, .07, w * .18, .11, { col: C.black }); k.box('steel', 0, w * .28, s * d * .56, .07, w * .16, .15, { col: C.black }); } }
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
