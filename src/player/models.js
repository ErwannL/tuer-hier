// Les armes, pièce par pièce. Origine : haut de la poignée. mm ; x droite, y haut, f avant (vers la bouche).
// Chaque modèle : { group, parts, sight:[y, f] (axe de visée), muzzle:[y,f], eject:[x,y,f], hold:{pose, at} (main gauche), mag:{...} }
import * as THREE from 'three';
import { Kit } from './gunkit.js';

const slot = (f0, f1, y, h) => { const r = h / 2, a = []; for (let i = 0; i <= 6; i++) { const t = -Math.PI / 2 + i / 6 * Math.PI; a.push([f1 - r + Math.cos(t) * r, y + Math.sin(t) * r]); } for (let i = 0; i <= 6; i++) { const t = Math.PI / 2 + i / 6 * Math.PI; a.push([f0 + r + Math.cos(t) * r, y + Math.sin(t) * r]); } return a; };
const add = (root, m, name, g) => { g.name = name; root.add(g); m[name] = g; return g; };

/** Réticule collimaté : le point est défini par la direction du regard, donc exact même si l'arme bouge. */
function reticle(w, h, kind) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uA: { value: 1 }, uK: { value: kind } }, vertexShader: 'varying vec3 vD; varying vec2 vP; void main(){ vec4 c = modelViewMatrix * vec4(position, 1.); mat3 r = mat3(modelViewMatrix); vD = c.xyz * r; vP = uv - .5; gl_Position = projectionMatrix * c; }', // vD : rayon exprimé dans le repère de l'arme
    fragmentShader: 'varying vec3 vD; varying vec2 vP; uniform float uA, uK; void main(){ vec2 a = vD.xy / -vD.z * 57.2958; float r = length(a), w = max(fwidth(r), 1e-4); float dot_ = smoothstep(.085 + w, .085, r), ring = smoothstep(.055 + w, .055, abs(r - 1.15)); float an = abs(a.x) < .16 || abs(a.y) < .16 ? 1. : 0.; float tick = smoothstep(w, 0., abs(r - 1.42) - .16) * an * step(a.y, .3); float k = dot_ + ring * .75 * (1. - an) + tick * .8; float edge = smoothstep(.5, .46, max(abs(vP.x), abs(vP.y))); gl_FragColor = vec4(vec3(1., .62, .2) * 1.9 * k + vec3(1., .5, .15) * exp(-r * 3.4) * .1, 1.) * edge * uA; }' });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w * .001, h * .001), m); me.renderOrder = 5; me.frustumCulled = false; return me;
}

function carabine(M) {
  const root = new THREE.Group(), P = {}, K = new Kit(M);
  // Boîtier supérieur : deux demi-coques, fenêtre d'éjection à droite
  const up = [[-96, 44, 2], [-96, 74, 6], [-84, 85, 3], [168, 85, 2], [168, 42, 2], [-88, 42, 2]];
  K.plate(M.ardoise, up, 19.4, { x: -9.7, c: 1.6, r: 2 }); K.plate(M.ardoise, up, 19.4, { x: 9.7, c: 1.6, r: 2, holes: [Object.assign([[18, 51], [18, 74], [88, 74], [88, 51]], { r: 4 })] });
  K.box(M.trou, [-8, 15.5], [50, 75], [16, 90], .3);
  K.plate(M.ardoise, [[-60, 66, 3], [-60, 72, 3], [150, 72, 3], [150, 66, 3]], 41, { c: 1.2 }); K.plate(M.anodise, [[92, 46, 2], [92, 62, 3], [160, 62, 3], [160, 46, 2]], 41.5, { c: 1.4 }); // nervures
  K.plate(M.noirci, [[14, 45, 1], [14, 50, 1], [92, 50, 1], [92, 45, 1]], 4, { x: 20.6, c: .8 }); K.cyl(M.acier, 1.8, 14, 92, { x: 22, y: 47.5 }); // volet d'éjection
  K.lathe(M.anodise, [[0, 12], [7, 12], [8, 11], [8, 2], [6.5, 0]], { x: 18, y: 64, f: -34, axis: 'x', seg: 20 }); K.lathe(M.anodise, [[5.5, 12.1], [4.8, 13.4], [0, 13.4]], { x: 18, y: 64, f: -34, axis: 'x', seg: 20 }); // poussoir
  K.rail(M.anodise, 85, -90, 412);
  // Boîtier inférieur, puits de chargeur, pontet
  K.plate(M.anodise, [[-92, 42, 1], [-92, 26, 6], [-70, 6, 8], [-46, -4, 4], [8, -4, 3], [72, -4, 4], [76, -26, 2], [142, -20, 2], [146, 8, 4], [152, 42, 1]], 33, { c: 2, r: 2, cs: 2 });
  K.plate(M.anodise, [[72, -21, 2], [72, -31, 2.5], [146, -25, 2.5], [146, -14, 2]], 38, { c: 2.4 }); K.plate(M.noirci, [[86, -12], [86, 30], [136, 30], [136, -8]].map(p => [...p, 4]), 34.6, { c: .8 });
  for (let i = 0; i < 4; i++) K.plate(M.anodise, [[92 + i * 11, -8, 2], [92 + i * 11, 26, 2], [97 + i * 11, 26, 2], [97 + i * 11, -7, 2]], 36.4, { c: .9 });
  K.plate(M.anodise, [[2, -2, 1], [6, -30, 8], [66, -30, 8], [74, -6, 1], [70, -2], [64, -8, 3], [60, -25.4, 6], [12, -25.4, 6], [8, -2]], 14, { c: 1.2 });
  for (const [f, y] of [[-78, 34], [146, 30], [60, 8], [-20, 14]]) { K.cyl(M.acier, 3.4, -17.4, 17.4, { y, f, axis: 'x', seg: 18 }); K.cyl(M.trou, 1.5, -17.6, 17.6, { y, f, axis: 'x', seg: 10, c: 0 }); }
  K.at([-17, 16, -8], [24, 0, 0], () => { K.cyl(M.noirci, 6.4, -3.4, 0, { axis: 'x' }); K.plate(M.noirci, [[-3, -3.4, 3], [-3, 3.4, 3], [21, 2.2, 2], [21, -2.2, 2]], 3.6, { x: -4.6, c: 1 }); }); // sélecteur
  K.plate(M.noirci, [[78, 34, 2], [78, 8, 3], [86, 4, 2], [90, 34, 2]], 4, { x: -18.6, c: 1.2 }); K.box(M.noirci, [-23, -18], [24, 34], [79, 89], 1.4); for (let i = 0; i < 3; i++) K.box(M.trou, [-23.3, -22], [26 + i * 2.6, 27 + i * 2.6], [80.5, 87.5], .1); // arrêtoir de culasse
  K.cyl(M.noirci, 5, 16.4, 21, { y: 12, f: 80, axis: 'x' }); K.plate(M.anodise, [[68, 2, 5], [68, 22, 5], [92, 22, 5], [92, 2, 5]], 2.4, { x: 17, c: .9 });
  K.mark(0, -19.6, 78, 100, 5.4); K.mark(1, -17, 36, 8, 7.8); K.mark(2, -17, 30, 8, 4.8); K.mark(6, -17.05, 24, -24, 5.1); K.mark(7, -20.95, 54, 98, 7.5);
  // Garde-main octogonal ajouré
  const holes = [0, 1, 2, 3, 4].map(i => slot(177 + i * 46, 212 + i * 46, 0, 7.6));
  for (const [a, h, mat] of [[0, 1, M.sable], [-45, 1, M.sable], [45, 0, M.sable], [-90, 1, M.sable], [180, 1, M.sable], [135, 0, M.sable], [-135, 1, M.sable]]) K.at([0, 62, 0], [0, 0, -a], () => K.plate(mat, [[170, -9.6, 1], [170, 9.6, 1], [410, 9.6, 1], [414, 6, 1], [414, -6, 1], [410, -9.6, 1]], 3.6, { x: 22.4, c: .9, holes: h ? holes : [] }));
  K.lathe(M.trou, [[17.5, 168], [17.5, 400]], { y: 62, seg: 16 }); K.plate(M.anodise, [[164, 38, 3], [164, 86, 3], [174, 86, 2], [174, 38, 2]], 46, { c: 1.6, r: 3 });
  for (const f of [182, 398]) for (const s of [-1, 1]) K.screw(s * 24.4, 62, f - 5, 'x', s, 2.4);
  K.lathe(M.anodise, [[17, 406], [21.5, 406], [22.6, 407], [22.6, 411], [21.5, 412.5], [12, 412.5], [12, 404]], { y: 62, seg: 8, flat: true, ph: Math.PI / 8 });
  // Canon et frein de bouche
  K.lathe(M.noirci, [[9.6, 160], [9.6, 380], [8.4, 384], [8.4, 446], [10.6, 447], [10.6, 455], [9, 456]], { y: 62 }); K.lathe(M.acier, [[9, 454], [12.6, 455], [13.6, 456.2], [13.6, 505], [12.4, 512], [11, 513], [5, 513], [4.2, 511], [4.2, 470]], { y: 62, seg: 32 }); K.cyl(M.trou, 4.2, 480, 509, { y: 62, c: 0 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) K.plate(M.trou, slot(0, 11, 0, 5), .8, { x: 0, c: 0 }), K.at([s * 13.45, 62, 464 + i * 14], [18 * s, 0, 0], () => K.plate(M.trou, [[-4, -7, 3], [-4, 7, 3], [4, 7, 3], [4, -7, 3]], .7, { c: 0 })); for (let i = 0; i < 3; i++) K.at([0, 75.4, 464 + i * 14], [0, 0, 90], () => K.plate(M.trou, [[-3.4, -5, 3], [-3.4, 5, 3], [3.4, 5, 3], [3.4, -5, 3]], .7, { c: 0 }));
  // Poignée, crosse
  K.loft(M.polymere, [{ f: -18, y: 2, a: 26, b: 14.5, t: 8 }, { f: -21, y: -18, a: 23, b: 14, t: 8 }, { f: -28, y: -45, a: 23.5, b: 15, t: 8 }, { f: -36, y: -75, a: 23.5, b: 14.6, t: 8 }, { f: -43, y: -101, a: 26, b: 15.4, t: 8 }], { p: 2.7, seg: 40, sub: 5 }); K.at([0, -104, -43], [-8, 0, 0], () => K.box(M.noirci, [-13, 13], [-4, 1], [-24, 24], 2));
  K.tube(M.anodise, 15.5, 11, -226, -92, { y: 58 }); for (let i = 0; i < 5; i++) K.cyl(M.trou, 2.6, -16.5, -10, { y: 46, f: -118 - i * 18, axis: 'y', c: 0, seg: 12 });
  K.lathe(M.anodise, [[17, -103], [21, -103], [22, -102], [22, -97], [21, -96], [17, -96]], { y: 58, seg: 12, flat: true });
  K.plate(M.polymere, [[-128, 80, 6], [-128, 40, 5], [-160, 32, 14], [-214, -30, 10], [-258, -34, 6], [-258, 82, 6]], 33, { c: 4, cs: 2, holes: [Object.assign([[-176, 30], [-222, -16], [-240, -16], [-240, 30]], { r: 6 })] }); K.loft(M.gomme, [{ f: -258, y: 24, a: 56, b: 15.5, t: 90 }, { f: -266, y: 24, a: 57.5, b: 16.5, t: 90 }, { f: -271, y: 24, a: 55, b: 14, t: 90 }], { p: 4 }); K.plate(M.gomme, [[-134, 78, 3], [-134, 90, 6], [-240, 90, 6], [-240, 78, 3]], 25, { c: 5, cs: 2 });
  for (const s of [-1, 1]) K.screw(s * 16.5, 66, -146, 'x', s, 3.2); K.tube(M.acier, 6, 4.2, -2, 2, { x: -21, y: 34, f: -100, axis: 'x' });
  // Viseur à réticule projeté. Axe de visée : y = 127
  K.box(M.anodise, [-15, 15], [92, 100], [14, 92], 1.6); K.plate(M.anodise, [[12, 99, 2], [12, 112, 4], [44, 114, 3], [50, 108, 3], [94, 108, 4], [94, 99, 2]], 37, { c: 2.2, cs: 2 });
  K.plate(M.anodise, [[-21.5, 104, 2], [-21.5, 146, 7], [21.5, 146, 7], [21.5, 104, 2]], 34, { axis: 'f', c: 1.6, cs: 2, holes: [Object.assign([[-16.5, 112], [-16.5, 141.5], [16.5, 141.5], [16.5, 112]], { r: 4.5 })] });
  const hood = K.by.get(M.anodise).at(-1); hood.translate(0, 0, -72);
  K.plate(M.gomme, [[53, 145, 2], [53, 149, 2], [90, 149, 2], [90, 145, 2]], 26, { c: 1.4 }); for (const s of [-1, 1]) { K.screw(s * 21.6, 118, 60, 'x', s, 2.6); K.screw(s * 21.6, 118, 84, 'x', s, 2.6); }
  K.cyl(M.noirci, 7.4, 0, 9, { x: 18, y: 101, f: 30, axis: 'x', seg: 20 }); for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; K.box(M.noirci, [20, 26], [101 + Math.cos(t) * 7 - .7, 101 + Math.cos(t) * 7 + .7], [30 + Math.sin(t) * 7 - .7, 30 + Math.sin(t) * 7 + .7], .3); }
  for (const f of [22, 33]) K.cyl(M.gomme, 3.8, -20.4, -18, { y: 105.5, f, axis: 'x', seg: 16 });  K.cyl(M.voyant, .8, -18.9, -18.3, { y: 105.5, f: 43, axis: 'x', seg: 8, c: 0 });
  K.plate(M.anodise, [[24, 85, 2], [24, 97, 2], [38, 97, 2], [38, 85, 2]], 31, { c: 1.4 });
  // Organes de visée repliés, lampe
  for (const f of [-78, 392]) { K.plate(M.noirci, [[f - 11, 93, 1.5], [f - 11, 98, 2], [f + 6, 100, 2], [f + 11, 97, 2], [f + 11, 93, 1.5]], 20, { c: 1 }); K.cyl(M.acier, 2, -11.4, 11.4, { y: 96, f: f + 7, axis: 'x', seg: 12 }); }
  K.lathe(M.anodise, [[0, 296], [9, 296], [10.4, 297.4], [10.4, 352], [13, 358], [13.6, 359], [13.6, 374], [12.6, 375], [11.6, 375], [11.6, 371]], { x: 35, y: 78, seg: 28 }); K.lathe(M.lentille, [[11.7, 371.5], [0, 372.5]], { x: 35, y: 78, seg: 24 }); K.plate(M.anodise, [[310, 66, 2], [310, 86, 3], [340, 86, 3], [340, 66, 2]], 9, { x: 26, c: 1.4 }); K.screw(35, 88.2, 325, 'y', 1, 2.6);
  add(root, P, 'corps', K.build('carabine'));
  // Pièces mobiles
  const B = new Kit(M); B.lathe(M.acier, [[0, -46], [10, -46], [11, -45], [11, 42], [9, 44], [0, 44]], { y: 62, f: 52, seg: 24 }); B.box(M.trou, [9, 11.6], [58, 64], [30, 62], .3); B.box(M.noirci, [9, 12.4], [66, 70], [40, 84], .6); add(root, P, 'culasse', B.build());
  const H = new Kit(M); H.plate(M.anodise, [[-104, 76, 1.5], [-104, 83, 1.5], [-70, 83, 1], [-70, 76, 1]], 15, { c: 1 }); H.plate(M.noirci, [[-106, -24, 3], [-94, -26, 3], [-90, 0, 2], [-94, 26, 3], [-106, 24, 3]], 7, { axis: 'y', x: 79.5, c: 1.6 }); add(root, P, 'levier', H.build());
  const T = new Kit(M); T.plate(M.acier, [[-4, 4, 1], [5, 4, 1], [6, -8, 5], [11, -20, 2], [8, -21.5, 1], [2, -12, 6], [-2, -4, 3]], 6.5, { c: 1 }); const tr = add(root, P, 'detente', T.build()); tr.position.set(0, -.002, -.036);
  // Chargeur courbe à fenêtre : origine à la lèvre
  const G = new Kit(M), arc = (y, d) => { const t = -y / 155; return [d + 18 * t * t, y]; }, Y = [0, -30, -60, -90, -120, -138];
  G.plate(M.polymere, [...Y.map(y => [...arc(y, -29), 2]), ...[...Y].reverse().map(y => [...arc(y, 29), 2])], 23, { c: 3, cs: 2, seg: 2 }); for (const y of [-40, -58, -76, -94]) { const [f] = arc(y, 0); G.at([0, y, f], [-(18 * 2 * -y / 155 / 155) * 57, 0, 0], () => G.plate(M.polymere, [[-26, -3, 1.5], [-26, 3, 1.5], [12, 3, 1.5], [12, -3, 1.5]], 25, { c: 1 })); }
  { const y = -130, [f] = arc(y, 0); G.at([0, y - 7, f + 1], [-12, 0, 0], () => G.plate(M.polymere, [[-33, -6, 3], [-33, 6, 2], [33, 6, 2], [33, -6, 3]], 27, { c: 2, cs: 2 })); } for (let i = 0; i < 6; i++) { const y = -44 - i * 11, [f] = arc(y, 21); G.cyl(M.laiton, 3.4, -12.3, 12.3, { y, f, axis: 'x', seg: 14, c: .5 }); }
  for (const y of [5]) { G.lathe(M.laiton, [[0, -22], [4.6, -22], [5, -21], [5, 8], [4, 12]], { y, x: 0, seg: 16 }); G.lathe(M.cuivre, [[4, 12], [3.4, 18], [1.6, 24], [0, 25]], { y, seg: 14 }); } G.plate(M.acier, [[-27, -4], [-27, 3, 1], [-8, 3, 1], [-8, -4]], 21, { c: .5 });
  const mag = add(root, P, 'chargeur', G.build()); mag.position.set(0, .006, -.111); mag.rotation.x = .06;
  const re = reticle(33, 29.5, 0); re.position.set(0, .1268, -.066); root.add(re); const gl = new THREE.Mesh(new THREE.PlaneGeometry(.033, .0295), M.verre); gl.position.set(0, .1268, -.080); gl.renderOrder = 4; root.add(gl); P.reticule = re;
  return { root, parts: P, sight: [127, 60], muzzle: [0, 62, 520], eject: [22, 62, 52], hold: { pose: 'under', at: [0, 62, 286] }, magHold: [0, -78, 6], magHome: mag.position.clone(), boltTravel: .06, leverTravel: .062 };
}

function pistolet(M) {
  const root = new THREE.Group(), P = {}, K = new Kit(M); // Axe du canon y = 36. Silencieux intégré : bloc avant carré.
  K.plate(M.polymere, [[-44, 14, 6], [-52, 6, 5], [-40, -2, 6], [6, -4, 4], [62, -3, 2], [70, 4, 2], [186, 6, 3], [186, 18, 1], [-40, 18, 1]], 25, { c: 1.8, cs: 2 });
  K.plate(M.polymere, [[6, -2, 1], [10, -30, 9], [58, -32, 9], [66, -2, 1], [60, -4, 2], [55, -26.5, 7], [17, -25, 7], [13, -2]], 11, { c: 1.4 });
  K.loft(M.polymere, [{ f: -17, y: 6, a: 25, b: 12.6, t: 6 }, { f: -20, y: -14, a: 22.5, b: 13, t: 6 }, { f: -26, y: -40, a: 24, b: 14.4, t: 6 }, { f: -33, y: -68, a: 24.5, b: 14.2, t: 6 }, { f: -40, y: -98, a: 25.5, b: 14.4, t: 6 }], { p: 3, seg: 40, sub: 5 });
  for (const s of [-1, 1]) { K.plate(M.gomme, [[-34, -22, 5], [-50, -84, 5], [-22, -88, 5], [-6, -26, 5]], 2.6, { x: s * 14, c: 1 }); for (let i = 0; i < 6; i++) K.plate(M.polymere, [[-34 - i * 2.4, -32 - i * 9, 1], [-34 - i * 2.4, -28 - i * 9, 1], [-10 - i * 2.4, -30 - i * 9, 1], [-10 - i * 2.4, -34 - i * 9, 1]], 2, { x: s * 15, c: .7 }); }
  // Silencieux : bloc à pans, évents, vis
  K.plate(M.ardoise, [[-13.5, 17, 1], [-13.5, 45, 5], [-9, 52, 3], [9, 52, 3], [13.5, 45, 5], [13.5, 17, 1]], 112, { axis: 'f', c: 1.6, cs: 2 }); K.by.get(M.ardoise).at(-1).translate(0, 0, -132);
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) K.at([s * 13.6, 34, 96 + i * 17], [22, 0, 0], () => K.plate(M.trou, [[-2.4, -9, 2.2], [-2.4, 9, 2.2], [2.4, 9, 2.2], [2.4, -9, 2.2]], .7, { c: 0 })); K.plate(M.noirci, [[80, 21, 1], [80, 24, 1], [184, 24, 1], [184, 21, 1]], 1.6, { x: s * 13.6, c: .5 }); for (const f of [84, 180]) K.screw(s * 13.8, 47.5 - 3, f, 'x', s, 2.2); }
  K.plate(M.anodise, [[-12.5, 18, 1], [-12.5, 45, 5], [-8, 51, 3], [8, 51, 3], [12.5, 45, 5], [12.5, 18, 1]], 5, { axis: 'f', c: 1.4 }); K.by.get(M.anodise).at(-1).translate(0, 0, -189.5); K.lathe(M.noirci, [[8.5, 191.8], [7.4, 192.6], [5.4, 192.6], [4.8, 190], [4.8, 184]], { y: 36, seg: 24 }); K.cyl(M.trou, 4.9, 180, 187, { y: 36, c: 0 });
  K.mark(3, -13.55, 28, 82, 6.3); K.mark(0, -12.55, 11.4, 84, 4.8); K.mark(2, -12.55, 11, -30, 3.9);
  K.box(M.trou, [-6, 6], [4.5, 8], [98, 172], .5); for (let i = 0; i < 4; i++) K.box(M.polymere, [-11, 11], [2, 6], [104 + i * 16, 112 + i * 16], .8);
  // Leviers
  K.plate(M.noirci, [[-22, 13, 2], [-22, 18, 2], [14, 19, 2], [16, 14, 2]], 3.4, { x: -13.6, c: .9 }); for (let i = 0; i < 4; i++) K.box(M.trou, [-15.5, -14.6], [14, 17.4], [-18 + i * 4, -16.6 + i * 4], .1); K.cyl(M.noirci, 4.4, -15, -11, { y: -10, f: 0, axis: 'x', seg: 18 }); K.cyl(M.acier, 2.6, -13.2, 13.2, { y: 10, f: 34, axis: 'x', seg: 14 }); K.cyl(M.acier, 2, -12.9, 12.9, { y: 4, f: -20, axis: 'x', seg: 12 });
  // Guidon : point clair à hauteur 62 (axe de visée)
  K.plate(M.noirci, [[168, 51, 1], [170, 62, 1], [180, 62, 1], [182, 51, 1]], 4, { c: .4 }); K.lathe(M.voyant, [[1.25, 0], [0, -.05]], { y: 59.6, f: 169.4, seg: 14 });
  add(root, P, 'corps', K.build('pistolet'));
  const S = new Kit(M); // culasse courte, seule partie mobile
  S.plate(M.anodise, [[-12.6, 18, 1], [-12.6, 45, 5], [-8.4, 52, 3], [8.4, 52, 3], [12.6, 45, 5], [12.6, 18, 1]], 122, { axis: 'f', c: 1.4, cs: 2 }); S.by.get(M.anodise).at(-1).translate(0, 0, -13.5);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) S.at([s * 12.7, 33, -40 + i * 5.2], [14, 0, 0], () => S.plate(M.trou, [[-1.1, -13, 1], [-1.1, 11, 1], [1.1, 11, 1], [1.1, -13, 1]], .9, { c: 0 })); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.at([s * 12.7, 33, 50 + i * 5.2], [14, 0, 0], () => S.plate(M.trou, [[-1.1, -11, 1], [-1.1, 11, 1], [1.1, 11, 1], [1.1, -11, 1]], .9, { c: 0 }));
  S.plate(M.trou, [[10, 36, 2], [10, 49, 2], [42, 49, 2], [42, 36, 2]], .8, { x: 12.5, c: 0 }); S.plate(M.acier, [[14, 38, 1], [14, 46, 1], [39, 46, 1], [39, 38, 1]], .9, { x: 12.7, c: .3 }); S.box(M.noirci, [8, 13.6], [47, 50.6], [42, 62], .6); S.lathe(M.noirci, [[3.4, .2], [3, -1.2], [0, -1.2]], { y: 34, f: -47.6, seg: 16 });
  S.mark(8, -12.75, 40, 12, 3.4);
  // Hausse : deux joues, entaille de 4,4 mm, points clairs
  S.plate(M.noirci, [[-44, 51, 1], [-44, 57, 1], [-30, 57, 2], [-26, 51, 1]], 20, { c: .7 }); for (const s of [-1, 1]) { S.plate(M.noirci, [[-44, 56], [-44, 62, .5], [-37, 62, 1], [-31, 56]], 6.8, { x: s * 5.9, c: .4 }); S.lathe(M.voyant, [[1.15, 0], [0, -.05]], { x: s * 5.6, y: 59.6, f: -44.1, seg: 14 }); }
  add(root, P, 'culasse', S.build());
  const T = new Kit(M); T.plate(M.noirci, [[-4, 4, 1], [4, 4, 1], [6, -8, 5], [9, -20, 2], [6, -21, 1], [0, -11, 6], [-3, -4, 3]], 6, { c: 1 }); add(root, P, 'detente', T.build()).position.set(0, 0, -.038);
  const G = new Kit(M); G.loft(M.anodise, [{ f: 5, y: 0, a: 15, b: 9.6 }, { f: -2, y: -30, a: 15, b: 9.6 }, { f: -10, y: -64, a: 15, b: 9.6 }, { f: -17, y: -96, a: 15.4, b: 9.8 }], { p: 6, seg: 32 }); G.at([0, -99, -18], [-13, 0, 0], () => G.plate(M.polymere, [[-27, -6, 3], [-27, 3, 2], [25, 3, 2], [26, -5, 3]], 27, { c: 2.4, cs: 2 })); G.lathe(M.laiton, [[0, -12], [4.6, -12], [4.6, 6]], { y: 3, f: 6, seg: 14 }); G.lathe(M.cuivre, [[4.4, 6], [3.6, 11], [0, 14]], { y: 3, f: 6, seg: 14 }); const mag = add(root, P, 'chargeur', G.build()); mag.position.set(0, -.002, .020);
  return { root, parts: P, sight: [62, -44], muzzle: [0, 36, 195], eject: [13, 43, 26], hold: { pose: 'cup', at: [0, 0, 0] }, magHold: [0, -46, 14], magHome: mag.position.clone(), boltTravel: .03 };
}

function rail(M) {
  const root = new THREE.Group(), P = {}, K = new Kit(M); // Axe du canon y = 58
  // Fût : deux rails porteurs, bobines de cuivre entre deux
  K.plate(M.anodise, [[-150, 30, 4], [-150, 78, 8], [-120, 88, 5], [196, 88, 4], [206, 78, 3], [206, 32, 3], [150, 20, 6], [96, 8, 5], [-60, 6, 6], [-90, 26, 8]], 42, { c: 3, cs: 2 });
  K.plate(M.ardoise, [[-140, 46, 5], [-140, 74, 5], [190, 74, 5], [190, 40, 5], [120, 32, 8], [-80, 32, 6]], 47, { c: 2, cs: 2 }); K.plate(M.noirci, [[-40, 41, 5], [-40, 66, 5], [120, 66, 5], [120, 41, 5]], 49, { c: 1.4 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) K.at([s * 24.4, 53.5, -26 + i * 17], [18, 0, 0], () => K.plate(M.trou, [[-3, -9, 2.6], [-3, 9, 2.6], [3, 9, 2.6], [3, -9, 2.6]], .8, { c: 0 }));
  for (const s of [-1, 1]) { K.plate(M.ardoise, [[200, 44, 2], [200, 72, 3], [640, 66, 3], [648, 62, 2], [648, 54, 2], [640, 50, 3]], 7, { x: s * 17, c: 1.6, cs: 2, holes: [0, 1, 2, 3, 4, 5, 6].map(i => slot(232 + i * 56, 274 + i * 56, 58, 9)) }); K.plate(M.acier, [[206, 54, 1], [206, 62, 1], [662, 62, 2], [662, 54, 2]], 5, { x: s * 9.5, c: .8 }); for (let i = 0; i < 8; i++) K.screw(s * 20.6, 58, 223 + i * 56, 'x', s, 2.8); }
  for (let i = 0; i < 7; i++) { const f = 236 + i * 56; for (let j = 0; j < 6; j++) K.lathe(M.cuivre, [[13, -2.4], [14.4, -1.8], [15, 0], [14.4, 1.8], [13, 2.4]], { y: 58, f: f + 4 + j * 5.2, seg: 24 }); K.cyl(M.noirci, 13, f, f + 38, { y: 58, seg: 20 }); K.lathe(M.anodise, [[13, -4], [19, -4], [20, -3], [20, 3], [19, 4], [13, 4]], { y: 58, f: f - 6, seg: 8, flat: true, ph: Math.PI / 8 }); }
  K.plate(M.anodise, [[-23, 40, 5], [-23, 76, 5], [23, 76, 5], [23, 40, 5]], 26, { axis: 'f', c: 2, cs: 2, holes: [Object.assign([[-6.5, 52], [-6.5, 64], [6.5, 64], [6.5, 52]], { r: 2 })] }); K.by.get(M.anodise).at(-1).translate(0, 0, -650); K.box(M.trou, [-6.4, 6.4], [52, 64], [600, 645], 0); for (const s of [-1, 1]) for (const f of [643, 657]) K.screw(s * 23, 68, f, 'x', s, 2.2);
  // Condensateurs sous le fût, câbles
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { K.lathe(M.ardoise, [[0, 0], [9, 0], [10, 1], [10, 58], [9, 59], [6, 59], [6, 62], [0, 62]], { x: s * 11.5, y: 27, f: 210 + i * 68, seg: 24 }); K.lathe(M.cuivre, [[10.3, 8], [10.3, 11]], { x: s * 11.5, y: 27, f: 210 + i * 68, seg: 24 }); }
  K.plate(M.anodise, [[204, 8, 3], [204, 20, 4], [414, 20, 4], [420, 14, 4], [414, 8, 3]], 36, { c: 2 });
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[s * 20, 34, 192], [s * 27, 30, 214], [s * 25, 34, 250], [s * 22, 44, 282]].map(p => new THREE.Vector3(p[0], p[1], -p[2]))); const g = new THREE.TubeGeometry(c, 24, 3, 10).toNonIndexed(); g.setAttribute('wo', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); K.add(M.gomme, g); }
  // Poignée, pontet, crosse
  K.loft(M.polymere, [{ f: -18, y: 10, a: 27, b: 14.5, t: 8 }, { f: -21, y: -18, a: 23, b: 14, t: 8 }, { f: -28, y: -45, a: 23.5, b: 15, t: 8 }, { f: -36, y: -75, a: 23.5, b: 14.6, t: 8 }, { f: -43, y: -101, a: 26, b: 15.4, t: 8 }], { p: 2.7, seg: 40, sub: 5 });
  K.plate(M.anodise, [[2, 8, 1], [4, -30, 8], [66, -30, 8], [76, 8, 1], [70, 8], [61, -25.4, 6], [10, -25.4, 6], [8, 8]], 14, { c: 1.2 });
  K.plate(M.polymere, [[-146, 74, 5], [-146, 34, 5], [-190, 16, 14], [-250, -34, 8], [-290, -34, 6], [-290, 80, 6]], 36, { c: 4, cs: 2, holes: [Object.assign([[-200, 28], [-252, -12], [-268, -12], [-268, 28]], { r: 8 })] }); K.plate(M.gomme, [[-160, 78, 4], [-160, 102, 9], [-272, 102, 9], [-272, 78, 4]], 30, { c: 7, cs: 2 }); K.plate(M.gomme, [[-288, -36, 5], [-288, 82, 5], [-302, 80, 6], [-302, -34, 6]], 36, { c: 4, cs: 2 });
  K.at([-23.6, 20, -10], [20, 0, 0], () => { K.cyl(M.noirci, 6, -3, 2, { axis: 'x' }); K.plate(M.noirci, [[-3, -3], [-3, 3], [20, 2], [20, -2]].map(p => [...p, 2]), 3.4, { x: -3, c: 1 }); });
  K.mark(4, -24.65, 58.5, 128, 10.5); K.mark(5, -24.55, 36, -60, 5.1); K.mark(7, -23.6, 69.5, -132, 6.0); K.mark(9, -20.6, 13.5, 212, 4.8); for (let i = 0; i < 4; i++) K.cyl(M.voyant, 1.7, -24.8, -23.4, { y: 70, f: 100 + i * 8, axis: 'x', seg: 12, c: 0 }); P.led = K.by.get(M.voyant);
  for (const [f, y] of [[-126, 54], [178, 46], [-100, 66], [170, 68]]) for (const s of [-1, 1]) K.screw(s * 23.6, y, f, 'x', s, 3.2);
  K.rail(M.anodise, 88, -110, 190);
  // Lunette : corps, tourelles, colliers, pare-soleil. Axe y = 132
  const y = 132; K.lathe(M.noirci, [[0, -92], [17, -92], [21, -90], [22, -88], [22, -44], [20, -38], [15.6, -28], [15.6, 88], [18, 94], [27, 118], [28, 120], [28, 176], [27, 177.5], [25, 177.5], [25, 170]], { y, seg: 40 }); K.lathe(M.gomme, [[17.2, -92.6], [17.8, -95.4], [19, -96], [23.4, -96], [24.4, -93.5], [24.4, -84], [22, -82]], { y, seg: 40 }); K.lathe(M.lentille, [[25.2, 168], [18, 171], [9, 172.6], [0, 173]], { y, seg: 32 }); K.lathe(M.lentille, [[17.5, -93], [9, -94], [0, -94.4]], { y, seg: 32 });
  for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; K.at([Math.cos(t) * 22, y + Math.sin(t) * 22, -58], [0, 0, -t * 57.3], () => K.box(M.gomme, [-.4, 1.4], [-1.7, 1.7], [-11, 11], .5)); }
  for (const [a, ax] of [[0, 'y'], [1, 'x']]) { const o = ax === 'y' ? { y: y + 14, f: 28 } : { x: 14, y, f: 28 }; K.lathe(M.noirci, [[14, -4], [14, 4], [11.6, 5], [11.6, 18], [10.6, 19], [0, 19]], { ...o, axis: ax, seg: 28 }); for (let i = 0; i < 18; i++) { const t = i / 18 * Math.PI * 2, c = Math.cos(t) * 11.6, s = Math.sin(t) * 11.6; ax === 'y' ? K.box(M.noirci, [c - .7, c + .7], [y + 20, y + 32], [28 + s - .7, 28 + s + .7], .3) : K.box(M.noirci, [20, 32], [y + c - .7, y + c + .7], [28 + s - .7, 28 + s + .7], .3); } } K.box(M.noirci, [-17, 17], [y - 17, y + 17], [12, 44], 3);
  for (const f of [-14, 72]) { K.plate(M.anodise, [[-19, y - 40, 2], [-19, y - 4, 2], [-19, y + 13, 8], [-10, y + 19.5, 6], [10, y + 19.5, 6], [19, y + 13, 8], [19, y - 4, 2], [19, y - 40, 2]], 15, { axis: 'f', c: 1.4 }); K.by.get(M.anodise).at(-1).translate(0, 0, -f); for (const s of [-1, 1]) { K.screw(s * 15, y + 14.4, f, 'y', 1, 2.2); K.screw(s * 19.2, y - 30, f, 'x', s, 3); } }
  
  add(root, P, 'corps', K.build('rail'));
  // Levier de charge (gauche, visible), chargeur-batterie
  const B = new Kit(M); B.box(M.acier, [-32, -20], [76, 83], [54, 64], 1.4); B.cyl(M.acier, 4, -46, -30, { y: 79.5, f: 59, axis: 'x' }); B.lathe(M.gomme, [[4.4, -56], [6.6, -55], [7, -50], [5, -44], [4, -43]], { y: 79.5, f: 59, axis: 'x', seg: 18 }); B.lathe(M.gomme, [[0, -56.2], [4.6, -56]], { y: 79.5, f: 59, axis: 'x', seg: 18 }); add(root, P, 'culasse', B.build()); const Fn = new Kit(M); Fn.plate(M.trou, slot(-34, 74, 79.5, 7), .8, { x: -21.2, c: 0 }); root.add(Fn.build());
  const T = new Kit(M); T.plate(M.acier, [[-4, 6, 1], [5, 6, 1], [6, -8, 5], [11, -20, 2], [8, -21.5, 1], [2, -12, 6], [-2, -4, 3]], 6.5, { c: 1 }); add(root, P, 'detente', T.build()).position.set(0, 0, -.036);
  const G = new Kit(M); G.plate(M.polymere, [[-32, 6, 1], [-32, -58, 5], [-26, -66, 4], [30, -58, 4], [34, -52, 5], [34, 6, 1]], 30, { c: 3, cs: 2 }); for (let i = 0; i < 3; i++) G.plate(M.cuivre, slot(-24, 26, -12 - i * 14, 6), 31, { c: .7 }); G.plate(M.anodise, [[-35, -56, 3], [-35, -72, 4], [36, -62, 4], [36, -48, 3]], 34, { c: 2.4, cs: 2 }); const mag = add(root, P, 'chargeur', G.build()); mag.position.set(0, .006, -.112);
  return { root, parts: P, sight: [y, -95], muzzle: [0, 58, 668], eject: [-24, 70, 60], hold: { pose: 'under', at: [0, 38, 300] }, magHold: [0, -24, 4], magHome: mag.position.clone(), boltTravel: .075, scoped: true };
}

function lame(M) {
  // Lame droite tenue poing fermé : le tranchant part vers le haut du poing. Axe de la poignée ≈ poignée pistolet.
  const root = new THREE.Group(), P = {}, K = new Kit(M), S = new THREE.Vector3();
  // Repère local : a = le long de la lame (y), b = tranchant (vers l'avant +f)
  const L = 440, st = 7, sec = (y, w, off) => [[off - w * .42, y], [off + w * .58, y]]; const s = K;
  const prof = []; const N = 40; // sections : dos, plat, biseau, fil
  for (let i = 0; i <= N; i++) { const u = i / N, y = 34 + u * L; let w = 34 - u * 5, off = Math.sin(u * 1.1) * 7; const tip = Math.max(0, (u - .86) / .14); prof.push({ y, back: off - w * .45 + tip * tip * 12 + tip * 14, edge: off + w * .55 - Math.pow(tip, 1.5) * (w * .1), t: (st - 2.4 * u) * (1 - tip * .75) }); }
  prof[N].back = prof[N].edge - .4; prof[N].t = .4;
  const mk = (z0, z1, x0, x1, mat, wear) => { const p = [], n = [], w = []; const g = new THREE.BufferGeometry(); const V = (o, z, x, sg) => new THREE.Vector3(sg * o.t / 2 * x, o.y, -(o.back + (o.edge - o.back) * z)); for (const sg of [-1, 1]) for (let i = 0; i < N; i++) { const a = V(prof[i], z0, x0, sg), b = V(prof[i], z1, x1, sg), c = V(prof[i + 1], z1, x1, sg), d = V(prof[i + 1], z0, x0, sg); const q = sg > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]; const nn = S.subVectors(q[1], q[0]).cross(new THREE.Vector3().subVectors(q[2], q[0])).normalize().clone(); if (nn.x * sg < 0) { [q[1], q[2]] = [q[2], q[1]];[q[4], q[5]] = [q[5], q[4]]; nn.negate(); } for (const v of q) { p.push(v.x, v.y, v.z); n.push(nn.x, nn.y, nn.z); w.push(wear, 1, 0); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('wo', new THREE.Float32BufferAttribute(w, 3)); K.add(mat, g); };
  mk(0, .06, .55, 1, M.lame, 1); mk(.06, .2, 1, 1, M.lame, .1); mk(.2, .24, 1, .62, M.lame, .8); mk(.24, .4, .62, .62, M.noirci, 0); mk(.4, .44, .62, 1, M.lame, .8); mk(.44, .62, 1, 1, M.lame, .12); mk(.62, .645, 1, .93, M.lame, 1); mk(.645, .955, .93, .16, M.acier, .2); mk(.955, 1, .16, 0, M.acier, 1);
  { const p = [], w = [], n = []; for (let i = 0; i < N; i++) { const a = prof[i], b = prof[i + 1], h = .275, q = [[-a.t * h, a.y, -a.back], [a.t * h, a.y, -a.back], [b.t * h, b.y, -b.back], [-a.t * h, a.y, -a.back], [b.t * h, b.y, -b.back], [-b.t * h, b.y, -b.back]]; for (const v of q) { p.push(...v); w.push(.6, 1, 0); n.push(0, 0, 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('wo', new THREE.Float32BufferAttribute(w, 3)); K.add(M.lame, g); }
  // Garde, poignée tressée, pommeau
  K.plate(M.anodise, [[-32, 22, 3], [-34, 32, 3], [-14, 36, 4], [16, 36, 4], [38, 30, 3], [36, 21, 3], [10, 24, 4], [-10, 24, 4]], 17, { c: 2.4, cs: 2 }); K.plate(M.acier, [[-20, 34, 1], [-20, 40, 1], [22, 40, 1], [22, 34, 1]], 11, { c: 1.4 });
  K.loft(M.gomme, [{ f: 0, y: 24, a: 16, b: 11.4 }, { f: -4, y: -10, a: 16.5, b: 12 }, { f: -12, y: -50, a: 17, b: 12.6 }, { f: -22, y: -92, a: 17, b: 12 }, { f: -26, y: -104, a: 18, b: 12.6 }], { p: 2.5, seg: 40, sub: 14, bump: (u, t) => { const v = u * 9, k = Math.abs(((v + t / Math.PI * 2) % 1 + 1) % 1 - .5) + Math.abs(((v - t / Math.PI * 2) % 1 + 1) % 1 - .5); return Math.max(-1.2, (k - .45) * 3); } });
  K.loft(M.acier, [{ f: -26, y: -102, a: 18.6, b: 13.4 }, { f: -29, y: -114, a: 19.4, b: 13.8 }, { f: -31, y: -120, a: 16, b: 10.5 }], { p: 3, sub: 4 }); K.screw(13.6, -110, -28, 'x', 1, 2.6); K.screw(-13.6, -110, -28, 'x', -1, 2.6); 
  add(root, P, 'corps', K.build('lame')); return { root, parts: P, sight: [0, 0], muzzle: [0, 400, 0], eject: [0, 0, 0], hold: null, blade: true };
}

/** Grenade stase : cœur bleu glace dans une cage. */
export function grenade(M) {
  const K = new Kit(M); K.lathe(M.stase, Array.from({ length: 13 }, (_, i) => { const t = -Math.PI / 2 + i / 12 * Math.PI; return [Math.cos(t) * 24, Math.sin(t) * 24]; }), { axis: 'y', seg: 28 });
  for (const y of [-17, 0, 17]) { const r = Math.sqrt(29 * 29 - y * y); K.lathe(M.anodise, [[r - 4, y - 3], [r, y - 3], [r + 1, y - 2], [r + 1, y + 2], [r, y + 3], [r - 4, y + 3]], { axis: 'y', seg: 32 }); } for (let i = 0; i < 6; i++) K.at([0, 0, 0], [0, i * 60, 0], () => { for (let j = -3; j < 3; j++) { const t = (j + .5) / 3 * 1.25; K.at([0, Math.sin(t) * 28.5, Math.cos(t) * 28.5], [t * 57.3, 0, 0], () => K.box(M.ardoise, [-3.6, 3.6], [-6.6, 6.6], [-2, 2], .8)); } });
  K.lathe(M.noirci, [[0, 38], [8, 38], [9, 37], [9, 27], [12, 25], [12, 22]], { axis: 'y', seg: 20 }); K.lathe(M.noirci, [[0, -33], [10, -33], [12, -31], [12, -24]], { axis: 'y', seg: 20 }); K.plate(M.acier, [[4, 38, 1], [4, 41, 2], [26, 36, 6], [36, 8, 6], [33, 7, 1], [23, 33, 5], [6, 37, 1]], 9, { c: .8 }); K.tube(M.acier, 9, 7.4, -1, 1, { x: -12, y: 34, axis: 'x' }); return K.build('grenade');
}

export const createModels = M => ({ carabine: carabine(M), pistolet: pistolet(M), rail: rail(M), lame: lame(M) });
