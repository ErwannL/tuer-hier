// Arme et bras en vue subjective. Scène à part, orientée comme le monde (reflets et soleil justes), rendue par-dessus avec une profondeur neuve.
// Tout le mouvement est procédural : poses mélangées, ressorts, courbes de rechargement. Unités : mètres, repère caméra (-z devant).
import * as THREE from 'three';
import { createMats, doublure, Kit } from './gunkit.js';
import { createModels, grenade } from './models.js';
import { createHands } from './hands.js';
import { habille } from './skins.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), D = Math.PI / 180;
/** Ressort amorti, stable quel que soit le pas. */
class Spring { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } step(dt, to = 0) { const n = Math.ceil(dt / .008) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((to - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; } zero() { this.x = this.v = 0; } }

/**
 * Raccord entre deux gestes : quand la pose voulue saute (tir qui coupe un rechargement, main qui quitte l'arme), l'écart ne se voit pas d'un coup, il se résorbe
 * (amorti critique, l'élan du geste quitté est gardé). passe(p, q, dt, coupe, w) corrige p et q sur place ; coupe : un geste vient de changer ; w : vivacité.
 */
class Raccord {
  p = new THREE.Vector3(); q = new THREE.Quaternion(); v = new THREE.Vector3(); u = new THREE.Vector3(); x = new THREE.Vector3(); xv = new THREE.Vector3(); r = new THREE.Vector3(); rv = new THREE.Vector3(); a = new THREE.Vector3(); d = new THREE.Quaternion(); e = new THREE.Quaternion(); neuf = true;
  zero() { this.neuf = true; this.x.set(0, 0, 0); this.xv.set(0, 0, 0); this.r.set(0, 0, 0); this.rv.set(0, 0, 0); }
  /** Rotation -> vecteur (axe fois angle). */ log(q, o) { const s = q.w < 0 ? -1 : 1, n = Math.hypot(q.x, q.y, q.z), k = n < 1e-6 ? 2 : 2 * Math.atan2(n, q.w * s) / n; return o.set(q.x, q.y, q.z).multiplyScalar(s * k); }
  exp(r, o) { const n = r.length(), k = n < 1e-6 ? .5 : Math.sin(n / 2) / n; return o.set(r.x * k, r.y * k, r.z * k, Math.cos(n / 2)); }
  passe(p, q, dt, coupe, w = 22, part = 1) {
    if (!this.neuf && dt > 0) {
      const c = 1 / dt; if (coupe) { this.a.copy(this.p).addScaledVector(this.v, dt).sub(p); this.d.copy(q).invert().premultiply(this.q); const ang = 2 * Math.acos(Math.min(1, Math.abs(this.d.w))); if (this.a.lengthSq() > 3e-5 || ang > .06) { this.x.add(this.a); this.xv.add(this.v); this.log(this.d.premultiply(this.exp(this.r, this.e)), this.r); this.rv.add(this.u); this.v.set(0, 0, 0); this.u.set(0, 0, 0); this.p.copy(p); this.q.copy(q); } }
      this.v.subVectors(p, this.p).multiplyScalar(c).clampLength(0, 2.5); this.log(this.d.copy(q).multiply(this.e.copy(this.q).invert()), this.u).multiplyScalar(c).clampLength(0, 14);
      const E = Math.exp(-w * dt); for (let i = 0; i < 2; i++) { const x = i ? this.r : this.x, v = i ? this.rv : this.xv; this.a.copy(v).addScaledVector(x, w); x.addScaledVector(this.a, dt).multiplyScalar(E); v.addScaledVector(this.a, -w * dt).multiplyScalar(E); }
    }
    this.neuf = false; this.p.copy(p); this.q.copy(q); if (part > 0) { p.addScaledVector(this.x, part); this.a.copy(this.r).multiplyScalar(part); q.premultiply(this.exp(this.a, this.d)); }
  }
}

// kick : recul de l'arme sur l'image du tir [mètres, tangage, roulis] ; cam : à-coup de caméra [tangage, roulis (degrés), recul (m)].
// hip / sprint : position de la poignée et rotation (degrés : tangage, lacet, roulis). ads : distance œil-viseur.
const POSE = {
  carabine: { hip: [.140, -.186, -.300, 1.6, 2.4, -3], sprint: [.062, -.158, -.275, -9, 40, 14], ads: .20, kick: [.044, 3.3, 2.4], cam: [.14, .42, .014] },
  pistolet: { hip: [.092, -.140, -.365, 2, 2.6, -2], sprint: [.112, -.128, -.40, 19, 22, 8], ads: .36, kick: [.034, 10.5, 2.4], cam: [.20, .30, .007] },
  rail: { hip: [.158, -.200, -.330, 2, 3.4, -4], sprint: [.080, -.182, -.27, -9, 38, 16], ads: .085, kick: [.15, 12, 6], cam: [1.1, 2.2, .06] },
  grappin: { hip: [.108, -.150, -.350, 2, 3.4, -3], sprint: [.112, -.132, -.38, 19, 22, 8], ads: .36, kick: [.05, 9, 3], cam: [.35, .5, .014] },
  lame: { hip: [.200, -.165, -.42, -40, 16, 26], sprint: [.200, -.178, -.40, -56, 14, 26], ads: .3, kick: [0, 0, 0], cam: [0, 0, 0] },
};
// Lame : [temps, x, y, z, tangage, lacet, roulis], courbe lissée. 0 : armé haut à droite, coupe vers le bas à gauche ; 1 : retour de gauche à droite, à plat.
const SWINGS = [
  [[0, .200, -.165, -.42, [-.42, .72, -.55], [-.3, .5, -.8]], [.06, .27, .03, -.33, [.48, .86, .18], [.5, -.2, -.82]], [.105, .21, .03, -.42, [.2, .75, -.62], [.1, -.6, -.78]], [.145, .06, -.04, -.52, [-.76, .17, -.62], [-.5, -.15, -.8]], [.19, -.12, -.14, -.48, [-.96, -.22, -.1], [-.1, .15, -.95]], [.27, -.24, -.24, -.37, [-.75, -.45, .5], [.15, .5, -.8]], [.36, -.20, -.27, -.34, [-.6, -.35, .6], [0, .6, -.7]], [.55, .200, -.165, -.42, [-.42, .72, -.55], [-.3, .5, -.8]]],
  [[0, .200, -.165, -.42, [-.42, .72, -.55], [-.3, .5, -.8]], [.05, -.13, -.15, -.37, [-.97, -.25, .05], [0, .5, -.85]], [.09, -.09, -.12, -.44, [-.85, -.12, -.5], [.4, .45, -.8]], [.13, .03, -.075, -.52, [-.2, .14, -1], [.9, .4, .1]], [.175, .20, -.02, -.47, [.6, .42, -.68], [.65, .3, .7]], [.25, .32, .03, -.36, [.85, .62, .1], [-.1, .3, 1]], [.36, .31, -.10, -.35, [.45, .9, -.12], [-.6, .3, .4]], [.55, .200, -.165, -.42, [-.42, .72, -.55], [-.3, .5, -.8]]],
];
// Lancer (repère caméra, main gauche) : la main monte armée, fouette, lâche à 46 %, accompagne.
const LANCER = [[0, -.20, -.42, -.26, 10, 0, 30], [.09, -.21, -.40, -.28, 10, 4, 26], [.23, -.165, -.13, -.37, 8, 10, 8], [.33, -.20, -.035, -.31, 34, 14, 14], [.46, -.12, -.01, -.48, -26, -4, -10], [.60, -.05, -.17, -.52, -84, -16, -30], [.78, -.10, -.36, -.36, -80, -10, -20], [1, -.24, -.50, -.22, -50, 0, 0]];
// Inspection : décalages ajoutés à la pose de hanche. Flanc gauche, dessus, flanc droit, retour.
const INSPECTE = {
  arme: [[0, 0, 0, 0, 0, 0, 0], [.42, -.085, .075, .0, 6, -48, 14], [1.25, -.090, .082, .0, 9, -54, 20], [1.75, -.02, .05, .02, 20, 6, -46], [2.15, -.01, .075, .0, 12, 48, 40], [2.95, -.015, .080, .0, 9, 56, 46], [3.45, 0, -.012, 0, -2, -2, -3], [3.7, 0, 0, 0, 0, 0, 0]],
  lame: [[0, 0, 0, 0], [.45, -.11, .02, .0, [-.74, .60, -.32], [-.55, -.5, -.6]], [1.15, -.12, .03, .0, [-.80, .52, -.30], [-.45, -.45, -.7]], [1.65, -.10, .05, -.02, [-.30, .62, -.72], [-.9, -.2, .1]], [2.35, -.11, .055, -.02, [-.22, .56, -.80], [-.95, -.1, .1]], [2.9, 0, 0, 0]], // positions ajoutées à la hanche, orientation absolue
};
/** Clés écrites en directions (où pointe la lame, où regarde le fil), converties une fois ; les bouts reprennent la pose de hanche. Le bras sort à l'opposé du fil : le fil dit donc aussi où passe le coude. */
{
  const y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), h = POSE.lame.hip; for (const T of [...SWINGS, INSPECTE.lame]) for (const [i, K] of T.entries()) { if (i && i < T.length - 1) { y.fromArray(K[4]).normalize(); z.fromArray(K[5]).negate(); z.addScaledVector(y, -z.dot(y)).normalize(); q.setFromRotationMatrix(m.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); } else q.setFromEuler(new THREE.Euler(h[3] * D, h[4] * D, h[5] * D, 'YXZ')); K.length = 4; const n = q.clone(); if (i && T[i - 1][7].dot(n) < 0) n.set(-n.x, -n.y, -n.z, -n.w); K.push(0, 0, 0, n); }
}
export const PAUME = { under: [-20, -44, -30], ouverte: [-22, -46, -30], cup: [-36, -44, -40], fistL: [-13, -46, -66], pince: [-38, 21, -14] }; // creux de la paume dans hands.js : un changement de pose garde la main en place
// Main gauche au rechargement : [instant, repère, pose prise en quittant ce repère]. '' = pose de tenue. Chargeur sorti, puis remis aux instants de weapons.js.
const GESTES = {
  plein: [[0, 'hold', ''], [.035, 'hold', 'ouverte'], [.15, 'mag', 'ouverte'], [.175, 'mag', 'fistL'], [.71, 'mag', 'fistL'], [.745, 'sous', 'ouverte'], [.785, 'tape', 'ouverte'], [.805, 'tape', 'ouverte'], [.90, 'hold', 'ouverte'], [.925, 'hold', '']],
  carabine: [[0, 'hold', ''], [.03, 'hold', 'ouverte'], [.20, 'mag', 'fistL'], [.575, 'mag', 'fistL'], [.62, 'sous', 'ouverte'], [.735, 'arret0', 'ouverte'], [.775, 'arret0', 'ouverte'], [.80, 'arret', 'ouverte'], [.84, 'arret', 'ouverte'], [.95, 'hold', 'ouverte'], [.97, 'hold', '']],
  pistolet: [[0, 'hold', ''], [.03, 'hold', 'ouverte'], [.20, 'mag', 'fistL'], [.575, 'mag', 'fistL'], [.60, 'sous', 'pince'], [.67, 'haut', 'pince'], [.725, 'culasse', 'pince'], [.80, 'culasse', 'pince'], [.85, 'haut', 'pince'], [.90, 'hold', ''], [.95, 'hold', '']],
  rail: [[0, 'hold', ''], [.03, 'hold', 'ouverte'], [.20, 'mag', 'fistL'], [.575, 'mag', 'fistL'], [.60, 'sous', 'ouverte'], [.655, 'levier', 'pince'], [.845, 'levier', 'pince'], [.95, 'hold', 'ouverte'], [.97, 'hold', '']],
};
const POSES_G = ['under', 'cup', 'fistL', 'ouverte', 'pince'];

// Lanceur de grappin, sur le flanc de l'avant-bras gauche (repère du poignet, coude vers +z). BUSE : d'où sort le câble, en mètres.
const BUSE = [.056, .012, -.012];
function lanceur(M) {
  const K = new Kit(M), x = 56, y = 12;
  K.box(M.noirci, [x - 11, x + 11], [y - 13, y + 13], [-168, -62], 3); K.box(M.anodise, [x - 13, x - 5], [y - 9, y + 9], [-160, -70], 1.5); K.cyl(M.acier, 15, x - 9, x + 13, { y, f: -146, axis: 'x', seg: 24 }); K.cyl(M.noirci, 6, x + 13, x + 15, { y, f: -146, axis: 'x', seg: 16 }); // corps, moulinet
  K.tube(M.noirci, 8.5, 5.4, -64, -6, { x, y, seg: 20 }); K.tube(M.anodise, 10.5, 8, -34, -20, { x, y, seg: 20 }); K.tube(M.acier, 8.9, 6, -9, -5, { x, y, seg: 20 }); K.cyl(M.trou, 5.3, -60, -14, { x, y, seg: 12 }); for (const f of [-160, -72]) for (const s of [-1, 1]) K.screw(x + 11, y + s * 8.5, f, 'x', 1, 2);
  for (const f of [-154, -86]) K.lathe(M.sangle, [[45, f - 7], [47, f - 6], [47, f + 6], [45, f + 7]], { seg: 28 }); return K.build('lanceur', '');
}

/** La grenade lancée a ses propres matériaux : partagés avec l'arme en main, ils changeraient de lampes, donc de programme, deux fois par image. */
const copies = new Map(), copie = m => { let c = copies.get(m); if (!c) { const u = m.userData; m.userData = {}; c = m.clone(); m.userData = u; c.userData = u; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; copies.set(m, c); } return c; };
function bille(g) { g.traverse(o => { o.layers.set(0); if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(copie) : copie(o.material); }); g.visible = false; g.name = 'grenade-lancee'; return g; }

export function createViewmodel(ctx, player, weapons) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 16 / 9, .012, 12), root = new THREE.Group(), rig = new THREE.Group(); scene.add(root); root.add(rig);
  const sun = new THREE.DirectionalLight(0xffffff, 0), sky = new THREE.HemisphereLight(0xbfd2de, 0x4a453d, 0), flash = new THREE.PointLight(0xffb066, 0, 3, 2), lampes = [0, 1].map(() => { const l = new THREE.DirectionalLight(0xffffff, 0); l.userData.d = new THREE.Vector3(0, 1, 0); scene.add(l, l.target); return l; }); scene.add(sun, sun.target, sky); root.add(flash);
  sun.castShadow = (ctx.settings?.quality ?? 'high') !== 'low'; Object.assign(sun.shadow.camera, { left: -.62, right: .62, top: .62, bottom: -.62, near: .1, far: 5 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0008; sun.shadow.normalBias = .0006; sun.shadow.radius = 2; sun.shadow.camera.layers.enable(5); // couche des doublures d'ombre
  const mats = createMats(ctx), guns = createModels(mats); for (const k in guns) { guns[k].root.visible = false; rig.add(guns[k].root); const P = Object.values(guns[k].parts), seule = o => !P.includes(o); for (const p of P) if (p.isGroup) doublure(p, .0025, seule); doublure(guns[k].root, .0025, seule); }
  const gren = grenade(mats), billes = [0, 1].map(() => bille(grenade(mats))); gren.visible = false; ctx.scene?.add(...billes); /* rangées dans le monde, cachées : la répétition du chargement les dessine, et le premier lancer ne prépare plus rien */ let hands = null, cur = guns.carabine, curId = '', leftPose = null;
  const sillage = trainee(); root.add(sillage); // la traînée suit la lame, calculée sur sa courbe et non sur les images passées
  const armR = new THREE.Group(), armL = new THREE.Group(), left = new THREE.Group(), right = new THREE.Group(); root.add(armR, armL, left); rig.add(right); left.add(gren);

  // Réticule de la lunette
  const scopeMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uA: { value: 0 }, uAsp: { value: 1.7 }, uMask: { value: 0 }, uC: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 p; uniform float uAsp; void main(){ p = position.xy * vec2(uAsp, 1.); gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 p; uniform float uA, uMask; uniform vec4 uC; float ln(float d, float w){ float f = fwidth(d); return smoothstep(w + f, w, abs(d)); }
void main(){ float r = length(p), k = 0.; vec2 a = abs(p); float in_ = step(r, .86);
 k = max(k, ln(p.y, .0011) * step(.035, a.x) * step(a.x, .34)); k = max(k, ln(p.x, .0011) * step(.035, a.y) * step(a.y, .34)); k = max(k, ln(p.y, .0048) * step(.34, a.x)); k = max(k, ln(p.x, .0048) * step(.34, a.y) * step(p.y, .0)); k = max(k, ln(p.x, .0011) * step(.34, p.y));
 float g = floor(a.x / .06 + .5); k = max(k, ln(a.x - g * .06, .001) * step(.5, g) * step(g, 5.5) * step(a.y, mod(g, 2.) < .5 ? .017 : .009)); g = floor(-p.y / .06 + .5); k = max(k, ln(-p.y - g * .06, .001) * step(.5, g) * step(g, 5.5) * step(a.x, mod(g, 2.) < .5 ? .026 : .014));
 k = max(k, smoothstep(.0045, .003, r)); k = max(k, ln(r - .80, .0012) * .5); float an = atan(p.y, p.x) / 6.28318 + .5; float seg = floor(uC.x + .5); float bar = ln(r - .77, .006) * step(.545, 1. - an) * 0.;
 for (int i = 0; i < 4; i++) { vec2 q = p - vec2(-.045 + float(i) * .03, -.60); float b = step(abs(q.x), .011) * step(abs(q.y), .004); k = max(k, b * (float(i) < seg ? .9 : .22)); }
 vec3 col = mix(vec3(.01), vec3(1., .72, .36), smoothstep(.0055, .0045, r) + step(p.y, -.55) * step(-.65, p.y) * step(a.x, .08)); float shade = smoothstep(.62, .86, r) * .55; float m = uMask * smoothstep(.858, .872, r); float al = max(max(k * in_, shade * in_), m); gl_FragColor = vec4(col * k * in_, al * uA); }` });
  const scope = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), scopeMat); scope.frustumCulled = false; scope.renderOrder = 20; scope.visible = false; scene.add(scope);

  // Ressorts
  const S = { sx: new Spring(150, 17), sy: new Spring(150, 17), kz: new Spring(560, 27), kp: new Spring(430, 21), kr: new Spring(330, 17), ky: new Spring(380, 20), cp: new Spring(480, 21), cr: new Spring(300, 15), cz: new Spring(420, 24), dip: new Spring(170, 18), lx: new Spring(110, 16), ly: new Spring(120, 17), lz: new Spring(110, 17), gz: new Spring(260, 15) };
  let sprint = 0, crouch = 0, wall = 0, air = 0, mant = 0, dead = 0, boltT = 9, trig = 0, flashT = 9, occl = 1, occlTo = 1, sunK = 1, sunTo = 1, probe = 0, clockT = 0, lastV = V(0, 0, 0), shown = true, slashHand = false, rail_heat = 0, side = 1, chaud = 0, fumT = 0, grab = 0, insp = -1, souffle = 0, wallG = 0, chuteY = 0, camT = 0, camR = 0, stV = '', poseV = '', montreV = false, swT = 0;
  const Ra = new Raccord(), Rm = new Raccord(), sortie = { id: '', t: 0, p: V(0, 0, 0), q: new THREE.Quaternion(), hp: V(0, 0, 0), hq: new THREE.Quaternion(), pose: '' }, un = V(1, 1, 1), m5 = new THREE.Matrix4(), bp = V(0, 0, 0), bq = new THREE.Quaternion();
  const tir = { on: false, id: '', dir: V(0, 0, -1), end: V(0, 0, 0) }, camK = new THREE.Quaternion(), camE = new THREE.Euler();
  const pos = V(0, 0, 0), eul = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), t1 = V(0, 0, 0), t2 = V(0, 0, 0), t3 = V(0, 0, 0), up = V(0, 1, 0), m4 = new THREE.Matrix4(), A = new Float32Array(6), A2 = new Float32Array(6), mp = V(0, 0, 0), mq = new THREE.Quaternion(), ga = { p: V(0, 0, 0), q: new THREE.Quaternion() }, gb = { p: V(0, 0, 0), q: new THREE.Quaternion() }, XA = V(1, 0, 0), YA = V(0, 1, 0), ZA = V(0, 0, 1), rayO = V(0, 0, 0), hitO = { point: V(0, 0, 0), normal: V(0, 0, 0), distance: 0 };
  const vm = {
    scene, camera, root, mats, visible: true, /** Au volant, sans arme sortie : rien à dessiner. */ cache: false, ready: null,
    /** Repli sans post-traitement : dessine l'arme par-dessus l'image courante, dans la cible courante. */
    render(renderer = ctx.renderer) { if (!vm.visible || vm.cache) return; const a = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = a; },
    update, fire, reset() { for (const k in S) S[k].zero(); sprint = crouch = wall = air = mant = grab = 0; boltT = flashT = 9; chaud = 0; insp = -1; wallG = chuteY = camT = camR = 0; stV = poseV = ''; Ra.zero(); Rm.zero(); range(); tir.on = false; lastV.set(0, 0, 0); },
    /** Inspecte l'arme en main ; tout tir, visée, course ou rechargement l'interrompt. */
    inspect() { if (weapons.state === 'idle' && weapons.ads < .05) insp = insp >= 0 ? -1 : 0; }, get inspecting() { return insp >= 0; },
    /** Point de la bouche dans le monde, corrigé de l'écart de champ entre les deux caméras. */
    muzzleWorld(out) { out.set(0, cur.muzzle[1] * .001, -cur.muzzle[2] * .001); return toWorld(out); },
    /** Sortie du lanceur de grappin, sous le poignet gauche, dans le monde. Rend null tant que les bras ne sont pas chargés. */
    grappleWorld(out) { if (curId === 'grappin') return vm.muzzleWorld(out); if (!hands || grab < .02) return null; armL.updateMatrix(); return versMonde(out.set(BUSE[0], BUSE[1], BUSE[2]).applyMatrix4(armL.matrix)); },
    ejectWorld(p, v) { p.set(cur.eject[0] * .001, cur.eject[1] * .001, -cur.eject[2] * .001); toWorld(p); v.set(2.5 + Math.random() * 1.1, 1.5 + Math.random() * .9, .3 + Math.random() * .6).applyQuaternion(player.quat); return p; },
    /** Compile d'avance les programmes de toutes les armes (à appeler sous l'écran de chargement, une fois scene.environment en place). */
    async warmup(renderer = ctx.renderer) { await vm.ready; light(1); const all = []; scene.traverse(o => { if (!o.visible) { all.push(o); o.visible = true; } }); try { await renderer.compileAsync(scene, camera); } finally { for (const o of all) o.visible = false; } },
    grenadeMesh() { const m = billes.find(m => !m.visible) ?? billes[0]; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.visible = true; if (!m.parent) ctx.scene?.add(m); return m; },
    setQuality(ql) { mats.fin(ql); sun.castShadow = ql !== 'low'; const s = ql === 'ultra' ? 2048 : 1024; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } },
  };
  ctx.events?.on('settings', () => vm.setQuality(ctx.settings?.quality)); vm.setQuality(ctx.settings?.quality);
  /** Finition des armes : origine, sable, givre, braise, minuit, or (skins.js). */
  let peau = ['origine', 'service'], auVolant = false; const revet = () => mats.finition(habille(peau[0], auVolant ? 'siege' : peau[1])); /* au volant, le corps entier se voit : sa manche est bleu nuit, la main qui tire porte la même */
  vm.setSkin = (id, tenue) => { peau = [id, tenue]; revet(); }; ctx.events?.on('skin', e => vm.setSkin(e.id, e.tenue));
  vm.ready = Promise.all([mats.ready, createHands(ctx, mats).then(h => { hands = h; for (const k of ['grip', 'fist']) { h[k].visible = false; right.add(h[k]); } for (const k of POSES_G) { h[k].visible = false; h[k].name = k; left.add(h[k]); } for (const k of ['grip', 'fist', ...POSES_G]) { const ix = h[k].userData.index, seule = o => o !== ix; if (ix) doublure(ix, .005); doublure(h[k], .005, seule); } doublure(h.armR, .009); doublure(h.armL, .009); armR.add(h.armR); armL.add(h.armL); armL.add(lanceur(mats)); curId = ''; })]);
  if (typeof window !== 'undefined') window.addEventListener('keydown', e => { if (e.code !== 'KeyI' || e.repeat || !player.input?.locked || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '')) return; for (const v of Object.values(ctx.settings?.keys ?? {})) if ([].concat(v).includes('KeyI')) return; vm.inspect(); }); // touche I, sauf si le joueur l'a donnée à autre chose
  function toWorld(p) { rig.updateMatrix(); return versMonde(p.applyMatrix4(rig.matrix)); }
  function versMonde(p) { const c = ctx.camera, k = Math.tan((c?.fov ?? 60) * D / 2) / Math.tan(camera.fov * D / 2); p.x *= k; p.y *= k; return p.applyQuaternion(c ? c.quaternion : player.quat).add(c ? c.position : player.eye); }

  /**
   * Coup de feu : l'arme est déjà au recul sur l'image du clic (position, pas vitesse), elle finit sa course sur la suivante puis revient en dépassant un peu.
   * lat : côté de cette balle dans le dessin du recul, pour que tout parte dans le même sens.
   */
  function fire(id, dir, end, lat = 0) {
    const P = POSE[id], k = P.kick, a = 1 - weapons.ads * (id === 'rail' ? .3 : .42), ap = 1 - weapons.ads * .74, r = .86 + Math.random() * .28, sh = Math.min(1.5, ctx.settings?.shake ?? 1); side = lat > .1 ? 1 : lat < -.1 ? -1 : -side;
    S.kz.x = Math.min(k[0] * 1.7, S.kz.x * .5 + k[0] * a * r); S.kz.v = k[0] * 9 * a; S.kp.x = Math.min(k[1] * 1.6, Math.max(0, S.kp.x) * .5 + k[1] * ap * r * .75); S.kp.v = k[1] * 16 * ap * r; S.kr.x += k[2] * side * a * r * .6; S.kr.v = k[2] * side * 12 * a; S.ky.x += k[2] * -side * .28 * a; S.ky.v = 0;
    const c = P.cam, ca = (1 - weapons.ads * .35) * sh; S.cp.x = c[0] * ca * .7; S.cp.v = c[0] * ca * 10; S.cr.x = Math.max(-c[1] * 1.6, Math.min(c[1] * 1.6, S.cr.x + c[1] * -side * ca)); S.cz.x = c[2] * ca; S.cz.v = 0;
    boltT = 0; flashT = 0; trig = 1; sprint *= .25; chaud = Math.min(1, chaud + (id === 'rail' ? 1 : id === 'pistolet' ? .22 : .13)); if (id === 'rail') rail_heat = 1; if (dir) { tir.on = true; tir.id = id; tir.dir.copy(dir); tir.end.copy(end); }
  }
  /** Flamme, traçante et douille : lancées une fois l'arme et la caméra à leur place de cette image. */
  const fx = { vel: player.vel, mine: true, ads: 0 };
  function coup() {
    tir.on = false; fx.ads = weapons.ads; const X = ctx.vfx; if (!X) return; vm.muzzleWorld(t1); X.muzzle?.(t1, tir.dir, tir.id, fx); X.tracer?.(t1, tir.end, tir.id);
    if (tir.id !== 'rail') { vm.ejectWorld(t1, t2); t2.add(player.vel); X.shell?.(t1, t2, tir.id); }
  }

  /** Pose clé -> o (x y z, degrés). doux : départ et arrivée posés à chaque clé ; sinon courbe continue (Catmull-Rom, sans à-coup). */
  const tq = new THREE.Quaternion(), te = new THREE.Euler(0, 0, 0, 'YXZ');
  function track(K, t, o = A, doux = false) {
    let i = 0; const n = K.length; while (i < n - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h, 0, 1), p = K[i - 1] ?? a, q = K[i + 2] ?? b;
    if (doux) { const e = u * u * (3 - 2 * u); for (let j = 0; j < 6; j++) o[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * e; if (a[7]) angles(tq.slerpQuaternions(a[7], b[7], e), o); return; }
    const u2 = u * u, u3 = u2 * u, ha = 2 * u3 - 3 * u2 + 1, hb = 3 * u2 - 2 * u3, ma = u3 - 2 * u2 + u, mb = u3 - u2, da = b[0] - p[0] || 1, db = q[0] - a[0] || 1;
    for (let j = 1; j < 7; j++) o[j - 1] = a[j] * ha + b[j] * hb + (i ? (b[j] - p[j]) / da : 0) * h * ma + (i < n - 2 ? (q[j] - a[j]) / db : 0) * h * mb;
    if (a[7]) { for (const c of 'xyzw') tq[c] = a[7][c] * ha + b[7][c] * hb + (i ? (b[7][c] - p[7][c]) / da : 0) * h * ma + (i < n - 2 ? (q[7][c] - a[7][c]) / db : 0) * h * mb; angles(tq.normalize(), o); }
  }
  const angles = (q, o) => { te.setFromQuaternion(q); o[3] = te.x / D; o[4] = te.y / D; o[5] = te.z / D; }
  const e2 = u => u * u * (3 - 2 * u);
  const mix = (o, k) => { for (let j = 0; j < 6; j++) A[j] += (o[j] - A[j]) * k; };

  function update(dt, rdt) {
    if (auVolant !== !!player.vehicle) { auVolant = !auVolant; revet(); }
    const id = weapons.state === 'melee' ? 'lame' : weapons.id, P = POSE[id], st = weapons.state, k = clamp(weapons.t / weapons.dur, 0, 1), ads = sm(0, 1, weapons.ads); clockT += dt;
    if (id !== curId) { range(); if (st === 'melee' && weapons.quick && hands && !Ra.neuf && guns[curId]?.hold) { sortie.id = curId; sortie.t = 0; sortie.p.copy(rig.position); sortie.q.copy(rig.quaternion); sortie.pose = poseV; m4.compose(left.position, left.quaternion, un).premultiply(rig.matrix.clone().invert()).decompose(sortie.hp, sortie.hq, t1); } Ra.zero(); curId = id; for (const g in guns) guns[g].root.visible = g === id; cur = guns[id]; if (hands) { hands.grip.visible = id !== 'lame'; hands.fist.visible = id === 'lame'; } }
    // --- états continus
    const sp = player.state === 'sprint' && st !== 'reload' && st !== 'throw' && weapons.sinceShot > .35 && weapons.ads < .1; sprint = damp(sprint, sp ? 1 : 0, sp ? 8 : weapons.sinceShot < .4 ? 34 : 16, dt); crouch = damp(crouch, player.crouched ? 1 : 0, 10, dt); wall = damp(wall, player.wallSide, 9, dt); air = damp(air, player.body.grounded ? 0 : 1, 9, dt); mant = damp(mant, player.mantleK > 0 ? 1 : 0, player.mantleK > 0 ? 22 : 10, dt); trig = damp(trig, 0, 16, dt); dead = player.alive ? 0 : damp(dead, 1, 5, dt); const free = 1 - ads;
    const coupe = st !== stV || st === 'melee' && weapons.t < swT; stV = st; swT = weapons.t; chuteY = damp(chuteY, player.body.grounded ? 0 : player.vel.y, 16, dt);
    // --- pose de base
    if (st === 'melee') { track(SWINGS[weapons.swing], weapons.t); if (weapons.quick) { const e = sm(.29, .40, weapons.t); A[0] += e * .06; A[1] -= e * .44; A[2] += e * .06; } } /* coup donné arme en main : la lame repart sous l'image avant que l'arme revienne */ else for (let j = 0; j < 6; j++) A[j] = P.hip[j];
    if (insp >= 0) { insp += dt; const I = id === 'lame' ? INSPECTE.lame : INSPECTE.arme; if (st !== 'idle' || weapons.ads > 0 || weapons.sinceShot < .1 || sp || player.slideK > .2 || insp >= I.at(-1)[0]) insp = -1; else { track(I, insp, A2, true); if (id === 'lame') { A[3] = A[4] = A[5] = 0; } for (let j = 0; j < 6; j++) A[j] += A2[j]; } }
    const libre = st === 'melee' ? 0 : 1; mix(P.sprint, sprint * libre); const gl = player.slideK * free * libre, fr = Math.sin(clockT * 47) * Math.sin(clockT * 31) * gl; // glissade : arme ramenée, couchée, qui vibre
    A[0] -= gl * .035; A[1] += gl * .022 + fr * .0016; A[2] += gl * .035; A[3] += gl * 5 + fr * .35; A[4] += gl * 9; A[5] -= gl * 19 + fr * .5;
    const wa = Math.abs(wall) * free * libre; A[5] += wall * -13 * free * libre; A[0] += (wall > 0 ? -.045 : .015) * wa; A[1] += wa * .012; A[4] += (wall > 0 ? 12 : 3) * wa; A[3] += 3 * wa;
    A[1] -= crouch * .006 * free; A[0] -= crouch * .012 * free * (1 - gl); A[5] -= crouch * 5 * free * (1 - gl); A[3] += air * clamp(-chuteY * .5, -4, 7) * free; A[1] += air * clamp(-chuteY * .0022, -.02, .024) * free; A[1] -= mant * .22; A[3] -= mant * 34; A[5] += mant * 18;
    if (ads > 0) { // axe de visée exactement sur l'axe de la caméra
      const o = [0, -cur.sight[0] * .001, -P.ads + cur.sight[1] * .001, 0, 0, 0]; mix(o, ads); A[1] -= Math.sin(ads * Math.PI) * .012; A[5] -= Math.sin(ads * Math.PI) * 4; }
    if (st === 'equip') { const plein = weapons.dur === weapons.spec.equip, e = (1 - sm(plein ? 0 : -.12, plein ? .62 : .38, k)) * (plein ? 1 : .96), b = Math.sin(clamp((k - .42) / .58, 0, 1) * Math.PI); A[0] += e * .06; A[1] -= e * .20 - b * .010; A[2] += e * .04; A[3] -= e * 46 - b * 3.5; A[4] += e * 26; A[5] += e * 44 - b * 5; } // sort de la hanche droite, dépasse un peu, se pose
    else if (st === 'holster') { const e = sm(0, 1, k); A[1] -= e * .26; A[3] -= e * 42; A[5] += e * 14; } // et y redescend quand on en change
    A[1] -= dead * .45; A[3] -= dead * 40; A[5] += dead * 50;
    // --- rechargement et lancer
    const em = weapons.reloadEmptyRun, pis = id === 'pistolet'; let magU = 0, magOut = false, chute = -1, bolt = 0, leve = 0, gt = 0, gr = 0; // gt, gr : le regard accompagne le geste (tangage, roulis, degrés)
    if (st === 'melee') { const t = weapons.t, e = -.35 * sm(0, .06, t) + 1.35 * sm(.07, .17, t) - sm(.2, .42, t); gr = e * (weapons.swing ? -1.3 : 1.3); gt = weapons.swing ? e * .25 : -e * .7; } else if (st === 'throw') { gt = .5 * sm(0, .3, k) - 1.2 * sm(.38, .52, k) + .7 * sm(.55, 1, k); gr = -.5 * sm(.05, .3, k) + 1.1 * sm(.38, .52, k) - .6 * sm(.55, 1, k); } else if (st === 'equip') gr = -.35 * Math.sin(k * Math.PI);
    if (st === 'reload') {
      const inT = em ? .56 : .70, outT = em ? .20 : .26, tilt = sm(0, .15, k) * (1 - sm(em ? .86 : .82, 1, k)), late = em ? sm(.60, .72, k) * (1 - sm(.84, .96, k)) : 0, bas = sm(outT, outT + .12, k) * (1 - sm(inT - .16, inT - .04, k));
      A[0] += tilt * (pis ? -.02 : -.062); A[1] += tilt * (pis ? .108 : .088) - bas * .008; A[2] += tilt * (pis ? -.01 : .01); A[3] += tilt * (pis ? 20 : 15) + bas * 2.5; A[4] += tilt * (pis ? 12 : 9); A[5] += tilt * (pis ? -26 : -30) - bas * 4; // puits de chargeur présenté à la main gauche
      if (late) { if (pis) { A[3] -= late * 14; A[4] += late * 4; A[5] += late * 20; A[1] -= late * .045; } else if (id === 'carabine') { A[4] -= late * 9; A[5] += late * 6; } else { A[3] -= late * 4; A[4] -= late * 6; A[5] += late * 6; } }
      const jolt = (t, a) => { const u = (k - t) * weapons.dur; return u > 0 ? Math.exp(-u * 17) * Math.sin(u * 46) * a : 0; }; A[1] += jolt(inT, .020) - Math.abs(jolt(outT, .006)); A[3] += jolt(inT, 4) + jolt(em ? .8 : 9, 3.2); A[2] += jolt(em ? .8 : 9, -.012); A[5] += jolt(outT, em ? 9 : 3); if (!em) { A[1] += jolt(.785, .010); A[3] += jolt(.785, 1.8); } gr = tilt * .45 + jolt(outT, .22); gt = -tilt * .3 + jolt(inT, .75) + jolt(em ? .8 : .785, .4);
      const put = sm(inT - .19, inT - .055, k) * .74 + .26 * clamp((k - inT + .055) / .055, 0, 1) ** 2; // présenté au puits, puis claqué
      if (k > inT) magU = 0; else if (k > inT - .19) magU = 1 - put; else if (em) { chute = (k - outT) * weapons.dur; magU = chute > 0 ? 1 : 0; magOut = chute > .30; } else { magU = sm(outT - .035, outT + .11, k); magOut = k > outT + .11; }
      if (em) bolt = k < .80 ? 1 : 1 - sm(.80, .822, k); if (em && id === 'rail') leve = sm(.67, .76, k) - sm(.80, .83, k);
    } else if (boltT < 9) { boltT += dt; const c = id === 'rail' ? 0 : boltT < .030 ? 1 : 1 - sm(.030, pis ? .085 : .068, boltT); bolt = c; if (weapons.current?.ammo === 0 && id !== 'rail') bolt = Math.max(bolt, .92); }
    if (st === 'equip' && id !== 'rail') bolt = Math.max(bolt, (sm(.50, .66, k) - sm(.74, .80, k)) * .55); // contrôle de chambre à la sortie
    if (insp > .9 && insp < 1.6 && pis) bolt = Math.max(bolt, (sm(1.02, 1.2, insp) - sm(1.42, 1.47, insp)) * .8);
    if (st === 'throw') { const w = sm(0, .3, k) * (1 - sm(.72, 1, k)), f = sm(.36, .5, k) * (1 - sm(.55, .9, k)); A[0] += w * .055; A[1] -= w * .055; A[5] += w * 24; A[4] -= w * 12 + f * 7; A[2] += w * .03; }

    // --- ressorts : inertie du regard, accélération, chocs
    const lv = player.lookVel, inr = (1 - ads * .82); S.sx.step(rdt, clamp(lv.x * .010, -.09, .09)); S.sy.step(rdt, clamp(lv.y * .010, -.07, .07));
    const c = Math.cos(player.yaw), s = Math.sin(player.yaw), v = player.vel; if (dt > 0) { t1.subVectors(v, lastV); lastV.copy(v); if (t1.lengthSq() < 400) { S.lx.v -= (t1.x * c - t1.z * s) * .042; S.lz.v -= (t1.x * s + t1.z * c) * .034; S.ly.v -= clamp(t1.y, -14, 14) * .05; } }
    S.lx.step(rdt); S.ly.step(rdt); S.lz.step(rdt); const frais = flashT === 0; if (!frais) { S.kz.step(dt); S.kp.step(dt); S.kr.step(dt); S.ky.step(dt); S.cp.step(dt); S.cr.step(dt); S.cz.step(dt); } const lx_ = clamp(S.lx.x, -.05, .05), ly_ = clamp(S.ly.x, -.07, .06), lz_ = clamp(S.lz.x, -.05, .05);
    const B = player.bob, ba = B.a * (1 - ads * .88) * (1 + sprint * .7), sB = Math.sin(B.t), cB = Math.cos(B.t), pas = Math.exp(-Math.abs(sB) * 3.2), bx = sB * .0105 * ba, by = (Math.abs(sB) * .011 - .0055 - pas * .004) * ba, calme = 1 - Math.min(1, B.a), sf = 1 + (1 - player.health / 100) * .8; souffle += rdt * 1.35 * sf; const br = (Math.sin(souffle) + Math.sin(souffle * .47 + 1.3) * .45) * calme * (1 - ads * .85), der = Math.sin(souffle * .37 + .6) * calme * (1 - ads * .9), cr = sprint * ba * .55; // la main pèse à chaque appui, dérive au repos ; cr : balancier de course
    pos.set(A[0] + bx + cr * sB * .014 + der * .0016 - S.sx.x * .55 * inr + lx_ * inr, A[1] + by - cr * Math.abs(cB) * .010 + br * .0021 + S.sy.x * -.4 * inr + ly_ * inr, A[2] + S.kz.x + lz_ * inr + cr * Math.sin(B.t * 2 + .6) * .008);
    eul.set((A[3] + S.kp.x + (Math.cos(B.t * 2 + .5) * .7 - pas * .5) * ba + cr * Math.sin(B.t * 2) * 2.2 + br * .38) * D - S.sy.x * .85 * inr + ly_ * .7 * inr, (A[4] + S.ky.x + Math.sin(B.t - .35) * 1.1 * ba + cr * Math.sin(B.t - .3) * 3.4 + der * .5) * D - S.sx.x * 1.05 * inr, (A[5] + S.kr.x + Math.sin(B.t - .5) * 1.7 * ba + cr * cB * 2.6 + der * .8) * D + S.sx.x * .9 * inr - lx_ * 1.6 * inr);
    if (ads > .001 && cur.sight[0]) { q.setFromEuler(eul); t1.set(0, cur.sight[0] * .001, -cur.sight[1] * .001).applyQuaternion(q); t2.set(0, cur.sight[0] * .001, -cur.sight[1] * .001); pos.x += (t2.x - t1.x) * ads; pos.y += (t2.y - t1.y) * ads; } // le recul pivote autour du viseur : le réticule reste centré
    rig.position.copy(pos); rig.quaternion.setFromEuler(eul);
    { // raccord sur la pose voulue seule : le recul et l'inertie restent francs
      if (Ra.neuf && st === 'melee' && weapons.quick) { Ra.x.set(.09, -.34, .10); Ra.r.set(-.5, 0, 0); } // la lame jaillit de la hanche
      bp.set(A[0], A[1], A[2]); t1.copy(bp); bq.setFromEuler(te.set(A[3] * D, A[4] * D, A[5] * D)); q2.copy(bq); Ra.passe(bp, bq, dt, coupe || insp >= 0 !== inspV, st === 'melee' || weapons.sinceShot < .15 ? 46 : 20, free); inspV = insp >= 0; rig.position.add(bp.sub(t1)); rig.quaternion.premultiply(bq.multiply(q2.invert())); }
    rig.updateMatrix();
    if (sortie.id) { // l'arme quittée pour la lame descend à gauche, tenue par la main gauche
      sortie.t += dt; const u = sortie.t / .15; if (u >= 1) range(); else { const o = guns[sortie.id].root; o.visible = true; t1.copy(sortie.p); t1.x -= u * .16; t1.y -= u * u * .36 + u * .05; t1.z += u * .03; q2.copy(sortie.q).premultiply(bq.setFromEuler(te.set(-.5 * u, .35 * u, .5 * u))); m5.compose(t1, q2, un); m4.copy(rig.matrix).invert().multiply(m5).decompose(o.position, o.quaternion, t2); } }

    // --- pièces mobiles
    const g = cur.parts; if (g.culasse) g.culasse.position.z = bolt * (cur.boltTravel ?? 0); if (g.moulinet) { const G = player.grapple; g.crochet.visible = !G.busy; g.moulinet.rotation.x += dt * (G.state === 'fire' ? 60 : G.state === 'pull' ? -26 : G.state === 'miss' ? -40 : 0); S.kp.v += G.on ? Math.sin(clockT * 60) * .5 : 0; } if (g.levier) g.levier.position.z = 0; if (g.detente) g.detente.rotation.x = -trig * .22; if (hands) hands.grip.userData.index.rotation.y = -trig * .10;
    if (id === 'rail') { g.culasse.position.z = leve * cur.boltTravel; const ch = Math.min(1, rail_heat * 1.5); g.capot.rotation.x = Math.max(sm(.05, .5, ch) * .46, insp > .3 && insp < 3.2 ? (sm(1.5, 1.75, insp) - sm(2.5, 2.8, insp)) * .5 : 0, st === 'reload' ? (sm(.05, .14, k) - sm(.74, .80, k)) * .42 : 0); }
    if (g.chien) g.chien.rotation.x = bolt * .62 + trig * .1; const mag = g.chargeur; if (mag) { chargeur(magU); if (chute > 0) { mp.copy(cur.magHome); mp.y -= .5 * chute + 5.2 * chute * chute; mp.z += (pis ? .12 : .02) * chute; mp.x -= chute * .06; mq.setFromAxisAngle(XA, (id === 'carabine' ? .06 : 0) + chute * 2.4); } mag.position.copy(mp); mag.quaternion.copy(mq); mag.visible = !magOut; }

    // --- main gauche : cible en repère arme, puis bras
    if (hands) {
      const two = !!cur.hold, thr = st === 'throw', volant = !!player.vehicle; /* au volant on tire d'une main : la gauche est au guidon, c'est celle du corps (vehicles/conduite.js) ; elle ne vient ici que pour recharger ou lancer */ let pose = cur.hold?.pose ?? 'ouverte', poids = 0; gren.visible = thr && !weapons.threw && k > .085; wallG = damp(wallG, player.wallSide < 0 && st !== 'reload' && !thr && ads < .3 ? 1 : 0, player.wallSide < 0 ? 13 : 9, dt); let show = two && (!volant || st === 'reload') || thr || wallG > .05 && !volant;
      const G = player.grapple, jet = !!G?.busy && !thr && id !== 'grappin'; if (jet && grab < .02) S.gz.x = 0; grab = damp(grab, jet ? 1 : 0, jet ? 30 : 11, dt); if (thr || grab < .004) grab = 0; if (jet && G.age < dt * 1.5) S.gz.v = 3.2; else if (jet && G.state === 'pull' && !accroche) S.gz.v = -2.6; accroche = jet && G.state === 'pull'; S.gz.step(dt);
      if (thr) { track(LANCER, k, A2); left.position.set(A2[0], A2[1], A2[2]); eul.set(A2[3] * D, A2[4] * D, A2[5] * D); left.quaternion.setFromEuler(eul); pose = weapons.threw ? 'ouverte' : 'fistL'; if (weapons.threw) { t3.set(-.013 + .022, 0, .036).applyQuaternion(left.quaternion); left.position.add(t3); } }
      else if (two) {
        if (st === 'reload') { const G = GESTES[em ? id : 'plein']; let i = 0; while (i < G.length - 2 && k >= G[i + 1][0]) i++; const a = G[i], b = G[i + 1], u = sm(a[0], b[0], k); pose = a[2] || cur.hold.pose; prise(a[1], pose, ga, k); prise(b[1], pose, gb, k); t1.lerpVectors(ga.p, gb.p, u); q2.slerpQuaternions(ga.q, gb.q, u); if (a[1] !== b[1]) { const d = ga.p.distanceTo(gb.p), e = Math.sin(u * Math.PI) * Math.min(.05, d * .22); t1.x -= e; t1.y -= e * .3; } }
        else if (insp > .72 && insp < 1.78 && pis) { const u = sm(.72, 1, insp) - sm(1.5, 1.78, insp); pose = u > .3 ? 'pince' : 'ouverte'; prise('hold', pose, ga, k); prise('culasse', pose, gb, k); t1.lerpVectors(ga.p, gb.p, u); q2.slerpQuaternions(ga.q, gb.q, u); t1.y += Math.sin(u * Math.PI) * .02; }
        else prise('hold', pose, ga, k), t1.copy(ga.p), q2.copy(ga.q);
        t1.applyMatrix4(rig.matrix); left.position.copy(t1); left.quaternion.copy(rig.quaternion).multiply(q2); if (sprint > .01 && pis) { left.position.x -= sprint * (.11 + sB * .03 * B.a); left.position.y -= sprint * (.17 - cB * .02 * B.a); if (sprint > .3) pose = 'fistL'; }
        poids = st === 'equip' ? 1 - sm(.30, .86, k) : st === 'holster' ? sm(.1, 1, k) : volant && st === 'reload' ? 1 - sm(0, .16, k) + sm(.86, 1, k) : 0; if (poids > 0) { t3.set(-.20, -.46, -.22); left.position.lerp(t3, poids); eul.set(-.5, 0, .3); left.quaternion.slerp(q.setFromEuler(eul), poids); if (poids > .12) pose = 'ouverte'; } // la main gauche arrive après l'arme
        if (mant > .01) { left.position.add(t3.set(-.10, .16, -.16).multiplyScalar(mant)); if (mant > .4) pose = 'ouverte'; }
      } else left.position.set(-.26, -.48, -.24), left.quaternion.identity();
      if (wallG > .01 && !thr) { t3.set(-.345, -.055 + by * 1.5, -.40 + Math.sin(B.t * 2) * .018); left.position.lerp(t3, wallG); eul.set(.95, .25, 1.55); left.quaternion.slerp(q.setFromEuler(eul), wallG); if (wallG > .2) pose = 'ouverte'; } // paume qui court sur le mur
      if (grab > 0) { // main gauche tendue vers l'accroche : le bras part comme un coup de poing, puis encaisse la traction
        t2.subVectors(G.anchor, player.eye).applyQuaternion(q2.copy(root.quaternion).invert()).normalize(); t2.z = Math.min(t2.z, -.55); t2.x = clamp(t2.x, -.62, .34); t2.y = clamp(t2.y, -.3, .62); t2.normalize(); const e = grab * (two ? 1 : grab), bend = S.gz.x + G.tension * .05;
        t1.set(-.165, -.105, -.07).addScaledVector(t2, .40 - bend * .5); t1.y += bend * .25; if (G.tension > 0) { t1.x += Math.sin(clockT * 47) * .0011 * G.tension; t1.y += Math.sin(clockT * 61) * .0011 * G.tension; }
        q2.setFromUnitVectors(FACE, t2); q2.multiply(camK.setFromAxisAngle(ZA, -.95)); if (two) { left.position.lerp(t1, e); left.quaternion.slerp(q2, e); } else { left.position.copy(t1); left.position.y -= (1 - e) * .32; left.position.z += (1 - e) * .1; left.quaternion.copy(q2); show = true; } if (grab > .3 || !two) pose = 'fistL';
      }
      if (sortie.id && !(grab > 0)) { show = true; pose = sortie.pose || 'ouverte'; left.position.copy(sortie.hp).applyMatrix4(m5); left.quaternion.setFromRotationMatrix(m5).multiply(sortie.hq); }
      { // raccord de la main, au creux de la paume : quitter l'arme, la reprendre, changer de prise
        const c = coupe || pose !== poseV || (insp >= 0) !== inspM; inspM = insp >= 0; if (!show || !montreV) Rm.zero(); poseV = pose; montreV = show; if (show) { t2.fromArray(PAUME[pose]).multiplyScalar(.001); t2.z *= -1; t1.copy(t2).applyQuaternion(left.quaternion).add(left.position); q2.copy(left.quaternion); Rm.passe(t1, q2, dt, c, thr ? 58 : st === 'melee' ? 30 : st === 'idle' ? 24 : 22); left.quaternion.copy(q2); left.position.copy(t1).sub(t2.applyQuaternion(q2)); } }
      for (const n of POSES_G) hands[n].visible = show && n === pose; const lh = hands[pose]; armL.visible = show;
      left.updateMatrix(); const cb = st === 'reload' && em ? sm(.56, .66, k) * (1 - sm(.88, .97, k)) : 0; arm(armL, lh.userData.wrist, left.matrix, -.30 - cb * .02, -.40 - cb * .30, .10 - cb * .12, lh.userData.back, left.quaternion, lh.userData.axis); const rh = id === 'lame' ? hands.fist : hands.grip; arm(armR, rh.userData.wrist, rig.matrix, .30, -.38, .16, rh.userData.back, rig.quaternion, rh.userData.axis); if (show && hands.armL.userData.screen) bracelet(hands.armL.userData.screen);
    }

    // --- lunette, caméra, lumière
    const sc = weapons.scope; scope.visible = sc > .02; scopeMat.uniforms.uA.value = sm(.25, .9, sc); scopeMat.uniforms.uMask.value = ctx.post ? 0 : 1; if (scope.visible) { scopeMat.uniforms.uAsp.value = camera.aspect; scopeMat.uniforms.uC.value.x = weapons.current?.ammo ?? 0; } rig.visible = left.visible = armL.visible = armR.visible = sc < .45; if (sc < .45 && hands) armL.visible = montreV;
    { const sh = Math.min(1, ctx.settings?.shake ?? 1) * free * (player.vehicle || !player.alive ? 0 : 1); camT = damp(camT, gt * sh, 34, dt); camR = damp(camR, gr * sh, 34, dt); }
    const cam = ctx.camera; if (cam && camT * camT + camR * camR + S.cz.x * S.cz.x + S.cp.x * S.cp.x + S.cr.x * S.cr.x > 1e-8) { camE.set((S.cp.x + camT) * D, 0, (S.cr.x + camR) * D); cam.quaternion.multiply(camK.setFromEuler(camE)); t1.set(0, 0, S.cz.x).applyQuaternion(cam.quaternion); cam.position.add(t1); cam.updateMatrixWorld(); }
    if (cam) { root.quaternion.copy(cam.quaternion); camera.quaternion.copy(cam.quaternion); if (cam.aspect && Math.abs(camera.aspect - cam.aspect) > .001) { camera.aspect = cam.aspect; } const f = 50 - ads * (id === 'rail' ? 14 : 8); if (camera.fov !== f || camera.aspect !== cam.aspect) { camera.fov = f; camera.aspect = cam.aspect; camera.updateProjectionMatrix(); } }
    light(rdt); if (tir.on) coup(); const fl = id === 'pistolet' ? .55 : id === 'rail' ? 7 : 3.2, fd = id === 'rail' ? .11 : .045; flash.intensity = flashT < fd && id !== 'lame' ? fl * (1 - flashT / fd) * (ctx.settings?.flashes === false ? .4 : 1) : 0; if (flash.intensity) { flash.position.set(0, cur.muzzle[1] * .001 + .03, -cur.muzzle[2] * .001 - .03).applyMatrix4(rig.matrix); flash.color.setHex(id === 'rail' ? 0xcfe4ff : id === 'pistolet' ? 0xffd9b0 : 0xffa860); }
    flashT += dt; if (chaud > 0) { // le canon fume une seconde après la rafale
      chaud = Math.max(0, chaud - dt * (weapons.sinceShot > .12 ? .75 : .1)); fumT -= dt; if (fumT <= 0 && weapons.sinceShot > .07 && chaud > .05 && id !== 'lame' && st !== 'holster' && weapons.scope < .3) { fumT = .042; vm.muzzleWorld(t1); ctx.vfx?.wisp?.(t1, player.vel, chaud); } }
    rail_heat = damp(rail_heat, 0, 2.2, dt); mats.cuivre.emissive.setRGB(1, .28, .06); mats.cuivre.emissiveIntensity = id === 'rail' ? rail_heat * rail_heat * 1.1 : 0; sillage.visible = st === 'melee' && weapons.t > .055 && weapons.t < .30 && vm.visible; if (sillage.visible) ruban();
  }
  /** Chargeur le long de sa course, u : 0 verrouillé, 1 à la ceinture -> mp, mq (repère de l'arme). */
  function chargeur(u) { const g = cur.magHome, a = sm(0, .36, u), b = sm(.28, 1, u), p = id0() === 'pistolet'; mp.set(g.x - b * .10, g.y - a * .115 - b * .25, g.z + a * (p ? .026 : .004) + b * .10); mq.setFromAxisAngle(XA, (curId === 'carabine' ? .06 : 0) + b * .45); q.setFromAxisAngle(ZA, -b * .55); mq.premultiply(q); }
  const id0 = () => curId;
  /** Place de la main gauche dans le repère de l'arme : la paume garde sa place quand la pose change. */
  function prise(nom, pose, o, k) {
    const H = cur.hold, em = weapons.reloadEmptyRun, inT = em ? .56 : .70, outT = em ? .20 : .26; let ref = pose; o.q.identity();
    if (nom === 'hold') { o.p.set(H.at[0], H.at[1], -H.at[2]).multiplyScalar(.001); ref = H.pose; }
    else if (nom === 'mag') { const u = k < .001 ? 0 : k < inT - .19 ? (em ? 1 : sm(outT - .035, outT + .11, k)) : k < inT ? 1 - (sm(inT - .19, inT - .055, k) * .74 + .26 * clamp((k - inT + .055) / .055, 0, 1) ** 2) : 0; chargeur(u); const m = cur.magHold; t2.set(m[0], m[1] + 45, -m[2] - 24).multiplyScalar(.001).applyQuaternion(mq); o.p.copy(mp).add(t2); o.q.copy(mq); q.setFromAxisAngle(ZA, -.10); o.q.multiply(q); ref = 'fistL'; }
    else if (nom === 'tape' || nom === 'sous') { const m = cur.magBas, d = nom === 'sous' ? .055 : .018; o.p.copy(cur.magHome); o.p.x += .022 - d * .4; o.p.y += m[1] * .001 + .046 - d; o.p.z += -m[2] * .001 + .030 * -1; ref = 'ouverte'; }
    else if (nom === 'arret' || nom === 'arret0') { o.q.setFromAxisAngle(ZA, -1.0); q.setFromAxisAngle(XA, .55); o.q.premultiply(q); t2.fromArray(PAUME.ouverte).multiplyScalar(.001); t2.z *= -1; t2.applyQuaternion(o.q); o.p.set(nom === 'arret' ? -.044 : -.095, .006, -.042).sub(t2); ref = 'ouverte'; }
    else if (nom === 'levier') { o.p.set(-.052, .076, -.056 + cur.parts.culasse.position.z); o.q.setFromAxisAngle(YA, .55); q.setFromAxisAngle(ZA, .85); o.q.premultiply(q); ref = 'pince'; }
    else { const h = nom === 'haut', z = cur.parts.culasse.position.z; o.p.set(h ? -.055 : -.002, h ? .040 : .034, .022 + (h ? .055 : z)); o.q.setFromAxisAngle(ZA, h ? .9 : .62); ref = 'pince'; }
    if (ref !== pose) { const a = PAUME[ref], b = PAUME[pose]; t2.set(a[0] - b[0], a[1] - b[1], b[2] - a[2]).multiplyScalar(.001).applyQuaternion(o.q); o.p.add(t2); }
  }
  /** Ruban derrière la lame : vingt-quatre instants des 95 dernières millisecondes, relus sur la courbe du coup. */
  function ruban() {
    const P = sillage.geometry.attributes.position, C = sillage.geometry.attributes.color, n = P.count / 4, K = SWINGS[weapons.swing], fin = 1 - sm(.20, .30, weapons.t);
    for (let i = 0; i < n; i++) { const f = i / (n - 1), t = Math.max(.05, weapons.t - f * .095); track(K, t, A2); eul.set(A2[3] * D, A2[4] * D, A2[5] * D); q.setFromEuler(eul); const a = (1 - f) ** 1.6 * fin * sm(.05, .09, weapons.t); for (let e = 0; e < 4; e++) { const h = f * .4; t1.set(0, e === 0 ? .443 : e === 1 ? .438 - h * .006 : e === 2 ? .420 + h * .01 : .35 + h * .15, e < 2 ? -.004 : e === 2 ? -.008 : -.018).applyQuaternion(q); P.setXYZ(i * 4 + e, t1.x + A2[0], t1.y + A2[1], t1.z + A2[2]); const l = e === 1 ? a * .34 : e === 2 ? a * .055 : 0; C.setXYZ(i * 4 + e, l * .78, l * .92, l); } }
    P.needsUpdate = C.needsUpdate = true;
  }
  const FACE = V(0, 0, -1); let accroche = false, inspM = false;
  /** Un poignet plie de 45 degrés sans peine, à peine plus au-delà : le coude suit la main (t2 : direction voulue du coude, corrigée sur place). */
  const PLI = 45 * D; function plie(axe, hq) { t3.copy(axe).applyQuaternion(hq).negate(); const a = t3.angleTo(t2); if (a > PLI && a < 3.1) { const b = PLI + (a - PLI) * .3, s = Math.sin(a); t2.multiplyScalar(Math.sin(b) / s).addScaledVector(t3, Math.sin(a - b) / s).normalize(); } }
  /** Oriente l'avant-bras du poignet vers le coude (repère caméra), dos de la main vers le haut du bras. */
  function arm(g, wrist, mat, ex, ey, ez, back, hq, axe) { t1.copy(wrist).applyMatrix4(mat); g.position.copy(t1); t2.set(ex, ey, ez).sub(t1).normalize(); plie(axe, hq); t3.copy(back).applyQuaternion(hq); up.copy(t3).addScaledVector(t2, -t3.dot(t2)).normalize(); t3.crossVectors(up, t2); m4.makeBasis(t3, up, t2); g.quaternion.setFromRotationMatrix(m4); }

  function light(rdt) {
    reflets(rdt); const E = ctx.scene, w = ctx.env?.sun, ph = ctx.physics; if (E?.environment) { scene.environment = E.environment; scene.environmentRotation.copy(E.environmentRotation); }
    if (ph && ctx.camera && (probe -= rdt) <= 0) { // ciel visible et soleil masqué, dix fois par seconde
      probe = .1; let open = 0; for (let i = 0; i < 4; i++) { t1.set(i === 1 ? .7 : i === 2 ? -.5 : 0, 1, i === 3 ? .7 : i === 2 ? -.5 : 0).normalize(); if (!ph.raycast(player.eye, t1, 40, hitO)) open += .25; } occlTo = .56 + .44 * open; const sd = ctx.env?.sunDir; sunTo = sd && ph.raycast(player.eye, t1.copy(sd).normalize(), 300, hitO) ? 0 : 1; }
    occl = damp(occl, occlTo, 6, rdt); sunK = damp(sunK, sunTo, 12, rdt); scene.environmentIntensity = (E?.environmentIntensity ?? 1) * occl * 1.5; // l'arme est l'objet le plus regardé : ciel un peu renforcé, sans noyer le soleil
    if (w) { sun.color.copy(w.color); sun.intensity = w.intensity * sunK; t1.copy(ctx.env.sunDir ?? w.position).normalize(); sun.target.position.set(0, 0, -.35).applyQuaternion(root.quaternion); sun.position.copy(sun.target.position).addScaledVector(t1, 2.4); sun.target.updateMatrixWorld(); sky.intensity = 0; } else if (!E?.environment) { sun.intensity = 2; sky.intensity = 1.6; sun.position.set(-1, 2, .6); }
  }
  /** Les deux lampes du niveau qui éclairent le plus l'endroit éclairent aussi l'arme. */
  function reflets(rdt) {
    const L = ctx.level?.lights; let a = null, b = null, ka = 0, kb = 0; if (L) for (let i = 0; i < L.length; i++) { const l = L[i]; if (!(l.intensity > .05)) continue; const d = l.position.distanceTo(player.eye), R = l.distance || 60; if (d > R) continue; const k = l.intensity / Math.max(1.2, d) ** l.decay * (1 - (d / R) ** 4) ** 2; if (k > ka) { b = a; kb = ka; a = l; ka = k; } else if (k > kb) { b = l; kb = k; } }
    for (let i = 0; i < 2; i++) { const l = i ? b : a, x = lampes[i], k = 1 - Math.exp(-9 * rdt); x.intensity += (Math.min(6, i ? kb : ka) - x.intensity) * k; if (!l) continue; x.color.lerp(l.color, k); x.userData.d.lerp(t1.copy(l.position).sub(player.eye).normalize(), k); x.target.position.set(0, 0, -.35).applyQuaternion(root.quaternion); x.position.copy(x.target.position).addScaledVector(x.userData.d, 2); x.target.updateMatrixWorld(); }
  }
  let brT = 0, brTxt = '', inspV = false;
  /** Range l'arme en train de sortir de l'image. */
  function range() { if (!sortie.id) return; const o = guns[sortie.id].root; o.position.set(0, 0, 0); o.quaternion.identity(); o.visible = sortie.id === curId; sortie.id = ''; }
  function bracelet(sr) { if (clockT < brT) return; brT = clockT + .09; const t = Math.max(0, ctx.clock?.t ?? 0), txt = `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, fo = Math.round(player.focus * 20); if (txt + fo === brTxt) return; brTxt = txt + fo; const g = sr.canvas.getContext('2d'); g.fillStyle = '#04090b'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#9fd8e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 74px "Arial Narrow", Arial, sans-serif'; g.fillText(txt, 128, 56); g.fillStyle = '#23424a'; g.fillRect(20, 104, 216, 8); g.fillStyle = '#9fd8e6'; g.fillRect(20, 104, 216 * fo / 20, 8); sr.tex.needsUpdate = true; }
  return vm;
}
/** Bande de triangles additive à couleurs par sommet : aucun programme à part, un appel, seulement pendant un coup. */
function trainee(n = 24) {
  const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < n - 1; i++) for (let e = 0; e < 3; e++) { const a = i * 4 + e; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } /* quatre rangs : un filet net au fil de la lame, un voile derrière */ g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; return m;
}
