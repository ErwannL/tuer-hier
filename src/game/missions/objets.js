// Objets de mission : relais à abattre, badge, écran, empreintes. Fabriqués avec la trousse et les matières du niveau : aucun programme de plus, aucune lampe.
import * as THREE from 'three';
import { Kit } from '../../level/builder.js';
import { C } from '../../level/parts.js'; import { nappe, conge, tour, bloc, fil, vis, face, trait, plage, texte, ton } from '../../level/props/fin.js'; import { citerne } from '../../level/props/vehicules.js'; import { tram as tramVille } from '../../sites/ville/mobilier.js'; import { vantail } from '../../sites/ville/tram.js'; import { carteBadge, agrandi } from '../../level/props/papiers.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), SANG = [1, .30, .10], VERT = [.35, .95, .75], v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), cache = {};
/** Le long de la motrice : flancs pleins et porte du milieu (m, de part et d'autre du milieu). */
export const TRAM_PORTES = [[-.75, .75]], TRAM_PLEIN = [[-6.6, -.75], [.75, 6.6]];
export const FORMES = {
  relais(k) { // armoire de coupure sur socle, porte à ouïes, deux isolateurs de porcelaine reliés par une barre ; les voyants viennent de relaisVif
    const col = [.40, .43, .41], N = [1, 1, 1]; bloc(k, 'concrete', 0, 0, 0, 1.1, .22, .9, .03, 2, { div: [4, 2, 3], col: (p, f) => f === 'y+' ? [.8, .79, .76] : ton([.72, .71, .68], .8 + .9 * (p[1] + .11)) }); for (const x of [-.44, .44]) for (const z of [-.34, .34]) { k.box('steel', x, .218, z, .09, .008, .09, { col: C.dark }); k.at(x, 0, z, 0, () => vis(k, 0, .225, 0, .016, { t: 'hex' })); }
    bloc(k, 'steel', 0, .21, 0, .78, .05, .54, .006, 1, { col: C.dark }); bloc(k, 'paint', 0, .24, 0, .74, 1.1, .5, .018, 2, { div: [2, 6, 2], col: (p, f) => ton(col, .76 + .24 * clamp((p[1] + .55) * 3)) }); bloc(k, 'steel', 0, 1.34, 0, .86, .035, .62, .01, 2, { col: C.dark }); bloc(k, 'steel', 0, 1.374, 0, .7, .036, .46, .012, 1, { col: C.dark });
    for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => { bloc(k, 'paint', 0, .3, .252, .64, .98, .018, .006, 2, { div: [1, 3, 1], col: ton(col, 1.06) }); for (const y of [.42, 1.08]) k.at(-.325, y, .262, 0, () => tour(k, 'steel', [[.011, 0], [.011, .09], [0, .09]], 10, { col: C.grey })); for (let j = 0; j < 6; j++) { const y = .335 + j * .03; k.box('dark', 0, y, .2612, .42, .014, .002); bloc(k, 'paint', 0, y + .011, .265, .43, .007, .012, .003, 1, { col, sans: ['z-'] }); }
      face(k, .245, .8, .261, () => { bloc(k, 'dark', 0, 0, 0, .05, .014, .19, .008, 1, { col: N }); bloc(k, 'steel', 0, .012, -.01, .026, .026, .12, .008, 2, { col: C.light }); }); k.decal('danger', -.03, .72, .2625, 180, .28, .28); face(k, 0, 1.2, .2615, () => { plage(k, 0, 0, .3, .05, { col: [.74, .70, .56], y: .0006 }); texte(k, 'RELAIS DE CHAMP', 0, .009, .018, { al: 'c', gras: .15, y: .0012 }); for (const x of [-.14, .14]) vis(k, x, 0, 0, .005, { seg: 6, t: 'fente' }); trait(k, [[-.29, .82], [-.1, .79], [.05, .8]], .002, { col: [.7, .7, .66], a: .6, y: .0009 }); for (const [x, l] of [[-.27, .3], [-.12, .2], [.1, .26], [.28, .34]]) trait(k, [[x, -.075], [x + .004, l * .5], [x + .002, l]], t => .012 * (1 - t) + .003, { col: [.13, .055, .02], a: t => .32 * (1 - t), y: .0008 }); }); });
    for (const s of [-1, 1]) { k.at(s * .22, 0, 0, 0, () => { tour(k, 'steel', conge([[.075, 1.40], [.075, 1.425], [.045, 1.435], [.045, 1.45]], .004, 1), 18, { col: C.dark }); const P = [[.052, 1.445]]; for (let i = 0; i < 4; i++) { const y = 1.46 + i * .082; P.push([.052, y], [.108, y + .012], [.11, y + .022], [.07, y + .042], [.05, y + .056]); } P.push([.046, 1.80], [.03, 1.808], [0, 1.808]); tour(k, 'paint', conge(P, .006, 1), 20, { col: (a, y, r) => ton([.34, .13, .055], r > .1 ? 1.25 : .8), vif: 1.1 }); tour(k, 'steel', conge([[.034, 1.80], [.034, 1.83], [.02, 1.835], [.02, 1.85], [0, 1.85]], .003, 1), 14, { col: C.light }); });
      fil(k, 'dark', [[s * .22, 1.82, -.02], [s * .27, 1.80, -.1], [s * .36, 1.6, -.24], [s * .33, 1.1, -.30], [s * .34, .4, -.31], [s * .4, .235, -.34]], .016, 8, { m: 5, col: N }); }
  },
  relaisVif(k) { for (const s of [-1, 1]) k.light(0, 1.02, s * .26, .56, .07, .04, SANG, { mat: 'led' }); for (const s of [-1, 1]) k.light(s * .375, .4, 0, .02, .75, .06, SANG, { mat: 'led' }); k.light(0, 1.86, 0, .5, .05, .05, SANG, { mat: 'led' }); },
  badge(k) { agrandi(k, 2.5, () => carteBadge(k, 'badge')); k.light(0, .19, .004, .2, .012, .01, VERT, { mat: 'led' }); k.light(0, -.6, 0, .02, .34, .02, VERT, { mat: 'led' }); },
  ecran(k) { // paravent de cinq panneaux : cadre d'acier, tôle nervurée, charnières, pieds à platine
    for (let i = -2; i <= 2; i++) { const a = i * .22, x = Math.sin(a) * .95, z = -Math.cos(a) * .95; k.at(x, 0, z, -a, () => { bloc(k, 'panel', 0, .28, 0, .2, 1.5, .016, .003, 1, { col: C.dark, div: [1, 3, 1] }); for (const s of [-1, 1]) { bloc(k, 'steel', s * .098, .22, 0, .022, 1.62, .038, .006, 1, { col: C.dark }); for (let j = 0; j < 3; j++) bloc(k, 'panel', 0, .46 + j * .42, s * .008, .13, .26, .012, .005, 1, { col: C.grey }); for (const y of [.36, 1.02, 1.7]) k.at(s * .098, y, .021, 0, () => vis(k, 0, 0, 0, .007, { t: 'hex' }), Math.PI / 2); } bloc(k, 'steel', 0, .275, 0, .21, .03, .034, .005, 1, { col: C.dark }); bloc(k, 'steel', 0, 1.765, 0, .21, .03, .034, .005, 1, { col: C.dark });
      bloc(k, 'steel', 0, .222, 0, .206, .02, .05, .004, 1, { col: C.dark }); bloc(k, 'steel', 0, 1.838, 0, .206, .012, .05, .004, 1, { col: C.dark }); }); k.light(x, 1.8, z, .2, .035, .045, SANG, { mat: 'led', ry: -a }); k.light(x, .24, z, .2, .035, .045, SANG, { mat: 'led', ry: -a }); }
    for (const i of [-1.5, 1.5]) { const a = i * .22, x = Math.sin(a) * .95, z = -Math.cos(a) * .95; k.at(x, 0, z, -a, () => { bloc(k, 'steel', 0, 0, 0, .1, .014, .42, .005, 1, { col: C.dark }); bloc(k, 'steel', 0, .01, 0, .03, .27, .03, .005, 1, { col: C.dark }); }); }
  },
  citerne(k) { citerne(k, { col: [.72, .30, .10] }); }, citerneVif(k) { for (const s of [-1, 1]) k.light(s * .83, 1.0, 0, .02, .06, 1.6, SANG, { mat: 'led' }); },
  /** Bâche tendue sur quatre poteaux, 5,4 m de côté : vraie ombre, vrai repère. */
  bache(k) { // toile lacée sur quatre poteaux : ventre, plis tendus vers les angles, ourlet, œillets, sandows, haubans à tendeur
    const h = 3.1, r = 2.7, N = 26, W = r - .1, T = [.52, .47, .36], H = (u, v) => { const c = Math.max(Math.abs(u), Math.abs(v)), e = Math.min(1 - Math.abs(u), 1 - Math.abs(v)); return h + u * v * .12 - (1 - u * u) * (1 - v * v) * .22 + .016 * Math.sin((u - v) * 23) * (.25 + .75 * c) * Math.min(1, e * 9) + .012 * Math.sin((u + v) * 17 + 1) * Math.abs(u * v) * Math.min(1, e * 9) - .02 * Math.sin(Math.PI * 4 * (Math.abs(u) > Math.abs(v) ? v : u)) ** 2 * clamp(c * 6 - 5); };
    const B = (u, v) => [1 - .035 * (1 - v * v), 1 - .035 * (1 - u * u)], f = (a, b) => { const u = a * 2 - 1, v = b * 2 - 1, [p, q] = B(u, v); return [u * W * p, H(u, v), v * W * q]; };
    for (const env of [false, true]) nappe(k, 'sack', N, N, env ? f : (a, b) => { const p = f(a, b); p[1] += .003; return p; }, { env: !env, uv: (u, v) => [u * 11, v * 11], col: (a, b) => { const l = Math.abs((a * 3) % 1 - .5) > .485 || Math.max(Math.abs(a - .5), Math.abs(b - .5)) > .485, s = .93 + .09 * Math.sin(a * 19 + b * 7) * Math.sin(b * 23 - a * 5); return ton(env ? [.30, .27, .21] : T, s * (l ? .72 : 1)); } });
    for (const x of [1 / 6, 1 / 2, 5 / 6]) if (x !== .5) for (const e of [.004, -.002]) fil(k, 'sack', Array.from({ length: 27 }, (_, i) => { const p = f(x + .0, i / 26); p[1] += e; return p; }), .006, 4, { col: ton(T, .7) });
    const bord = []; for (let q = 0; q < 4; q++) for (let i = 0; i < 26; i++) { const t = i / 26; bord.push(q === 0 ? f(t, 0) : q === 1 ? f(1, t) : q === 2 ? f(1 - t, 1) : f(0, 1 - t)); } bord.push(bord[0]); fil(k, 'sack', bord, .012, 6, { bout: 0, col: ton(T, .66) }); for (let i = 3; i < bord.length - 1; i += 5) { const p = bord[i]; k.at(p[0] * .985, p[1] + .004, p[2] * .985, 0, () => tour(k, 'steel', [[.024, 0], [.022, .006], [.013, .006], [.012, 0]], 10, { col: [.86, .70, .40] })); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const t = [x * (r - .15), h + (x * z > 0 ? .12 : -.12), z * (r - .15)], p = [x * r, 0, z * r]; fil(k, 'steel', [p, t], .036, 12, { col: C.dark }); bloc(k, 'steel', p[0], 0, p[2], .24, .012, .24, .004, 1, { col: C.dark }); for (const a of [-.09, .09]) vis(k, p[0] + a, .012, p[2] + a, .014, { t: 'hex' }); k.at(p[0] * .975, 1.25, p[2] * .975, 0, () => tour(k, 'steel', [[.044, 0], [.044, .07], [.03, .075]], 12, { col: C.grey })); k.at(...t, 0, () => { tour(k, 'steel', conge([[.045, -.05], [.045, .03], [.02, .045], [0, .045]], .006, 1), 12, { col: C.dark }); });
      const an = [x * (r + 1.1), .2, z * (r + 1.1)], ha = [x * (r - .15), h, z * (r - .15)], m = q => an.map((w, i) => w + (ha[i] - w) * q); fil(k, 'dark', [an, ha], .0085, 6, { col: [1, 1, 1] }); fil(k, 'steel', [m(.12), m(.22)], q => .011 + .010 * Math.sin(q * Math.PI), 8, { m: 4, col: C.light }); k.at(an[0], 0, an[2], Math.atan2(x, z), () => { fil(k, 'steel', [[0, -.05, .05], [0, .24, -.03]], .017, 8, { col: C.dark }); fil(k, 'steel', [[-.03, .2, -.03], [0, .23, -.055], [.03, .2, -.03]], .008, 6, { m: 3, col: C.grey }); }); }
  },
  gobelet(k) { // carton : fond en retrait, bord roulé, café, bague ondulée, trait d'encre
    tour(k, 'paint', [[.0275, .003], [.0285, 0], [.0372, .104], [.0395, .1065], [.0398, .1095], [.038, .1112], [.0362, .109], [.035, .092], [0, .092]], 24, { vif: 1, col: (a, y, r) => r < .0356 && y < .1 && y > .09 ? [.045, .02, .01] : [.80, .77, .69] }); tour(k, 'paint', [[.0315, .026], [.0345, .026], [.0378, .072], [.0352, .072]], 48, { col: (a, y) => ton([.42, .27, .15], .85 + .25 * Math.sin(a * 24)), bosse: a => [Math.sin(a * 24) * .0004, 0], vif: .5 });
  },
  parapluie(k) { // huit baleines : toile tendue en festons, coulisseau, contre-fiches, mât, poignée de bois
    const n = 8, r = .56, F = (a, u) => { const q = ((a / (Math.PI * 2) * n) % 1 + 1) % 1, c = 4 * q * (1 - q), R = r * u * (1 - .085 * c * u * u); return [Math.sin(a) * R, .30 - u * u * .24 + .012 * c * u * (1 - u) * 4 - .004, Math.cos(a) * R]; }, col = [1, 1, 1];
    for (const env of [false, true]) nappe(k, 'dark', n * 4, 6, (u, v) => { const p = F(u * Math.PI * 2, v); if (env) p[1] -= .002; return p; }, { env, col: (u, v) => { const q = (u * n) % 1; return ton(col, env ? .55 : .86 + .14 * Math.sin(q * Math.PI)); } });
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, P = [.04, .35, .7, 1.015].map(u => { const p = F(a, u); p[1] -= .006; return p; }); fil(k, 'steel', P, .0022, 5, { m: 2, col: C.light }); const m = F(a, .5); fil(k, 'steel', [[Math.sin(a) * .013, .02, Math.cos(a) * .013], [m[0], m[1] - .008, m[2]]], .0019, 4, { col: C.light }); const e = F(a, 1); k.at(e[0], e[1] - .008, e[2], 0, () => tour(k, 'steel', [[.004, 0], [.004, .008], [0, .012]], 6, { col: [1, 1, .97] })); }
    fil(k, 'steel', [[0, -.6, 0], [0, .31, 0]], .0062, 10, { col: C.grey }); for (const [y, l, R] of [[.0, .05, .014], [-.02, .012, .017], [.285, .022, .02]]) k.at(0, y, 0, 0, () => tour(k, 'dark', [[R * .5, 0], [R, .002], [R, l], [R * .5, l + .003]], 12, { col })); fil(k, 'steel', [[0, .30, 0], [0, .36, 0]], t => .0065 - .004 * t, 8, { col: C.light });
    fil(k, 'wood', [[0, -.55, 0], [0, -.63, 0], [.004, -.68, 0], [.02, -.71, 0], [.042, -.716, 0], [.062, -.70, 0], [.07, -.675, 0]], t => .0125 + .0012 * Math.sin(t * 3), 12, { m: 4, col: [.42, .25, .13] }); k.at(0, -.556, 0, 0, () => tour(k, 'steel', [[.0135, 0], [.0142, .002], [.0142, .012], [.0135, .014]], 14, { col: [.86, .70, .40] }));
  },
  /** Motrice de la ville (mobilier.js), tournée dans l'axe z ; plancher à .35, une grande porte au milieu de chaque flanc (tramPortes). */
  tram(k) { k.at(0, 0, 0, Math.PI / 2, () => tramVille(k, { lampes: 0, fin: 1 })); },
  tramPortes(k) { for (const s of [-1, 1]) for (const q of [0, 1]) { const l = .75; k.at(s * 1.115, .36, -.75 + l * (q + .5), s * Math.PI / 2, () => vantail(k, l, (q ? 1 : -1) * s)); } },
  rayon(k) { k.light(0, -.5, 0, 1, 1, 1, SANG, { mat: 'led' }); },
};
/** Maille prête à poser ; les géométries sont gardées d'une course à l'autre. */
export function objet(ctx, nom, ombre = true) {
  let G = cache[nom]; if (!G) { const k = new Kit({ era: 'aube', decay: 0, seed: 3, H: () => 0 }); k.zone('mission'); FORMES[nom](k); G = cache[nom] = [...k.buckets.values()].map(b => [b.geometry(), b.mat]); }
  const g = new THREE.Group(); for (const [geo, mat] of G) { const m = new THREE.Mesh(geo, ctx.level.materials[mat]); m.castShadow = ombre && !/led|lamp|decal/.test(mat); m.receiveShadow = m.castShadow; g.add(m); } ctx.scene.add(g); return g;
}
/** Volumes pleins d'un objet, dans son repère : [largeur, hauteur, profondeur, x, y, z] (y au milieu). On bute dessus, on peut monter dessus, les balles s'y arrêtent. */
export const PLEINS = {
  relais: [[1.1, .22, .9, 0, .11, 0], [.8, 1.18, .58, 0, .79, 0], [.62, .46, .26, 0, 1.61, 0]], citerne: [[1.9, 2.1, 4.5, 0, 1.05, -.12]],
  bache: [-1, 1].flatMap(x => [-1, 1].map(z => [.13, 3.1, .13, x * 2.64, 1.55, z * 2.64])),
};
/** Rend solide un objet déjà posé et qui ne bouge plus. Rend de quoi l'enlever. */
export function solide(ctx, nom, pos, yaw = 0) {
  const q = new THREE.Quaternion().setFromAxisAngle(UP, yaw), qi = q.clone().invert(), l = new THREE.Vector3(), dedans = b => { l.copy(b).sub(pos).applyQuaternion(qi); return PLEINS[nom].some(([sx, sy, sz, x, y, z]) => Math.abs(l.x - x) <= sx / 2 + .02 && Math.abs(l.y - y) <= sy / 2 + .02 && Math.abs(l.z - z) <= sz / 2 + .02); }, L = PLEINS[nom].map(([sx, sy, sz, x, y, z]) => { const c = new THREE.Vector3(x, y, z).applyQuaternion(q).add(pos); return { size: [sx, sy, sz], dedans, surface: nom === 'relais' && sy < .3 ? 'concrete' : 'metal', at(t, p, r) { p.copy(c); r.copy(q); } }; });
  ctx.physics.ajouter?.(L); return () => { for (const s of L) ctx.physics.retire?.(s); L.length = 0; };
}
let nappeZ = null, fondZ = null;
/** Zone où se tenir : un cercle de lumière posé sur le relief et un trait vertical au milieu, visible de loin ; remplit(k) la colore de 0 à 1, en tournant depuis le nord. Géométrie propre à l'endroit : appeler jette() à la fin. */
export function zone(ctx, pos, rayon, haut = 16) {
  const k = new Kit({ era: 'aube', decay: 0, seed: 3, H: () => 0 }), n = 40, l = rayon * Math.PI * 2 / n * .62; k.zone('mission');
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.sin(a) * rayon, z = Math.cos(a) * rayon, y = ctx.physics.ground(pos.x + x, pos.z + z, pos.y + 2.5); if (y == null || Math.abs(y - pos.y) > 2.4) continue; k.light(x, y - pos.y + .05, z, l, .04, .15, SANG, { mat: 'led', ry: a }); }
  k.light(0, 1.95, 0, .05, haut, .05, SANG, { mat: 'led' }); const g = new THREE.Group(), G = [...k.buckets.values()].map(b => { const o = b.geometry(); g.add(new THREE.Mesh(o, ctx.level.materials[b.mat])); return o; });
  g.position.copy(pos); ctx.scene.add(g);
  // le disque : secteurs rangés dans le sens du tour, si bien que « plein à k » n'est qu'une longueur de tirage
  const S = 72, A = 5, P = [], I = [], alt = (x, z) => { const y = ctx.physics.ground(pos.x + x, pos.z + z, pos.y + 2.5); return y == null || Math.abs(y - pos.y) > 2.4 ? 0 : y - pos.y; }; for (let i = 0; i <= S; i++) for (let j = 0; j <= A; j++) { const a = i / S * Math.PI * 2, r = .95 + (rayon - .12 - .95) * j / A, x = Math.sin(a) * r, z = Math.cos(a) * r; P.push(x, alt(x, z) + .045, z); if (i < S && j < A) { const q = i * (A + 1) + j; I.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeBoundingSphere(); const mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); fondZ ??= mat(0xff5a2a, .16); nappeZ ??= mat(0xff4b1f, .62);
  const plein = geo.clone(), fond = new THREE.Mesh(geo, fondZ), n2 = new THREE.Mesh(plein, nappeZ); fond.renderOrder = 1; n2.renderOrder = 2; n2.visible = false; g.add(fond, n2); G.push(geo, plein); g.remplit = q => { const s = Math.round(Math.max(0, Math.min(1, q)) * S); n2.visible = s > 0; plein.setDrawRange(0, s * A * 6); };
  g.jette = () => { g.removeFromParent(); for (const o of G) o.dispose(); }; return g;
}
/** Relais : se comporte comme une machine pour les armes (impact métallique), mais n'est l'ennemi de personne. */
export class Relais {
  /** forme : 'relais' ou 'citerne' ; o : { r rayon de touche, h hauteur, boum rayon de l'explosion, yaw }. */
  constructor(ctx, p, fini, forme = 'relais', o = {}) {
    this.ctx = ctx; this.r = o.r ?? .5; this.h = o.h ?? 1.95; this.boum = o.boum ?? 1.2; this.kind = 'turret'; this.relais = true; this.label = 'Relais'; this.alive = true; this.height = 1.5; this.vel = new THREE.Vector3(); this.yaw = o.yaw ?? Math.atan2(p[0], p[2]); this.fini = fini; this.state = 'patrol';
    const y = ctx.physics.ground(p[0], p[2], p[1] + 1.2); this.pos = new THREE.Vector3(p[0], y != null && Math.abs(y - p[1]) < 1.5 ? y : p[1], p[2]); const root = objet(ctx, forme), vif = this.vif = objet(ctx, forme + 'Vif'); root.add(vif); root.position.copy(this.pos); root.rotation.y = this.yaw; root.updateMatrixWorld(true);
    this.body = { root, dispose: () => { root.removeFromParent(); ote(); } }; const ote = this.ote = solide(ctx, forme, this.pos, this.yaw); this.forme = forme; this.actif(true); ctx.actors.list.push(this);
  }
  get object3D() { return this.body.root; }
  actif(on) { this.on = on; this.alive = on; this.hp = this.maxHp = 45; this.vif.visible = on; this.casse = false; }
  freeze() { /* une grenade stase ne fait rien à une armoire */ }
  /** Il ne « meurt » qu'à l'image suivante : pour les armes et le style, ce n'est pas un ennemi abattu. */
  hit(n) { if (!this.on) return false; this.hp -= n; if (this.hp <= 0) this.casse = true; return false; }
  update() { if (!this.casse) return; this.actif(false); const c = v.copy(this.pos).setY(this.pos.y + 1.1).clone(); this.ctx.vfx.sparks?.(c, UP, { n: 60, speed: 7, spread: 1, life: .9, size: .01 }); this.ctx.vfx.explosion?.(c, this.boum); this.ctx.audio?.play?.('machine_mort', { pos: c }); this.fini(this); }
  raycast(o, d, max, out) { // armoire : cylindre debout ; citerne : sa caisse, un doigt plus large que le volume plein, pour que la balle la touche avant le mur
    if (this.forme === 'citerne') return caisse(PLEINS.citerne[0], this.pos, this.yaw, o, d, max, out);
    const x = o.x - this.pos.x, z = o.z - this.pos.z, r = this.r, A = d.x * d.x + d.z * d.z, B = x * d.x + z * d.z, K = B * B - A * (x * x + z * z - r * r); if (K < 0 || A < 1e-6) return false; const t = (-B - Math.sqrt(K)) / A; if (t < 0 || t > max) return false; const y = o.y + d.y * t - this.pos.y; if (y < 0 || y > this.h) return false;
    out.part = 'body'; out.distance = t; out.point.copy(d).multiplyScalar(t).add(o); out.normal.set(out.point.x - this.pos.x, 0, out.point.z - this.pos.z).normalize(); return true;
  }
}
/** Rayon contre une boîte tournée autour de y. */
function caisse([sx, sy, sz, bx, by, bz], pos, yaw, o, d, max, out) {
  const c = Math.cos(yaw), s = Math.sin(yaw), X = o.x - pos.x, Z = o.z - pos.z, O = [c * X - s * Z - bx, o.y - pos.y - by, s * X + c * Z - bz], D = [c * d.x - s * d.z, d.y, s * d.x + c * d.z], H = [sx / 2 + .03, sy / 2 + .03, sz / 2 + .03]; let a = 0, b = max, axe = -1;
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-7) { if (Math.abs(O[i]) > H[i]) return false; continue; } const u = (-Math.sign(D[i]) * H[i] - O[i]) / D[i], w = (Math.sign(D[i]) * H[i] - O[i]) / D[i]; if (u > a) { a = u; axe = i; } if (w < b) b = w; if (a > b) return false; }
  if (axe < 0) return false; const n = -Math.sign(D[axe]); out.part = 'body'; out.distance = a; out.point.copy(d).multiplyScalar(a).add(o); out.normal.set(axe === 0 ? n * c : axe === 2 ? n * s : 0, axe === 1 ? n : 0, axe === 0 ? -n * s : axe === 2 ? n * c : 0); return true;
}
/** Fil lumineux de a à b : dit d'où vient le bouclier. */
export class Fil { constructor(ctx) { this.g = objet(ctx, 'rayon', false); this.g.visible = false; } tend(a, ya, b, yb, gros = .028) { const g = this.g; g.visible = true; v.set(b.x - a.x, b.y + yb - a.y - ya, b.z - a.z); const l = v.length(); g.position.set((a.x + b.x) / 2, (a.y + ya + b.y + yb) / 2, (a.z + b.z) / 2); g.lookAt(b.x, b.y + yb, b.z); g.scale.set(gros, gros, l); } cache() { this.g.visible = false; } dispose() { this.g.removeFromParent(); } }
/** Pas dans la neige le long d'un tracé [[x, z]…], calés sur le sol. */
let semelle = null;
export function empreintes(ctx, pts) {
  semelle ??= new THREE.MeshBasicMaterial({ color: 0x24303d, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const S = new THREE.Shape(); S.absellipse(0, .06, .058, .12, 0, Math.PI * 2); const T = new THREE.Shape(); T.absellipse(0, -.12, .045, .055, 0, Math.PI * 2); const geo = new THREE.ShapeGeometry([S, T], 7).rotateX(-Math.PI / 2), M = [], n = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), un = new THREE.Vector3(1.25, 1, 1.25), o = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0); let d = 0, k = 0;
  for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bx - ax), -(bz - az)); for (; d < L; d += .82) { const s = k++ % 2 ? .13 : -.13, x = ax + (bx - ax) * d / L + Math.cos(yaw) * s, z = az + (bz - az) * d / L - Math.sin(yaw) * s, h = ctx.physics.raycast(o.set(x, 75, z), DOWN, 120); if (!h || h.normal.y < .5) continue; n.copy(h.normal); q.setFromUnitVectors(UP, n).multiply(q2.setFromAxisAngle(UP, yaw + (k % 2 ? -.12 : .12))); M.push(new THREE.Matrix4().compose(v.copy(h.point).addScaledVector(n, .025), q, un)); } d -= L; }
  const m = new THREE.InstancedMesh(geo, semelle, M.length); M.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); m.renderOrder = 1; m.name = 'pas'; ctx.scene.add(m); m.jette = () => { m.removeFromParent(); m.dispose(); geo.dispose(); }; return m;
}
