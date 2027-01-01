// Les armes, pièce par pièce. Origine : haut de la poignée. mm ; x droite, y haut, f avant (vers la bouche).
// Chaque modèle : { group, parts, sight:[y, f] (axe de visée), muzzle:[y,f], eject:[x,y,f], hold:{pose, at} (main gauche), mag:{...} }
import * as THREE from 'three';
import { Kit } from './gunkit.js';

const slot = (f0, f1, y, h, n = 4) => { const r = h / 2, a = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI; a.push([f1 - r + Math.cos(t) * r, y + Math.sin(t) * r]); } for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + i / n * Math.PI; a.push([f0 + r + Math.cos(t) * r, y + Math.sin(t) * r]); } return a; };
const add = (root, m, name, g) => { g.name = name; root.add(g); m[name] = g; return g; };

/** Verre teinté et réticule collimaté en un seul appel : le point est défini par la direction du regard, donc exact même si l'arme bouge. */
function reticle(w, h) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false, uniforms: { uA: { value: 1 } }, vertexShader: 'varying vec3 vD; varying vec2 vP; void main(){ vec4 c = modelViewMatrix * vec4(position, 1.); mat3 r = mat3(modelViewMatrix); vD = c.xyz * r; vP = uv - .5; gl_Position = projectionMatrix * c; }', // vD : rayon exprimé dans le repère de l'arme
    fragmentShader: `varying vec3 vD; varying vec2 vP; uniform float uA;
void main(){ vec2 a = vD.xy / -vD.z * 57.2958; float r = length(a), w = max(fwidth(r), 1e-4), k = smoothstep(.10 + w, .10, r), an = min(abs(a.x), abs(a.y)) < .2 ? 1. : 0.;
 k = max(k, smoothstep(.05 + w, .05, abs(r - 1.15)) * (1. - an)); k = max(k, smoothstep(.17 + w, .17, abs(r - 1.42)) * step(min(abs(a.x), abs(a.y)), .055 + w * .5));
 float bord = smoothstep(.36, .5, max(abs(vP.x), abs(vP.y))), biais = clamp(vP.x * .9 + vP.y * 1.3 + .5, 0., 1.), reflet = smoothstep(.62, .66, biais) * smoothstep(.80, .70, biais) * .05;
 vec3 verre = mix(vec3(.010, .016, .017), vec3(.030, .016, .006), biais) + reflet * vec3(.7, .85, .9) + bord * vec3(.02, .012, .004); // traitement ambré en haut, vert d'eau en bas
 vec3 feu = vec3(1., .22, .03) * 1.9 * k + vec3(1., .9, .7) * smoothstep(.06 + w, .0, r) * 1.6 + vec3(1., .32, .06) * (exp(-r * 4.) * .16 + exp(-abs(r - 1.15) * 9.) * .10);
 gl_FragColor = vec4((verre + feu) * uA, (.13 + bord * .3 + k * .75) * uA); }` });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w * .001, h * .001), m); me.renderOrder = 5; me.frustumCulled = false; return me;
}

function carabine(M) {
  const root = new THREE.Group(), P = {}, K = new Kit(M);
  // Boîtier supérieur : section à pans, fenêtre d'éjection taillée à droite
  const W = 19.5, sec = (w, cut) => [[-w, 42, 1], [-w, 65, 2], [-w + 5.5, 79, 3], [-12, 85.5, 1], [12, 85.5, 1], [w - 5.5, 79, 2], ...(cut ? [[w - 4, 75.5, .5], [7, 75.5, .5], [7, 51, .5], [w, 51, 1]] : [[w, 65, 2]]), [w, 42, 1]];
  K.prism(M.ardoise, sec(W), -92, 16, { c: 1.4, cs: 2 }); K.prism(M.ardoise, sec(W, true), 14, 92, { c: .2 }); K.prism(M.ardoise, sec(W), 90, 168, { c: 1.4, cs: 2 }); K.prism(M.anodise, sec(W - 2.6), -99, -90, { c: 1.6 });
  for (const s of [-1, 1]) { // blindages rapportés, rainure entre deux, vis
    const x = s * (W + .3), pan = (pts, holes = []) => K.plate(M.anodise, pts, 3.2, { x, c: .9, cs: 2, r: 1.6, holes });
    pan([[-86, 45.5], [-86, 57], [-76, 63.5], [-14, 63.5], [-5, 55], [-5, 45.5]]); if (s < 0) pan([[1, 45.5], [1, 57], [8, 63.5], [84, 63.5], [84, 45.5]]); pan([[90, 45.5], [90, 63.5], [161, 63.5], [161, 45.5]], [slot(98, 122, 54.5, 6.4), slot(129, 153, 54.5, 6.4)]);
    for (const f of [-79, 95, 156]) K.screw(x + s * 1.5, f < 0 ? 50 : f < 100 ? 49.6 : 59.4, f, 'x', s, 1.9); K.at([s * 17.1, 72, 0], [0, 0, s * 21.4], () => K.plate(M.trou, slot(-70, 150, 0, 3.2), .6, { c: 0 }));
  }
  K.box(M.trou, [-8, 7.4], [51, 75], [16, 90], .1); K.plate(M.noirci, [[14, 44, 1], [14, 50, 1], [92, 50, 1], [92, 44, 1]], 3.4, { x: 20.6, c: .8 }); K.cyl(M.acier, 1.6, 14, 92, { x: 22, y: 48.5, seg: 10 }); K.plate(M.ardoise, [[2, 50, 1], [2, 66, 4], [12, 72, 1], [12, 50, 1]], 8, { x: 21, c: 1.6 }); // volet, déflecteur
  K.lathe(M.anodise, [[0, 14], [6.6, 14], [7.6, 13], [7.6, 2], [6.5, 0]], { x: 17, y: 60, f: -46, axis: 'x', seg: 18 }); K.lathe(M.noirci, [[5, 14.1], [4.4, 15.2], [0, 15.2]], { x: 17, y: 60, f: -46, axis: 'x', seg: 18 }); // poussoir
  K.rail(M.anodise, 85, -90, 412); K.plate(M.gomme, [[-86, 92, 1], [-86, 95.4, 1.5], [2, 95.4, 1.5], [2, 92, 1]], 17, { c: 1.2 }); for (let i = 0; i < 9; i++) K.box(M.trou, [-6, 6], [95.2, 95.6], [-81 + i * 9, -77 + i * 9], 0); // couvre-rail
  // Boîtier inférieur, puits de chargeur évasé, pontet
  K.plate(M.anodise, [[-92, 42, 1], [-92, 26, 6], [-70, 6, 8], [-46, -4, 4], [8, -4, 3], [72, -4, 4], [76, -26, 2], [142, -20, 2], [146, 8, 4], [152, 42, 1]], 33, { c: 2, r: 2, cs: 2 });
  K.plate(M.noirci, [[72, -21, 2], [72, -32, 3], [146, -26, 3], [146, -14, 2]], 39, { c: 2.8, cs: 2 });
  for (const s of [-1, 1]) { K.plate(M.anodise, [[80, -18, 3], [80, 20, 4], [90, 34, 3], [146, 34, 3], [139, -14, 3]], 2.6, { x: s * 17, c: .9, holes: [0, 1, 2].map(i => Object.assign([[97 + i * 14, -9], [97 + i * 14, 20], [104 + i * 14, 26], [104 + i * 14, -8.4]], { r: 1.5 })) }); K.plate(M.anodise, [[-84, 38, 2], [-84, 28, 4], [-66, 12, 5], [-46, 4, 4], [-32, 4, 3], [-32, 38, 2]], 2, { x: s * 16.8, c: .8 }); }
  K.plate(M.noirci, [[88, -12], [88, 30], [138, 30], [138, -10]].map(p => [...p, 4]), 33.4, { c: .2 });
  K.plate(M.anodise, [[2, -2, 1], [6, -30, 8], [66, -30, 8], [74, -6, 1], [70, -2], [64, -8, 3], [60, -25.4, 6], [12, -25.4, 6], [8, -2]], 14, { c: 1.4, cs: 2 });
  for (const [f, y] of [[-78, 35], [146, 38], [60, 8], [-26, 20]]) { K.lathe(M.acier, [[3.8, -.4], [3.4, .5], [1.8, .5], [1.5, -.6], [0, -.6]], { x: -17.4, y, f, axis: 'x', seg: 16 }); K.lathe(M.acier, [[3.8, -.4], [3.4, .5], [1.8, .5], [1.5, -.6], [0, -.6]].map(([r, p]) => [r, -p]), { x: -17.4, y, f, axis: 'x', seg: 16 }); K.cyl(M.acier, 3.4, 16, 17.4, { y, f, axis: 'x', seg: 16 }); }
  K.at([-17, 17, -4], [30, 0, 0], () => { K.cyl(M.noirci, 6.6, -4, 0, { axis: 'x', seg: 20 }); K.plate(M.noirci, [[-4, -3.6, 3], [-4, 3.6, 3], [20, 2.6, 2], [22, -2.4, 2]], 3.8, { x: -5, c: 1.1, cs: 2 }); K.plate(M.rouge, slot(10, 18, 0, 1.6), .4, { x: -7, c: 0 }); }); // sélecteur
  for (const [y, f, m] of [[27, -11, M.voyant], [26, 7, M.rouge]]) K.lathe(m, [[1.1, -.6], [0, -.6]], { x: -16.3, y, f, axis: 'x', seg: 10 });
  K.plate(M.noirci, [[76, 38, 3], [74, 22, 3], [79, 14, 3], [79, 2, 2], [85, 2, 2], [85, 14, 2], [92, 24, 3], [92, 38, 3]], 4.4, { x: -19.6, c: 1.4, cs: 2 }); for (let i = 0; i < 4; i++) K.box(M.trou, [-22, -21.4], [26 + i * 2.8, 27.2 + i * 2.8], [78, 89], 0); // arrêtoir de culasse
  K.cyl(M.noirci, 5, 16.4, 21, { y: 12, f: 80, axis: 'x', seg: 18 }); K.plate(M.anodise, [[68, 2, 5], [68, 22, 5], [92, 22, 5], [92, 2, 5]], 2.4, { x: 17, c: .9 });
  K.mark(0, -21.5, 57.4, 78, 5.6); K.mark(7, -21.5, 50, 78, 4.4); K.mark(1, -16.65, 30, 68, 6.8); K.mark(2, -16.65, 23.4, 68, 4.4); K.mark(6, -16.65, 34.5, 2, 3.8); K.mark(8, -21.5, 50, -40, 3.8);
  // Garde-main octogonal ajouré
  const holes = [0, 1, 2, 3, 4].map(i => slot(177 + i * 46, 212 + i * 46, 0, 7.6)), hg = [[170, -9.9, 1], [170, 9.9, 1], [404, 9.9, 1], [413, 5, 1], [413, -5, 1], [404, -9.9, 1]];
  for (const [a, h] of [[0, 1], [-45, 1], [45, 0], [-90, 1], [180, 1], [135, 0], [-135, 1]]) K.at([0, 62, 0], [0, 0, -a], () => K.plate(M.sable, hg, 4, { x: 22.6, c: 1.2, holes: h ? holes : [] }));
  K.lathe(M.trou, [[17.5, 168], [17.5, 400]], { y: 62, seg: 12 }); K.prism(M.anodise, [[-23, 40, 6], [-23, 80, 7], [-14, 87, 3], [14, 87, 3], [23, 80, 7], [23, 40, 6]], 163, 174, { c: 1.8, cs: 2 });
  for (const s of [-1, 1]) { K.screw(s * 24.8, 62, 174.6, 'x', s, 2.3); K.screw(s * 24.8, 62, 401, 'x', s, 2.3); }
  K.lathe(M.anodise, [[17, 406], [21.5, 406], [22.6, 407], [22.6, 412], [21.2, 414], [12, 414], [12, 404]], { y: 62, seg: 8, flat: true, ph: Math.PI / 8 });
  K.plate(M.gomme, [[318, 38, 4], [326, 22, 6], [336, 18, 5], [342, 38, 4]], 16, { c: 2.4, cs: 2 }); // butée de main
  // Canon et frein de bouche
  K.lathe(M.noirci, [[9.6, 400], [8.4, 414], [8.4, 446], [10.6, 447], [10.6, 455], [9, 456]], { y: 62, seg: 20 }); K.lathe(M.acier, [[9, 454], [12.6, 455], [13.6, 456.2], [13.6, 505], [12.4, 512], [11, 513], [5, 513], [4.2, 511], [4.2, 470]], { y: 62, seg: 24 }); K.cyl(M.trou, 4.2, 480, 509, { y: 62, c: 0, seg: 12 });
  for (let i = 0; i < 3; i++) { for (const s of [-1, 1]) K.at([s * 13.45, 62, 464 + i * 14], [18 * s, 0, 0], () => K.plate(M.trou, [[-4, -7, 3], [-4, 7, 3], [4, 7, 3], [4, -7, 3]], .7, { c: 0 })); K.at([0, 75.4, 464 + i * 14], [0, 0, 90], () => K.plate(M.trou, [[-3.4, -5, 3], [-3.4, 5, 3], [3.4, 5, 3], [3.4, -5, 3]], .7, { c: 0 })); }
  // Poignée, crosse
  K.loft(M.sable, [{ f: -18, y: 2, a: 26, b: 14.5, t: 8 }, { f: -21, y: -18, a: 23, b: 14, t: 8 }, { f: -28, y: -45, a: 23.5, b: 15, t: 8 }, { f: -36, y: -75, a: 23.5, b: 14.6, t: 8 }, { f: -43, y: -101, a: 26, b: 15.4, t: 8 }], { p: 2.7, seg: 28, sub: 3 }); K.at([0, -104, -43], [-8, 0, 0], () => K.box(M.noirci, [-13, 13], [-4, 1], [-24, 24], 2));
  for (const s of [-1, 1]) K.at([s * 14.5, -52, -29], [8, 0, 0], () => { for (let i = 0; i < 7; i++) K.plate(M.gomme, slot(-10, 10, 30 - i * 9, 4.6, 2), 2.2, { c: .7 }); });
  K.tube(M.anodise, 15.5, 11, -226, -92, { y: 58, seg: 22 }); K.lathe(M.anodise, [[17, -105], [21, -105], [22, -104], [22, -99], [21, -98], [17, -98]], { y: 58, seg: 12, flat: true });
  K.plate(M.sable, [[-128, 80, 6], [-128, 40, 5], [-160, 32, 14], [-214, -30, 10], [-258, -34, 6], [-258, 82, 6]], 33, { c: 4, cs: 2, holes: [Object.assign([[-176, 30], [-222, -16], [-240, -16], [-240, 30]], { r: 6 })] }); K.loft(M.gomme, [{ f: -258, y: 24, a: 56, b: 15.5, t: 90 }, { f: -266, y: 24, a: 57.5, b: 16.5, t: 90 }, { f: -271, y: 24, a: 55, b: 14, t: 90 }], { p: 4, seg: 24, sub: 2 }); K.plate(M.gomme, [[-134, 78, 3], [-134, 90, 6], [-240, 90, 6], [-240, 78, 3]], 25, { c: 5, cs: 2 });
  for (const s of [-1, 1]) K.screw(s * 16.5, 66, -146, 'x', s, 3.2); K.tube(M.acier, 5.4, 3.6, -1.6, 1.6, { x: -20, y: 30, f: -97, axis: 'x', seg: 18 });
  // Viseur holographique. Axe de visée : y = 127
  K.box(M.noirci, [-13.5, 13.5], [90, 99], [12, 94], 1.6); K.plate(M.anodise, [[8, 98, 2], [8, 107, 5], [14, 110.5, 4], [42, 110.5, 3], [48, 108, 2], [96, 108, 3], [98, 98, 2]], 36, { c: 2.6, cs: 2 });
  K.prism(M.anodise, [[-21.5, 102, 3], [-21.5, 141, 8], [-15, 147, 6], [15, 147, 6], [21.5, 141, 8], [21.5, 102, 3]], 52, 90, { c: 1.8, cs: 2, holes: [Object.assign([[-17, 111.5], [-17, 142.2], [17, 142.2], [17, 111.5]], { r: 4.5 })] });
  for (const s of [-1, 1]) { K.plate(M.anodise, [[44, 100, 2], [46, 112, 3], [60, 136, 7], [84, 136, 7], [94, 112, 3], [94, 100, 2]], 3, { x: s * 22, c: 1, cs: 2, holes: [Object.assign([[60, 112], [66, 128], [79, 128], [84, 112]], { r: 3 })] }); K.screw(s * 23.4, 105, 53, 'x', s, 2.4); K.screw(s * 23.4, 105, 87, 'x', s, 2.4); }
  K.plate(M.gomme, [[56, 146, 1], [56, 149.6, 1.5], [87, 149.6, 1.5], [87, 146, 1]], 22, { c: 1.2 });
  K.cyl(M.noirci, 7.2, 0, 8, { x: 17, y: 103, f: 30, axis: 'x', seg: 20 }); for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; K.box(M.noirci, [19, 25.6], [103 + Math.cos(t) * 6.9 - .8, 103 + Math.cos(t) * 6.9 + .8], [30 + Math.sin(t) * 6.9 - .8, 30 + Math.sin(t) * 6.9 + .8], .3); }
  for (const x of [-9.5, 0]) { K.cyl(M.noirci, 4.4, -8.6, -5.6, { x, y: 103.6, f: 0 + 14, seg: 16, c: .5 }); K.cyl(M.gomme, 3.4, -9.7, -7, { x, y: 103.6, f: 14, seg: 14, c: .9 }); } K.lathe(M.rouge, [[1, -6.3], [0, -6.3]], { x: 9, y: 104, f: 14, seg: 10 }); // boutons à l'arrière
  for (const f of [24, 36]) K.cyl(M.gomme, 3.8, -20.2, -17.6, { y: 104.5, f, axis: 'x', seg: 14 }); K.box(M.anodise, [-22, -13], [86, 95], [22, 44], 1.4); K.plate(M.noirci, [[14, 88, 2], [14, 93, 2], [48, 94, 2], [52, 91, 2], [48, 87, 2]], 3.6, { x: -23, c: 1.1 }); K.screw(-24.7, 90.5, 22, 'x', -1, 2.4); // levier de fixation
  // Boîtier laser, câble, lampe
  K.plate(M.sable, [[322, 93, 2], [322, 101, 3], [334, 104, 3], [384, 104, 3], [390, 100, 3], [390, 93, 2]], 38, { c: 2.4, cs: 2 }); K.plate(M.noirci, [[330, 103, 2], [330, 105.4, 1], [352, 105.4, 1], [352, 103, 2]], 16, { c: .8 }); K.cyl(M.noirci, 4.6, 388, 392, { x: -11, y: 98.4, seg: 16 }); K.cyl(M.lentille, 3.2, 389, 392.4, { x: -11, y: 98.4, seg: 14, c: .2 }); K.cyl(M.noirci, 4.6, 388, 392, { x: 11, y: 98.4, seg: 16 }); K.cyl(M.lentille, 3.2, 389, 392.4, { x: 11, y: 98.4, seg: 14, c: .2 });
  for (const s of [-1, 1]) K.screw(s * 19.2, 98.4, 330, 'x', s, 2.2); K.lathe(M.voyant, [[.9, -.05], [0, -.05]], { x: 8, y: 99, f: 321.9, seg: 8 }); K.fil(M.gomme, [[-14, 98, 322], [-17, 98, 306], [-19, 92, 280], [-18, 90, 240], [-17, 89, 206]], 1.7);
  K.plate(M.gomme, [[206, 92, 1], [206, 96, 2], [262, 96, 2], [262, 92, 1]], 15, { c: 1.4 }); for (let i = 0; i < 5; i++) K.box(M.gomme, [-6, 6], [95.6, 96.8], [212 + i * 10, 217 + i * 10], .5);
  K.lathe(M.anodise, [[0, 296], [9, 296], [10.4, 297.4], [10.4, 352], [13, 358], [13.6, 359], [13.6, 374], [12.6, 375], [11.6, 375], [11.6, 371]], { x: 34, y: 76, seg: 20 }); K.lathe(M.lentille, [[11.7, 371.5], [0, 372.5]], { x: 34, y: 76, seg: 18 }); K.plate(M.anodise, [[310, 66, 2], [310, 86, 3], [340, 86, 3], [340, 66, 2]], 9, { x: 26, c: 1.4 }); K.screw(34, 86.2, 325, 'y', 1, 2.6);
  add(root, P, 'corps', K.build('carabine'));
  // Pièces mobiles
  const B = new Kit(M); B.lathe(M.acier, [[0, -46], [10, -46], [11, -45], [11, 42], [9, 44], [0, 44]], { y: 62, f: 52, seg: 20 }); B.box(M.trou, [9, 11.6], [58, 64], [30, 62], .3); B.box(M.noirci, [9, 12.4], [66, 70], [40, 84], .6); add(root, P, 'culasse', B.build('culasse', 'carabine', true));
  const H = new Kit(M); H.plate(M.anodise, [[-108, 76, 1.5], [-108, 83, 1.5], [-70, 83, 1], [-70, 76, 1]], 15, { c: 1 }); H.plate(M.noirci, [[-110, -25, 4], [-98, -27, 4], [-94, -9, 3], [-94, 9, 3], [-98, 27, 4], [-110, 25, 4]], 7.4, { axis: 'y', x: 79.5, c: 1.8, cs: 2 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) H.box(M.trou, [s * 21 - 4, s * 21 + 4], [83, 83.4], [-108 + i * 3, -106.8 + i * 3], 0); add(root, P, 'levier', H.build('levier', 'carabine', true));
  const T = new Kit(M); T.plate(M.acier, [[-4, 4, 1], [5, 4, 1], [6, -8, 5], [11, -20, 2], [8, -21.5, 1], [2, -12, 6], [-2, -4, 3]], 6.5, { c: 1.2, cs: 2 }); const tr = add(root, P, 'detente', T.build('detente', 'carabine', true)); tr.position.set(0, -.002, -.036);
  // Chargeur courbe à fenêtre fumée, cartouches visibles : origine à la lèvre
  const G = new Kit(M), arc = (y, d) => { const t = -y / 155; return [d + 18 * t * t, y]; }, Y = [0, -30, -60, -90, -120, -138], Z = [-40, -64, -88, -114], pente = y => -(18 * 2 * -y / 155 / 155) * 57, fen = d => [...Z.map(y => arc(y, -d)), ...[...Z].reverse().map(y => arc(y, d))];
  G.plate(M.polymere, [...Y.map(y => [...arc(y, -29), 2]), ...[...Y].reverse().map(y => [...arc(y, 29), 2])], 23, { c: 2.6, cs: 2, seg: 2, holes: [Object.assign(fen(19), { r: 3 })] }); G.plate(M.verre, fen(19.5), 20, { c: 0 });
  for (let i = 0; i < 8; i++) { const y = -42 - i * 9.6, [f] = arc(y, 0); G.at([i % 2 ? 3.6 : -3.6, y, f], [pente(y), 0, 0], () => { G.lathe(M.laiton, [[0, -19], [4.7, -19], [4.9, -18], [4.9, 6], [3.6, 9]], { seg: 10 }); G.lathe(M.cuivre, [[3.5, 9], [2.8, 14], [0, 19]], { seg: 8 }); }); }
  for (const s of [-1, 1]) for (const y of [-22, -29]) { const [f] = arc(y, 0); G.at([s * 11.4, y, f], [pente(y), 0, 0], () => G.plate(M.polymere, slot(-24, 24, 0, 3.4), 1.8, { c: .6 })); }
  { const y = -130, [f] = arc(y, 0); G.at([0, y - 7, f + 1], [-12, 0, 0], () => { G.plate(M.gomme, [[-33, -6, 3], [-33, 6, 2], [33, 6, 2], [33, -6, 3]], 27.5, { c: 2.4, cs: 2 }); }); }
  G.lathe(M.laiton, [[0, -22], [4.6, -22], [5, -21], [5, 8], [4, 12]], { y: 5, seg: 14 }); G.lathe(M.cuivre, [[4, 12], [3.4, 18], [1.6, 24], [0, 25]], { y: 5, seg: 12 }); G.plate(M.acier, [[-27, -4], [-27, 3, 1], [-8, 3, 1], [-8, -4]], 21, { c: .5 });
  const mag = add(root, P, 'chargeur', G.build('chargeur', 'carabine', true)); mag.position.set(0, .006, -.111); mag.rotation.x = .06;
  const re = reticle(34.6, 31.4); re.position.set(0, .12685, -.070); root.add(re); P.reticule = re;
  return { root, parts: P, sight: [127, 60], muzzle: [0, 62, 520], eject: [22, 62, 52], hold: { pose: 'under', at: [0, 62, 286] }, magHold: [0, -78, 6], magBas: [0, -146, 18], magHome: mag.position.clone(), boltTravel: .06, leverTravel: .062 };
}

function pistolet(M) {
  const root = new THREE.Group(), P = {}, K = new Kit(M); // Axe du canon y = 36. Silencieux intégré : manchon ajouré, canon doré visible par les fenêtres de la culasse.
  K.plate(M.polymere, [[-48, 17, 1], [-65, 14, 4], [-60, 6, 5], [-42, -3, 6], [6, -4, 4], [62, -3, 2], [72, 2, 3], [92, 2, 3], [100, 9, 3], [100, 18, 1]], 25.5, { c: 2, cs: 2 });
  K.plate(M.polymere, [[3, -1, 1], [8, -29, 8], [58, -33.5, 3], [69, -27, 4], [63, -14, 5], [71, 1, 1], [62, -3, 2], [56.5, -14, 4], [58, -26, 5], [17, -24, 7], [12, -1]], 11.5, { c: 1.5, cs: 2 });
  K.loft(M.polymere, [{ f: -17, y: 6, a: 25, b: 12.6, t: 6 }, { f: -20, y: -14, a: 22.5, b: 13, t: 6 }, { f: -26, y: -40, a: 24, b: 14.4, t: 6 }, { f: -33, y: -68, a: 24.5, b: 14.2, t: 6 }, { f: -40, y: -98, a: 26.5, b: 15.4, t: 6 }], { p: 3, seg: 28, sub: 3 });
  for (const s of [-1, 1]) { // plaquettes sable à pavés, blindage latéral
    K.plate(M.sable, [[-31, -16, 5], [-52, -88, 5], [-20, -92, 5], [-2, -20, 5]], 2.8, { x: s * 14, c: 1.1, cs: 2 });
    for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) { const y = -27 - j * 8.8 - i % 2 * 4.4, f = -18 + (y + 27) * .27 + (i - 1) * 8.4; K.plate(M.gomme, [[f - 3.2, y], [f, y + 3.4], [f + 3.2, y], [f, y - 3.4]], 1.7, { x: s * 15.4, c: .6 }); }
    K.plate(M.anodise, [[-40, 1, 3], [-36, 13, 2], [20, 13, 2], [26, 8, 2], [58, 8, 3], [58, 0, 3], [2, 0, 3]], 1.8, { x: s * 13.2, c: .7 });
  }
  K.plate(M.anodise, [[-62, -92, 4], [-66, -104, 4], [-18, -108, 4], [-12, -96, 4]], 33, { c: 2.6, cs: 2, holes: [Object.assign([[-56, -97], [-58, -101], [-24, -103], [-22, -98]], { r: 1 })] }); // puits évasé
  // Manchon : deux joues ajourées, dos à pans, chicanes au fond
  for (const s of [-1, 1]) {
    K.plate(M.ardoise, [[85, 12, 3], [85, 47, 3], [192, 47, 4], [211, 24, 3], [203, 12, 4]], 3.8, { x: s * 13.4, c: 1.1, cs: 2, holes: [0, 1, 2, 3, 4].map(i => Object.assign([[92 + i * 20, 19], [101 + i * 20, 41], [110 + i * 20, 41], [101 + i * 20, 19]], { r: 2.6 })) });
    K.plate(M.anodise, [[85, 13, 1], [85, 17, 1], [200, 17, 1], [204, 13, 1]], 1.6, { x: s * 15.7, c: .5 }); for (const f of [89, 196]) K.screw(s * 15.2, f > 100 ? 27 : 43.4, f, 'x', s, 2.2);
  }
  K.prism(M.anodise, [[-15.2, 44, 1], [-15.2, 47.5, 1], [-9, 53.6, 2], [9, 53.6, 2], [15.2, 47.5, 1], [15.2, 44, 1]], 85, 193, { c: 1.4, cs: 2 }); for (let i = 0; i < 7; i++) K.plate(M.trou, slot(-5.4, 5.4, 0, 3, 3), .5, { axis: 'y', x: 53.6, c: 0 }), K.by.get(M.trou).at(-1).rotateY(Math.PI / 2).translate(0, 0, -(100 + i * 11));
  K.plate(M.sable, [[84, 2, 2], [84, 13, 1], [205, 13, 1], [198, 3, 3]], 23, { c: 1.8, cs: 2 }); for (let i = 0; i < 6; i++) K.box(M.trou, [-12, 12], [1.6, 5], [106 + i * 13, 111 + i * 13], .3);
  K.lathe(M.acier, [[0, 88], [7, 88], [7, 196]], { y: 32, seg: 16 }); for (let i = 0; i < 9; i++) K.lathe(i % 2 ? M.laiton : M.noirci, [[7, -1.6], [11.2, -2.2], [11.2, 2.2], [7, 1.6]], { y: 32, f: 96 + i * 12, seg: 20 });
  K.prism(M.noirci, [[-12, 14, 2], [-12, 43, 5], [12, 43, 5], [12, 14, 2]], 190, 199, { c: 1.4 }); K.lathe(M.acier, [[9.4, 198], [9, 202], [7, 203.4], [5.4, 201], [4.8, 190]], { y: 34, seg: 24 }); K.cyl(M.trou, 4.9, 186, 194, { y: 34, c: 0 });
  K.lathe(M.laiton, [[0, -6], [8, -6], [8.6, -5], [8.6, 84], [7, 86]], { y: 36, seg: 22 }); for (let i = 0; i < 6; i++) K.at([0, 36, 62], [0, 0, i * 60], () => K.box(M.trou, [-1.2, 1.2], [8.1, 8.8], [-14, 14], 0)); // canon doré, cannelé
  K.mark(3, -14.2, 6.4, -34, 4.6); K.mark(0, -11.7, 7.6, 118, 4.4); K.mark(2, -12.9, -4 + 13.4, 62, 3.4);
  // Commandes
  K.plate(M.noirci, [[-24, 12, 2], [-24, 18, 2], [12, 19, 2], [18, 14, 2], [10, 11, 2]], 3.6, { x: -14.6, c: 1 }); for (let i = 0; i < 5; i++) K.box(M.trou, [-16.7, -16.2], [13, 17], [-20 + i * 4, -18.6 + i * 4], 0); K.cyl(M.noirci, 4.6, -16, -12, { y: -11, f: 1, axis: 'x', seg: 18 }); K.cyl(M.rouge, 1.3, -14.6, -14.1, { y: 5, f: -30, axis: 'x', seg: 10, c: 0 });
  for (const s of [-1, 1]) for (const [f, y] of [[36, 4], [-28, 9]]) K.screw(s * 14, y, f, 'x', s, 2.4);
  K.plate(M.noirci, [[176, 52, 1], [179, 62, 1], [188, 62, 1], [191, 52, 1]], 4, { c: .4 }); K.lathe(M.voyant, [[1.3, 0], [0, -.05]], { y: 59.6, f: 177.8, seg: 14 }); // guidon, axe de visée 62
  add(root, P, 'corps', K.build('pistolet'));
  const S = new Kit(M); // culasse : flancs, dos à pans fendu, fenêtres
  for (const s of [-1, 1]) {
    S.plate(M.ardoise, [[-50, 19, 1], [-50, 43, 5], [-44, 47.5, 2], [82, 47.5, 1], [82, 19, 1]], 4, { x: s * 10.8, c: 1.1, cs: 2, holes: [Object.assign([[44, 26], [51, 43.5], [76, 43.5], [76, 26]], { r: 3 }), ...(s > 0 ? [Object.assign([[4, 33], [4, 45.4], [34, 45.4], [34, 33]], { r: 2 })] : [])] });
    for (let i = 0; i < 7; i++) S.at([s * 12.9, 33, -42 + i * 5.6], [16, 0, 0], () => S.plate(M.trou, [[-1.3, -12, 1], [-1.3, 10.4, 1], [1.3, 10.4, 1], [1.3, -12, 1]], .8, { c: 0 }));
    S.plate(M.anodise, [[-6, 21, 1], [-1, 29, 2], [38, 29, 2], [42, 21, 1]], 1.6, { x: s * 13.1, c: .6 });
  }
  const dos = [[-12.8, 44, 1], [-12.8, 46.5, 1], [-7.8, 52.6, 2], [7.8, 52.6, 2], [12.8, 46.5, 1], [12.8, 44, 1]]; S.prism(M.ardoise, dos, -46, 2, { c: 1.2, cs: 2 }); S.prism(M.ardoise, [...dos.slice(0, 3), [3.4, 52.6, 1], [3.4, 44, 1]], 2, 38, { c: .8 }); S.prism(M.ardoise, dos, 36, 45, { c: 1 }); S.prism(M.ardoise, dos, 75, 82, { c: 1 }); for (const s of [-1, 1]) S.prism(M.ardoise, [[-3, 44], [-3, 49.5, 1], [3, 47, 1], [3, 44]].map(([x, y, r]) => [s > 0 ? x : -x, y, r]), 44, 76, { c: .7 });
  S.lathe(M.acier, [[0, 4], [7.6, 4], [8, 5], [8, 30], [7, 32]], { y: 38.5, seg: 18 }); S.box(M.noirci, [6, 12], [46, 50.2], [34, 58], .8); // bloc de chambre, extracteur
  S.prism(M.noirci, [[-9, 21, 2], [-9, 44, 3], [9, 44, 3], [9, 21, 2]], -52, -48, { c: 1 }); S.lathe(M.acier, [[0, -52.6], [2.6, -52.6], [3, -51.8]], { y: 40, seg: 14 }); S.mark(8, -13, 22.6, 48, 3);
  S.plate(M.noirci, [[-45, 51, 1], [-45, 57, 1], [-30, 57, 2], [-22, 51, 1]], 20, { c: .7 }); for (const s of [-1, 1]) { S.plate(M.noirci, [[-45, 56], [-45, 62, .5], [-37, 62, 1], [-31, 56]], 6.8, { x: s * 5.9, c: .4 }); S.lathe(M.voyant, [[1.2, 0], [0, -.05]], { x: s * 5.6, y: 59.6, f: -45.1, seg: 14 }); }
  add(root, P, 'culasse', S.build('culasse', 'pistolet', true));
  const T = new Kit(M); T.plate(M.sable, [[-4, 4, 1], [4, 4, 1], [6, -8, 5], [9, -20, 2], [6, -21, 1], [0, -11, 6], [-3, -4, 3]], 6, { c: 1, holes: [Object.assign([[0, -2], [2, -8], [3, -8], [2.6, -2]], { r: .5 })] }); add(root, P, 'detente', T.build('detente', 'pistolet', true)).position.set(0, 0, -.038);
  const X = new Kit(M); X.plate(M.noirci, [[-4, -5, 3], [4, -5, 3], [4, 8, 2], [1, 18, 2], [-3, 25, 2], [-12, 27, 2], [-13, 23, 1.5], [-7, 16, 3], [-5, 6, 3]], 7, { c: 1.2, cs: 2, holes: [Object.assign([[-2, 8], [-3, 17], [-7, 22], [-1, 20], [1, 8]], { r: 1 })] }); add(root, P, 'chien', X.build('chien', 'pistolet', true)).position.set(0, .020, .053); // chien ajouré, suit la culasse
  // Chargeur translucide : cartouches comptables
  const G = new Kit(M), g = y => 5 + y * .229, bande = (a, b, y0, y1) => [[g(y0) + a, y0], [g(y1) + a, y1], [g(y1) + b, y1], [g(y0) + b, y0]];
  G.plate(M.anodise, bande(-15, 15, 0, -96).map(p => [...p, 2]), 19, { c: 2, cs: 2, holes: [Object.assign(bande(-8.5, 8.5, -16, -86), { r: 4 })] }); G.plate(M.verre, bande(-9, 9, -16, -86), 16, { c: 0 });
  for (let i = 0; i < 8; i++) { const y = -20.5 - i * 8.6; G.at([i % 2 ? 2 : -2, y, g(y)], [-4, 0, 0], () => { G.lathe(M.laiton, [[0, -9.5], [4.4, -9.5], [4.4, 3], [4, 4]], { seg: 10 }); G.lathe(M.cuivre, [[3.9, 4], [3, 7.5], [0, 9.6]], { seg: 8 }); }); }
  G.at([0, -99, -18], [-13, 0, 0], () => { G.plate(M.gomme, [[-26, -7, 3], [-26, 3, 2], [25, 3, 2], [28, -6, 3]], 28, { c: 2.6, cs: 2 }); G.box(M.sable, [-14.4, 14.4], [-3, -.6], [-18, 18], .5); }); G.lathe(M.laiton, [[0, -12], [4.6, -12], [4.6, 6]], { y: 3, f: 6, seg: 14 }); G.lathe(M.cuivre, [[4.4, 6], [3.6, 11], [0, 14]], { y: 3, f: 6, seg: 14 });
  const mag = add(root, P, 'chargeur', G.build('chargeur', 'pistolet', true)); mag.position.set(0, -.002, .020);
  return { root, parts: P, sight: [62, -45], muzzle: [0, 34, 206], eject: [13, 42, 20], hold: { pose: 'cup', at: [0, 0, 0] }, magHold: [0, -46, 14], magBas: [0, -108, -18], magHome: mag.position.clone(), boltTravel: .034 };
}

function rail(M) {
  const root = new THREE.Group(), P = {}, K = new Kit(M), Y = 60; // Axe du canon y = 60. Deux mâchoires, bobines entre elles, accumulateur de verre dans le boîtier.
  // Boîtier évidé : l'accumulateur se voit de part en part
  const fen = Object.assign([[-74, 44], [-60, 70], [58, 70], [70, 44]], { r: 7 });
  K.plate(M.anodise, [[-150, 34, 4], [-150, 74, 7], [-116, 86, 6], [150, 86, 4], [206, 80, 4], [206, 14, 4], [160, 0, 6], [96, 0, 4], [74, 7, 3], [-60, 6, 6], [-96, 24, 8]], 39, { c: 2.8, cs: 2, holes: [fen] });
  for (const s of [-1, 1]) {
    const pan = (m, pts, o = {}) => K.plate(m, pts, 4, { x: s * 20.4, c: 1.2, cs: 2, r: 2, ...o });
    pan(M.ardoise, [[-144, 40], [-144, 70, 5], [-116, 80, 4], [-72, 74, 3], [-86, 44, 4]], { holes: [Object.assign(slot(-134, -100, 58, 7), { r: 0 })] }); pan(M.ardoise, [[80, 42], [68, 72, 3], [198, 74, 3], [198, 42]], { holes: [0, 1, 2, 3].map(i => Object.assign([[104 + i * 20, 48], [96 + i * 20, 68], [104 + i * 20, 68], [112 + i * 20, 48]], { r: 2 })) }); pan(M.ardoise, [[-84, 37], [-56, 13, 5], [84, 12, 4], [152, 8, 6], [198, 22], [198, 37]], { c: 1.4 });
    for (const [f, y] of [[-138, 47], [-122, 73], [188, 68], [188, 28], [-56, 21], [92, 20]]) K.screw(s * 22.6, y, f, 'x', s, 2.8);
    K.plate(M.noirci, [[-78, 41, 6], [-62, 73, 7], [60, 73, 7], [74, 41, 6]], 2.4, { x: s * 20, c: .8, holes: [Object.assign([[-72, 45], [-59, 69.5], [57, 69.5], [68.5, 45]], { r: 6 })] });
  }
  K.lathe(M.plasma, [[0, -74], [4.6, -72], [4.6, 68], [0, 70]], { y: 57, seg: 12 }); K.lathe(M.verre, [[10.6, -70], [10.6, 66]], { y: 57, seg: 20 }); for (let i = 0; i < 9; i++) for (const d of [-1.6, 1.6]) K.lathe(M.cuivre, [[9.6, -1.4], [12.4, -1.2], [12.4, 1.2], [9.6, 1.4]], { y: 57, f: -58 + i * 14 + d, seg: 18 });
  for (const f of [-72, 68]) K.lathe(M.noirci, [[0, -5], [13, -5], [14, -4], [14, 4], [13, 5], [0, 5]], { y: 57, f, seg: 20 }); K.box(M.trou, [-15, 15], [42.5, 44], [-66, 62], 0);
  // Mâchoires : dos long en bec, dessous mêlé au garde-main
  K.plate(M.anodise, [[190, 78, 2], [190, 91, 4], [330, 91, 10], [640, 82, 6], [712, 70, 3], [712, 65, 1], [650, 70, 5], [560, 76, 3]], 21, { c: 2.4, cs: 2, holes: [0, 1, 2, 3].map(i => slot(352 + i * 66, 398 + i * 66, 82.4 - i * 1.5, 5)) }); K.plate(M.anodise, [[190, 34, 2], [190, 45, 2], [560, 45, 3], [650, 50, 5], [712, 55, 1], [712, 50, 3], [640, 36, 6], [500, 30, 8], [400, 30, 2]], 21, { c: 2.4, cs: 2 });
  for (const s of [-1, 1]) { K.plate(M.acier, [[206, 57, 1], [206, 63, 1], [646, 63, 1], [646, 57, 1]], 3.6, { x: s * 15.2, c: .8 }); K.plate(M.ardoise, [[560, 78, 3], [560, 82, 3], [640, 79, 3], [704, 69, 2], [650, 71, 3]], 24.5, { c: 1.4 }); }
  for (const [a, b] of [[66.4, 73], [47, 53.6]]) K.plate(M.acier, a > 60 ? [[600, 74, 1], [648, a + 1.4, 3], [706, a - .2, 1], [706, a - 3, 1], [600, 68, 1]] : [[600, 46, 1], [648, b - 1.4, 3], [706, b + .2, 1], [706, b + 3, 1], [600, 52, 1]], 14, { c: .8 });
  for (let i = 0; i < 7; i++) { const f = 222 + i * 54; for (let j = 0; j < 5; j++) K.lathe(M.cuivre, [[11, -3], [14.2, -1.8], [14.8, 0], [14.2, 1.8], [11, 3]], { y: Y, f: f + 13 + j * 6.8, seg: 16 }); K.lathe(M.noirci, [[11.4, f], [11.4, f + 50]], { y: Y, seg: 12 });
    K.at([0, 0, f + 1], [0, 0, 0], () => K.plate(i % 2 ? M.anodise : M.ardoise, [[-11, 41, 2], [-18.6, 49, 3], [-18.6, 73, 3], [-12, 86, 3], [12, 86, 3], [18.6, 73, 3], [18.6, 49, 3], [11, 41, 2]], 9, { axis: 'f', c: 1.4, cs: 2 })); for (const s of [-1, 1]) K.screw(s * 18.6, 61, f + 1, 'x', s, 2.6); }
  K.lathe(M.plasma, [[5, 604], [10, 604], [10, 606.5], [5, 606.5]], { y: Y, seg: 18 }); K.lathe(M.noirci, [[0, 602], [13, 602], [14, 603], [14, 608], [10.5, 608], [10.5, 603]], { y: Y, seg: 18 });
  // Garde-main sable, condensateur, câbles
  K.prism(M.sable, [[-13, 10, 5], [-23.4, 20, 5], [-23.4, 45, 5], [-17, 53, 2], [17, 53, 2], [23.4, 45, 5], [23.4, 20, 5], [13, 10, 5]], 210, 404, { c: 2.4, cs: 2 }); K.prism(M.anodise, [[-14, 7, 4], [-25, 18, 5], [-25, 47, 5], [-19, 54.6, 2], [19, 54.6, 2], [25, 47, 5], [25, 18, 5], [14, 7, 4]], 400, 409, { c: 1.6 }); K.prism(M.anodise, [[-14, 7, 4], [-25, 18, 5], [-25, 47, 5], [-19, 54.6, 2], [19, 54.6, 2], [25, 47, 5], [25, 18, 5], [14, 7, 4]], 202, 212, { c: 1.6 });
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) K.at([s * 23.5, 32.5, 228 + i * 22], [16, 0, 0], () => K.plate(M.gomme, [[-3, -9, 2.6], [-3, 9, 2.6], [3, 9, 2.6], [3, -9, 2.6]], 1.6, { c: .5 }));
  K.lathe(M.ardoise, [[0, 408], [10.6, 408], [11.6, 409.4], [11.6, 470], [10, 474], [6, 474], [6, 480], [0, 480]], { y: 24, seg: 24 }); for (const f of [420, 426, 458]) K.lathe(M.cuivre, [[11.9, -1.4], [12.3, 0], [11.9, 1.4]], { y: 24, f, seg: 24 }); K.plate(M.anodise, [[438, 22, 2], [438, 34, 2], [450, 34, 2], [450, 22, 2]], 25, { c: 1.4 });
  K.fil(M.gomme, [[-20, 26, 186], [-27, 22, 200], [-27, 26, 216], [-20, 44, 226]], 2.8); K.fil(M.gomme, [[20, 26, 186], [27, 22, 200], [27, 26, 216], [20, 44, 226]], 2.8); K.fil(M.rouge, [[-20, 32, 188], [-26, 31, 200], [-26, 36, 214], [-19, 47, 224]], 1.7);
  // Poignée, pontet, crosse squelette
  K.loft(M.sable, [{ f: -18, y: 10, a: 27, b: 14.5, t: 8 }, { f: -21, y: -18, a: 23, b: 14, t: 8 }, { f: -28, y: -45, a: 23.5, b: 15, t: 8 }, { f: -36, y: -75, a: 23.5, b: 14.6, t: 8 }, { f: -43, y: -101, a: 26, b: 15.4, t: 8 }], { p: 2.7, seg: 28, sub: 3 }); K.at([0, -104, -43], [-8, 0, 0], () => K.box(M.noirci, [-13, 13], [-4, 1], [-24, 24], 2)); for (const s of [-1, 1]) K.at([s * 14.5, -52, -29], [8, 0, 0], () => { for (let i = 0; i < 7; i++) K.plate(M.gomme, slot(-10, 10, 30 - i * 9, 4.6, 2), 2.2, { c: .7 }); });
  K.plate(M.anodise, [[2, 8, 1], [4, -30, 8], [66, -30, 8], [76, 8, 1], [70, 8], [61, -25.4, 6], [10, -25.4, 6], [8, 8]], 14, { c: 1.4, cs: 2 });
  K.plate(M.sable, [[-146, 72, 5], [-146, 36, 5], [-190, 18, 14], [-250, -34, 8], [-292, -34, 6], [-292, 78, 6]], 33, { c: 4, cs: 2, holes: [Object.assign([[-196, 32], [-250, -12], [-272, -12], [-272, 56], [-180, 56]], { r: 8 })] }); K.plate(M.gomme, [[-160, 74, 4], [-160, 90, 8], [-276, 90, 8], [-276, 74, 4]], 28, { c: 6, cs: 2 }); K.plate(M.gomme, [[-288, -36, 5], [-288, 80, 5], [-303, 78, 6], [-303, -34, 6]], 36, { c: 4, cs: 2 }); K.lathe(M.acier, [[0, -272], [5, -272], [5, -150], [0, -150]], { y: 22, seg: 12 });
  K.at([-22.6, 24, -10], [24, 0, 0], () => { K.cyl(M.noirci, 6.4, -3, 2, { axis: 'x' }); K.plate(M.noirci, [[-3, -3], [-3, 3], [22, 2.4], [22, -2.4]].map(p => [...p, 2]), 3.4, { x: -3, c: 1 }); K.plate(M.rouge, slot(12, 19, 0, 1.6), .4, { x: -4.8, c: 0 }); }); // sélecteur
  K.mark(4, -22.6, 22.6, -22, 9); K.mark(5, -22.6, 14.8, 98, 4.4); K.mark(7, -22.6, 30.5, 104, 5); K.mark(9, -23.6, 14, 330, 3.6); K.mark(0, -22.6, 64.6, -140, 3.4); for (let i = 0; i < 4; i++) K.cyl(M.voyant, 1.9, -23, -21.4, { y: 31.5, f: 60 + i * 7, axis: 'x', seg: 12, c: 0 });
  // Optique basse : boîtier rectangulaire, œilleton court. Axe y = 114
  const y = 114; K.rail(M.anodise, 85, -72, 100); for (const f of [-22, 58]) { K.box(M.anodise, [-16, 16], [89, 99], [f - 9, f + 9], 1.6); K.screw(-16.4, 94, f, 'x', -1, 3); }
  K.prism(M.noirci, [[-19, 97, 4], [-19, 126, 5], [-13, 131.5, 3], [13, 131.5, 3], [19, 126, 5], [19, 97, 4]], -38, 82, { c: 2.2, cs: 2 }); K.prism(M.ardoise, [[-20.4, 101, 3], [-20.4, 124, 4], [-13.4, 133, 4], [13.4, 133, 4], [20.4, 124, 4], [20.4, 101, 3]], -8, 52, { c: 1.6, cs: 2 });
  K.lathe(M.noirci, [[15, 80], [17, 82], [17, 106], [15.6, 107], [14.4, 106], [14.4, 96]], { y, seg: 26 }); K.lathe(M.lentille, [[14.5, 97], [8, 99], [0, 99.8]], { y, seg: 26 }); K.lathe(M.noirci, [[15.6, -36], [15.6, -46], [14, -48]], { y, seg: 26 }); K.lathe(M.gomme, [[13.4, -47], [15.8, -50], [17.2, -57], [16.4, -60], [13.2, -58], [12.4, -52]], { y, seg: 26 }); K.lathe(M.lentille, [[0, -51.4], [8, -51], [13, -49.6]], { y, seg: 24 });
  K.lathe(M.noirci, [[11, 18], [11, 22], [9.4, 23], [9.4, 30], [8.4, 31], [0, 31]].map(([r, p]) => [r, -p]), { y: 113, f: 22, axis: 'x', seg: 22 }); for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; K.box(M.gomme, [-30, -23.6], [113 + Math.cos(t) * 9.4 - .8, 113 + Math.cos(t) * 9.4 + .8], [22 + Math.sin(t) * 9.4 - .8, 22 + Math.sin(t) * 9.4 + .8], .3); } K.plate(M.gomme, [[2, 132, 1], [2, 135, 1.4], [42, 135, 1.4], [42, 132, 1]], 14, { c: 1 });
  K.lathe(M.noirci, [[0, 60], [5.6, 60], [6, 61], [6, 92], [5, 93], [4.4, 93], [4.4, 90]], { x: 24, y: 118, seg: 16 }); K.lathe(M.lentille, [[4.5, 90.4], [0, 90.8]], { x: 24, y: 118, seg: 12 }); K.box(M.noirci, [16, 24], [112, 122], [66, 84], 1); // télémètre
  K.plate(M.noirci, slot(-34, 74, 79, 7), .8, { x: -19.6, c: 0 }); K.box(M.trou, [-13, 13], [84.6, 86.6], [112, 186], 0); for (let i = 0; i < 8; i++) K.box(M.cuivre, [-12, 12], [85.6, 88], [115 + i * 9, 119 + i * 9], .6);
  add(root, P, 'corps', K.build('rail'));
  // Levier de charge (gauche), capot des radiateurs, détente, chargeur de barreaux
  const B = new Kit(M); B.box(M.acier, [-30, -18], [75, 83], [52, 66], 1.4); B.cyl(M.acier, 4, -44, -28, { y: 79, f: 59, axis: 'x' }); B.lathe(M.sable, [[4.4, -56], [6.8, -55], [7.4, -50], [5.4, -42], [4, -41]], { y: 79, f: 59, axis: 'x', seg: 18 }); B.lathe(M.gomme, [[0, -56.4], [4.8, -56]], { y: 79, f: 59, axis: 'x', seg: 18 }); add(root, P, 'culasse', B.build('culasse', 'rail', true));
  const C = new Kit(M); C.prism(M.ardoise, [[-17, 0, 1], [-17, 4, 2], [-9, 8, 3], [9, 8, 3], [17, 4, 2], [17, 0, 1]], 0, 82, { c: 1.2, cs: 2 }); for (let i = 0; i < 5; i++) C.box(M.trou, [-8.4, 8.4], [7.8, 8.3], [14 + i * 13, 19 + i * 13], 0); C.cyl(M.acier, 3, -18, 18, { y: 2, f: 0, axis: 'x', seg: 12 }); add(root, P, 'capot', C.build('capot', 'rail', true)).position.set(0, .0875, -.108);
  const T = new Kit(M); T.plate(M.acier, [[-4, 6, 1], [5, 6, 1], [6, -8, 5], [11, -20, 2], [8, -21.5, 1], [2, -12, 6], [-2, -4, 3]], 6.5, { c: 1 }); add(root, P, 'detente', T.build('detente', 'rail', true)).position.set(0, 0, -.036);
  const G = new Kit(M); G.plate(M.polymere, [[-32, 6, 1], [-32, -58, 4], [34, -58, 4], [34, 6, 1]], 30, { c: 3, cs: 2, holes: [Object.assign([[-25, -8], [-25, -50], [27, -50], [27, -8]], { r: 4 })] }); G.plate(M.verre, [[-26, -7], [-26, -51], [28, -51], [28, -7]], 27, { c: 0 });
  for (let i = 0; i < 4; i++) { const h = -13.4 - i * 10.4; G.lathe(M.acier, [[0, -24], [4, -24], [4.4, -23], [4.4, 14], [2.4, 21], [0, 25]], { y: h, seg: 12 }); for (const f of [-17, -4, 9]) G.lathe(M.cuivre, [[4.5, -1.8], [5, -1.2], [5, 1.2], [4.5, 1.8]], { y: h, f, seg: 12 }); }
  G.plate(M.sable, [[-36, -54, 3], [-36, -70, 5], [38, -70, 5], [38, -54, 3]], 35, { c: 2.6, cs: 2 }); for (let i = 0; i < 5; i++) G.box(M.gomme, [-18, 18], [-66, -58], [-26 + i * 12, -21 + i * 12], .6); for (const s of [-1, 1]) for (const f of [-28.6, 30.6]) G.screw(s * 15.4, -3, f, 'x', s, 2);
  const mag = add(root, P, 'chargeur', G.build('chargeur', 'rail', true)); mag.position.set(0, .004, -.112);
  return { root, parts: P, sight: [y, -60], muzzle: [0, Y, 712], eject: [-24, 70, 60], hold: { pose: 'under', at: [0, 34, 306] }, magHold: [0, -24, 4], magBas: [0, -70, 0], magHome: mag.position.clone(), boltTravel: .075, scoped: true };
}

/** Pistolet à grappin : poignée du pistolet Écho, gros tube lance-crochet, moulinet de câble apparent sur le flanc, bonbonne de gaz sous le canon. Axe du tube y = 36. */
function grappin(M) {
  const root = new THREE.Group(), P = {}, K = new Kit(M);
  K.loft(M.polymere, [{ f: -17, y: 6, a: 25, b: 12.6, t: 6 }, { f: -20, y: -14, a: 22.5, b: 13, t: 6 }, { f: -26, y: -40, a: 24, b: 14.4, t: 6 }, { f: -33, y: -68, a: 24.5, b: 14.2, t: 6 }, { f: -40, y: -98, a: 26.5, b: 15.4, t: 6 }], { p: 3, seg: 28, sub: 3 });
  for (const s of [-1, 1]) { K.plate(M.gomme, [[-31, -16, 5], [-52, -88, 5], [-20, -92, 5], [-2, -20, 5]], 2.8, { x: s * 14, c: 1.1, cs: 2 }); for (let j = 0; j < 6; j++) { const y = -28 - j * 10, f = -19 + (y + 27) * .27; K.plate(M.sable, [[f - 10, y + 2], [f + 10, y + 4], [f + 10, y], [f - 10, y - 2]], 1.5, { x: s * 15.4, c: .5 }); } K.screw(s * 14.6, -12, -14, 'x', s, 2.6); K.screw(s * 14.9, -84, -38, 'x', s, 2.6); }
  K.plate(M.polymere, [[3, -1, 1], [8, -29, 8], [58, -33.5, 3], [69, -27, 4], [63, -14, 5], [71, 1, 1], [62, -3, 2], [56.5, -14, 4], [58, -26, 5], [17, -24, 7], [12, -1]], 11.5, { c: 1.5, cs: 2 }); // pontet
  K.plate(M.ardoise, [[-62, 6, 4], [-62, 50, 8], [-46, 60, 5], [66, 60, 5], [78, 50, 4], [78, 2, 4], [60, -5, 4], [-44, -3, 5]], 30, { c: 3, cs: 2 }); for (const s of [-1, 1]) { K.plate(M.anodise, [[-54, 12, 4], [-54, 44, 6], [-10, 44, 3], [-2, 12, 3]], 2.4, { x: s * 15.6, c: 1 }); for (const [f, y] of [[-50, 16], [-50, 40], [70, 52], [70, 6]]) K.screw(s * 15.4, y, f, 'x', s, 2.6); } // carter
  K.tube(M.noirci, 21, 15.5, 62, 176, { y: 36, seg: 32 }); K.tube(M.acier, 23, 20, 166, 180, { y: 36, seg: 32 }); K.tube(M.anodise, 23.4, 20.6, 84, 92, { y: 36, seg: 32 }); K.cyl(M.trou, 15.4, 64, 120, { y: 36, seg: 24, c: 0 }); for (let i = 0; i < 8; i++) K.at([0, 36, 130], [0, 0, i * 45 + 22.5], () => K.plate(M.trou, [[-24, -3.2, 3], [-24, 3.2, 3], [24, 3.2, 3], [24, -3.2, 3]], .6, { axis: 'y', x: 20.9, c: 0 })); // tube ajouré
  for (const s of [-1, 1]) K.fil(M.sangle, [[s * 9, 58, 60], [s * 15, 60, 84], [s * 12, 60, 130], [s * 8, 57, 164]], 1.6, 24, 7);
  K.lathe(M.rouge, [[0, 30], [9, 30], [12.5, 35], [12.5, 128], [10, 134], [5, 137], [5, 144], [0, 144]], { y: 3, f: 22, seg: 24 }); K.lathe(M.acier, [[13, 52], [14.4, 53], [14.4, 59], [13, 60]], { y: 3, f: 22, seg: 24 }); K.lathe(M.acier, [[13, 112], [14.4, 113], [14.4, 119], [13, 120]], { y: 3, f: 22, seg: 24 }); K.fil(M.cuivre, [[0, 3, 164], [0, 8, 174], [0, 15, 172], [0, 17, 162]], 2, 14, 8); // bonbonne
  K.rail(M.noirci, 60, -40, 56, 20); K.plate(M.noirci, [[-38, 68, 1], [-38, 79, 1], [-28, 79, 2], [-20, 68, 1]], 17, { c: .7 }); K.plate(M.noirci, [[166, 56, 1], [169, 76, 1], [176, 76, 1], [180, 56, 1]], 4, { c: .5 }); K.lathe(M.voyant, [[1.5, 0], [0, -.05]], { y: 74, f: 167.4, seg: 14 }); for (const s of [-1, 1]) { K.plate(M.noirci, [[-38, 78], [-38, 84, .5], [-31, 84, 1], [-27, 78]], 5.4, { x: s * 5.6, c: .4 }); K.lathe(M.voyant, [[1.2, 0], [0, -.05]], { x: s * 5.6, y: 81, f: -38.1, seg: 14 }); }
  for (let i = 0; i < 2; i++) K.lathe(M.stase, [[2.4, 0], [0, -.1]], { x: -7 + i * 14, y: 50, f: -62.4, seg: 14 }); K.mark(0, -15.9, 36, -48, 3.6);
  add(root, P, 'corps', K.build('grappin'));
  const R = new Kit(M); // moulinet, à gauche : il tourne quand le câble file
  R.tube(M.acier, 25, 21, -19, -16.4, { axis: 'x', seg: 36 }); R.tube(M.acier, 25, 8, -3, 0, { axis: 'x', seg: 36 }); R.cyl(M.noirci, 9, -20, 0, { axis: 'x', seg: 22 }); for (let i = 0; i < 7; i++) R.lathe(i % 2 ? M.sangle : M.acier, [[16, 0], [20 + (i % 2), .2], [20 + (i % 2), 1.7], [16, 1.9]], { x: -16 + i * 1.9, axis: 'x', seg: 30 }); for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; R.at([-17.6, Math.sin(a) * 15, Math.cos(a) * 15], [i * -72, 0, 0], () => R.box(M.acier, [-1, 1], [-2, 2], [-7, 7], .5)); } R.screw(-20, 0, 0, 'x', -1, 4);
  add(root, P, 'moulinet', R.build('moulinet', 'grappin', true)).position.set(-.016, .030, -.030);
  const T = new Kit(M); T.plate(M.sable, [[-4, 4, 1], [4, 4, 1], [6, -8, 5], [9, -20, 2], [6, -21, 1], [0, -11, 6], [-3, -4, 3]], 6, { c: 1 }); add(root, P, 'detente', T.build('detente', 'grappin', true)).position.set(0, 0, -.038);
  const C = new Kit(M); // crochet à trois griffes repliées, prêt à partir
  C.lathe(M.acier, [[0, -40], [7, -40], [8, -36], [8, 24], [5, 34], [2.4, 52], [0, 56]], { seg: 22 }); C.tube(M.laiton, 10, 7.6, 6, 14, { seg: 24 }); for (let i = 0; i < 3; i++) C.at([0, 0, 0], [0, 0, i * 120 + 90], () => { C.plate(M.acier, [[14, 8, 2], [34, 13, 3], [30, 20, 2], [6, 17, 3], [-2, 11, 2]], 4, { c: .9, cs: 2 }); C.plate(M.rouge, [[10, 10.5], [20, 13], [18, 15.5], [8, 13.5]], 4.4, { c: .3 }); });
  add(root, P, 'crochet', C.build('crochet', 'grappin', true)).position.set(0, .036, -.166);
  return { root, parts: P, sight: [81, -31], muzzle: [0, 36, 182], eject: [13, 42, 20], hold: { pose: 'cup', at: [0, 0, 0] } };
}

function lame(M) {
  // Lame droite à pointe en biseau, tenue poing fermé. Dos noirci ajouré, gorge avec un filet de stase, large biseau poli.
  const root = new THREE.Group(), P = {}, K = new Kit(M), N = 50, prof = [];
  for (let i = 0; i <= N; i++) { // sections : dos (0) vers fil (1)
    const u = i / N, tip = Math.max(0, (u - .87) / .13), base = Math.max(0, 1 - u / .05), w = 41 - u * 6, off = u * u * 9; prof.push({ y: 40 + u * 404, back: off - w * .45 + tip * tip * 2, edge: off + w * .55 - base * 7 - tip * w * .965, t: (7.4 - 2.4 * u) * (1 - tip * .6) });
  }
  prof[N].t = .6; const pt = (i, z, k, s) => { const o = prof[i]; return new THREE.Vector3(s * o.t / 2 * k, o.y, -(o.back + (o.edge - o.back) * z)); }, surf = (mat, quads, wear) => { const p = [], n = [], w = [], a = new THREE.Vector3(), b = new THREE.Vector3(); for (const [q, vers] of quads) { let t = [q[0], q[1], q[2], q[0], q[2], q[3]]; a.subVectors(q[1], q[0]).cross(b.subVectors(q[2], q[0])); if (a.lengthSq() < 1e-8) a.subVectors(q[2], q[0]).cross(b.subVectors(q[3], q[0])); a.normalize(); if (a.dot(vers) < 0) { a.negate(); t = [q[0], q[2], q[1], q[0], q[3], q[2]]; } for (const v of t) { p.push(v.x, v.y, v.z); n.push(a.x, a.y, a.z); w.push(wear, 1, 0); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('wo', new THREE.Float32BufferAttribute(w, 3)); K.add(mat, g); };
  const X = [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)], jours = [[7, 12], [14, 19], [21, 26], [28, 33]], plein = i => !jours.some(([a, b]) => i >= a && i < b);
  const bande = (z0, z1, k0, k1, mat, wear, ok = () => true) => { const l = []; for (const s of [0, 1]) for (let i = 0; i < N; i++) if (ok(i)) l.push([[pt(i, z0, k0, s * 2 - 1), pt(i, z1, k1, s * 2 - 1), pt(i + 1, z1, k1, s * 2 - 1), pt(i + 1, z0, k0, s * 2 - 1)], X[s]]); surf(mat, l, wear); };
  bande(0, .05, .5, 1, M.lame, 1); bande(.05, .10, 1, 1, M.noirci, .1); bande(.10, .25, 1, 1, M.noirci, .05, plein); bande(.25, .33, 1, 1, M.noirci, .1); bande(.33, .355, 1, .55, M.lame, .8); bande(.355, .375, .55, .5, M.noirci, 0); bande(.375, .405, .5, .5, M.filet, 0, i => i > 2 && i < 44); bande(.375, .405, .5, .5, M.noirci, 0, i => i <= 2 || i >= 44); bande(.405, .425, .5, .55, M.noirci, 0); bande(.425, .45, .55, 1, M.lame, .8); bande(.45, .58, 1, 1, M.lame, .1); bande(.58, .60, 1, .95, M.acier, 1); bande(.60, .95, .95, .16, M.acier, .15); bande(.95, 1, .16, 0, M.acier, 1);
  { const l = [], b = new THREE.Vector3(0, 0, 1); for (let i = 0; i < N; i++) l.push([[pt(i, 0, .5, -1), pt(i, 0, .5, 1), pt(i + 1, 0, .5, 1), pt(i + 1, 0, .5, -1)], b]); surf(M.lame, l, .6); const m = [], haut = new THREE.Vector3(0, 1, 0), bas = new THREE.Vector3(0, -1, 0), av = new THREE.Vector3(0, 0, -1); for (const [a, c] of jours) { m.push([[pt(a, .1, 1, -1), pt(a, .1, 1, 1), pt(a, .25, 1, 1), pt(a, .25, 1, -1)], haut], [[pt(c, .1, 1, -1), pt(c, .1, 1, 1), pt(c, .25, 1, 1), pt(c, .25, 1, -1)], bas]); for (let i = a; i < c; i++) m.push([[pt(i, .1, 1, -1), pt(i, .1, 1, 1), pt(i + 1, .1, 1, 1), pt(i + 1, .1, 1, -1)], av], [[pt(i, .25, 1, -1), pt(i, .25, 1, 1), pt(i + 1, .25, 1, 1), pt(i + 1, .25, 1, -1)], b]); } surf(M.acier, m, .3); }
  for (let i = 0; i < 9; i++) K.box(M.noirci, [-3.4, 3.4], [56 + i * 7, 60 + i * 7], [-20.6, -17], .8); // dents du dos
  // Collet, garde à deux becs, poignée tressée, pommeau percé
  K.plate(M.laiton, [[-21, 32, 1], [-21, 48, 1], [-4, 52, 2], [20, 46, 1], [20, 32, 1]], 11.5, { c: 1.6, cs: 2 }); K.mark(8, -5.9, 39, -17, 4.4);
  K.plate(M.anodise, [[-31, 18, 3], [-42, 40, 4], [-34, 40, 2], [-22, 33, 3], [20, 33, 3], [38, 26, 3], [50, 10, 3], [42, 10, 2], [32, 20, 4], [10, 22, 4]], 19, { c: 2.6, cs: 2 }); K.plate(M.sable, [[-20, 21, 2], [-24, 30, 2], [22, 30, 2], [24, 23, 2]], 20.6, { c: 1 }); for (const s of [-1, 1]) for (const f of [-14, 14]) K.screw(s * 10, 25.8, f, 'x', s, 2.4);
  K.loft(M.gomme, [{ f: 0, y: 22, a: 16, b: 11.4 }, { f: -4, y: -10, a: 16.5, b: 12 }, { f: -12, y: -50, a: 17, b: 12.6 }, { f: -22, y: -92, a: 17, b: 12 }, { f: -26, y: -104, a: 17, b: 12 }], { p: 2.5, seg: 40, sub: 14, bump: (u, t) => { const v = u * 9, k = Math.abs(((v + t / Math.PI * 2) % 1 + 1) % 1 - .5) + Math.abs(((v - t / Math.PI * 2) % 1 + 1) % 1 - .5); return Math.max(-1.2, (k - .45) * 3); } });
  K.loft(M.laiton, [{ f: -25.4, y: -100, a: 18.4, b: 13.2 }, { f: -26.6, y: -106, a: 18.4, b: 13.2 }], { p: 3, seg: 24, sub: 1 }); K.plate(M.anodise, [[-46, -106, 3], [-49, -122, 5], [-36, -138, 5], [-18, -132, 6], [-9, -106, 3]], 24, { c: 3, cs: 2, holes: [slot(-35, -21, -118, 8)] }); K.plate(M.sangle, [[-32, -118, 1], [-24, -118, 1], [-30, -168, 2], [-38, -166, 2]], 3, { c: .8 });
  add(root, P, 'corps', K.build('lame')); return { root, parts: P, sight: [0, 0], muzzle: [0, 440, 6], eject: [0, 0, 0], hold: null, blade: true };
}

/** Grenade stase : un sablier de temps figé au bout d'un manche. Le manche suit l'axe de la poignée : le poing le tient sans le traverser. */
export function grenade(M) {
  const K = new Kit(M), cy = { axis: 'y', f: 3 };
  K.lathe(M.stase, [[0, 12], [17, 12], [16.4, 18], [11, 28], [3.6, 36], [11, 44], [16.4, 54], [17, 60], [0, 60]], { ...cy, seg: 24 }); K.lathe(M.verre, [[20.4, 11], [21.4, 13], [21.4, 59], [20.4, 61]], { ...cy, seg: 24 });
  for (const s of [0, 1]) K.lathe(s ? M.anodise : M.ardoise, (s ? [[0, 59], [22, 59], [24.4, 61], [24.4, 66], [20, 71], [9, 72], [9, 76], [0, 76]] : [[12, -4], [20, 0], [24.4, 5], [24.4, 11], [22, 13], [0, 13]]), { ...cy, seg: 8, flat: true, ph: Math.PI / 8 }); K.lathe(M.acier, [[21.8, 34.4], [23.4, 35], [23.4, 37], [21.8, 37.6]], { ...cy, seg: 28 });
  for (let i = 0; i < 4; i++) K.at([0, 0, 3], [0, i * 90 + 45, 0], () => { K.at([0, 0, 23], [0, 0, 0], () => K.plate(M.ardoise, [[-3, 8, 1], [-3, 64, 1], [3, 64, 1], [6, 52, 3], [2.4, 36, 4], [6, 20, 3], [3, 8, 1]].map(([f, y]) => [f - 1, y]), 6.4, { c: 1, cs: 2 })); K.screw(0, 67, 24, 'y', 1, 1.8); });
  K.loft(M.gomme, [{ f: 0, y: -2, a: 14.5, b: 12 }, { f: -4, y: -14, a: 15, b: 11.6 }, { f: -12, y: -50, a: 16, b: 12.2 }, { f: -21, y: -88, a: 15.6, b: 11.8 }], { p: 2.5, seg: 28, sub: 8, bump: u => (Math.abs((u * 9) % 1 - .5) < .2 ? -.9 : .3) }); K.loft(M.sable, [{ f: -21, y: -86, a: 17, b: 13.4 }, { f: -23, y: -98, a: 16.4, b: 13 }], { p: 3, seg: 24, sub: 1 }); K.lathe(M.acier, [[0, -106], [8, -106], [9, -104], [9, -98]], { axis: 'y', f: -23, seg: 18 });
  K.plate(M.acier, [[-10, 76, 1], [-10, 79, 2], [-32, 72, 7], [-36, 30, 6], [-31, 2, 3], [-28, 2, 1], [-32, 30, 5], [-29, 69, 5], [-10, 73, 1]], 10, { c: .8 }); K.tube(M.acier, 9, 7.4, -1, 1, { x: 13, y: 76, f: 3, axis: 'x' }); K.lathe(M.rouge, [[24.6, 62.4], [24.8, 63], [24.8, 64.4], [24.6, 65]], { ...cy, seg: 8, flat: true, ph: Math.PI / 8 });
  return K.build('grenade');
}

export const createModels = M => ({ carabine: carabine(M), pistolet: pistolet(M), rail: rail(M), lame: lame(M), grappin: grappin(M) });
