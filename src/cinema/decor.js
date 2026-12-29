// Plateau de la scène de fin : le pied de la tour prototype, au Site 12. Une scène à part, avec ses lampes, son sable et son air.
// Repère : l'homme est assis à l'origine et regarde vers -z, vers la fenêtre allumée de la baraque ; l'autre chaise lui fait face. La lampe est entre eux, côté -x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, fbm, mix, sm } from './outils.js';
const V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z), PI = Math.PI;
/** Écart entre les deux chaises (centres). */
export const ECART = 1.86;
export const LIEU = { lui: [0, 0, 0], toi: [0, 0, -ECART], lampe: [-.80, .585, -ECART / 2], caisse: [-.80, 0, -ECART / 2] };

// ---------- sable : relief calculé, le même pour l'œil et pour les pieds
const H2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const bn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b); return mix(mix(H2(i, j), H2(i + 1, j), u), mix(H2(i, j + 1), H2(i + 1, j + 1), u), w); };
/** Traces de pas : celles qu'il a laissées, et celles qui attendaient les tiennes. [x, z, cap, côté, profondeur]. */
export const PAS = [];
/** Chemin du joueur : il arrive dans le dos, contourne par la droite, s'arrête devant l'autre chaise. */
export const CHEMIN = [[.35, 7.2], [.42, 5.4], [.30, 3.6], [.32, 2.35], [1.02, 1.15], [1.42, -.1], [1.18, -1.35], [.42, -ECART + .12]];
{ let L = 0, s = 1; for (let i = 0; i < CHEMIN.length - 1; i++) { const [a, b] = CHEMIN[i], [c, d] = CHEMIN[i + 1], l = Math.hypot(c - a, d - b); while (L < l) { const k = L / l, dx = (c - a) / l, dz = (d - b) / l; PAS.push([a + dx * L - dz * .10 * s, b + dz * L + dx * .10 * s, Math.atan2(-dx, -dz) - s * .10, s, .020 + .008 * H2(L, i)]); s = -s; L += .62; } L -= l; } { const [x, z] = CHEMIN[3]; for (let i = PAS.length; i--;) if (Math.hypot(PAS[i][0] - x, PAS[i][1] - z) < .42) PAS.splice(i, 1); PAS.push([x + .115, z + .01, -.13, 1, .026], [x - .115, z - .01, .13, -1, .026]); }
PAS.push([-.115, -ECART - .44 + .02, PI + .12, 1, .02], [.125, -ECART + .46, PI - .10, -1, .02], [-.14, -.47, .1, -1, .022], [.13, -.45, -.12, 1, .022]); }
/** Semelle dans le repère du pied (avant = -z) : 1 au fond de l'empreinte, bourrelet autour. */
function semelle(x, z, s) { x += s * .012 * Math.cos(z * 14); const w = z < 0 ? .049 : .036, z0 = z < 0 ? -.075 : .085, l = z < 0 ? .075 : .045, dx = Math.abs(x) / w, dz = Math.max(0, Math.abs(z - z0) - l + .03) / .045, r = Math.hypot(dx, dz), wa = Math.abs(z - .035) < .05 ? .75 : 1; return (1 - sm(.78, 1.06, r)) * wa * (.82 + .18 * Math.sin(z * 210)) - .34 * Math.exp(-(((r - 1.32) / .22) ** 2)); }
const BUTTES = [[0, 0, .34, .020], [0, -ECART, .34, .020], [-.80, -ECART / 2, .44, .045], [3.4, -7.6, .8, .10], [-3.4, -7.6, .8, .10], [2.6, -3.4, .5, .05]];
export function sol(x, z, pas = true) {
  let y = (bn(x * .21 + 3, z * .21) - .5) * .30 * sm(1.5, 7, Math.hypot(x, z + 1)) + (bn(x * .9, z * .9 + 7) - .5) * .035 + (bn(x * 3.1, z * 3.1) - .5) * .010;
  for (const [a, b, r, h] of BUTTES) { const d2 = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (d2 < 9) y += h * Math.exp(-d2) * (1 + .5 * (bn(x * 5, z * 5) - .5)); }
  if (pas) for (const [a, b, c, s, h] of PAS) { const dx = x - a, dz = z - b; if (dx * dx + dz * dz > .05) continue; const C = Math.cos(c), S = Math.sin(c); y -= h * semelle(dx * C - dz * S, dx * S + dz * C, s); }
  return y;
}
function maillage(cx, cz, w, d, n, m, troue) {
  const g = new THREE.PlaneGeometry(w, d, n, m).rotateX(-PI / 2), p = g.attributes.position, f = new Float32Array(p.count); g.setAttribute('aR', new THREE.BufferAttribute(f, 1)); for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz; const nu = sol(x, z, false), y = troue ? nu : sol(x, z); f[i] = 1 - clamp(Math.abs(y - nu) * 160); p.setXYZ(i, x, y - (troue && Math.abs(x) < 2.4 && z > -3.1 && z < 4.6 ? .06 : 0), z); }
  g.computeVertexNormals(); return g;
}
const GRAINS = /* glsl */`
 float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
 float ride(vec2 p){vec2 q=p+vec2(vn2(p*1.7),vn2(p*1.7+9.))*.34;float a=dot(q,vec2(.92,.39))*74.+vn2(p*4.)*3.2,s=.5+.5*sin(a+.55*sin(a));return s*s*(3.-2.*s);}
 float relief(vec2 p,float pr,float rd){float r=rd*ride(p)*.0062*smoothstep(.25,.6,vn2(p*.75+3.))*pr;r+=(vn2(p*19.)-.5)*.0040+(vn2(p*60.)-.5)*.0016+(vn2(p*190.)-.5)*.00075*pr+(vn2(p*520.)-.5)*.00035*pr;return r;}`;
function sable(ctx) {
  const t = ctx.textures.pbr('sandstone'), m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .96, metalness: 0, envMapIntensity: .7 }); m.userData.u = { tG: { value: t.map } };
  m.onBeforeCompile = s => { s.uniforms.tG = m.userData.u.tG; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aR;varying float vR;varying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position;vR=aR;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vR;varying vec3 vS;uniform sampler2D tG;${GRAINS}`)
      .replace('#include <map_fragment>', `vec2 P=vS.xz;float loin=length(vViewPosition),pr=1./(1.+loin*loin*.018);float gr=h2(floor(P*900.)),g2=vn2(P*190.),hu=vn2(P*.55+4.)*.6+vn2(P*2.3)*.4;vec3 sab=mix(vec3(.335,.215,.128),vec3(.52,.365,.235),hu);sab*=mix(1.,.62+.62*gr,pr*.75)*(.80+.40*g2);sab*=mix(vec3(1.),texture2D(tG,P*.6).rgb*2.1,.30);float cai=smoothstep(.93,.95,vn2(P*31.))*pr;sab=mix(sab,vec3(.20,.165,.14)*(.6+.9*vn2(P*70.)),cai);diffuseColor.rgb=sab*.80;`)
      .replace('#include <normal_fragment_maps>', `{float e=.0011*(1.+loin*.8);float a0=relief(P,pr,vR),a1=relief(P+vec2(e,0.),pr,vR),a2=relief(P+vec2(0.,e),pr,vR);vec3 gN=vec3(-(a1-a0)/e,1.,-(a2-a0)/e);gN.xz*=1.15;vec3 wN=inverseTransformDirection(normal,viewMatrix);wN=normalize(vec3(wN.x+gN.x,wN.y,wN.z+gN.z));normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=.72+.28*smoothstep(-.02,.012,vS.y);'); };
  m.customProgramCacheKey = () => 'cine-sable'; return m;
}
// ---------- briques d'accessoires
/** UV en mètres, projetées selon la face : les matières du jeu gardent leur échelle. */
function uvm(g, k = 1) { const ni = g.index ? g.toNonIndexed() : g, p = ni.attributes.position, n = ni.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); if (b >= a && b >= c) { u[i * 2] = p.getX(i) * k; u[i * 2 + 1] = p.getZ(i) * k; } else if (a >= c) { u[i * 2] = p.getZ(i) * k; u[i * 2 + 1] = p.getY(i) * k; } else { u[i * 2] = p.getX(i) * k; u[i * 2 + 1] = p.getY(i) * k; } } ni.setAttribute('uv', new THREE.BufferAttribute(u, 2)); for (const a in ni.attributes) if (!['position', 'normal', 'uv'].includes(a)) ni.deleteAttribute(a); return ni; }
class Tas { // un tas de géométries par matière, fondues à la fin
  t = {}; m = new THREE.Matrix4(); pile = [];
  dans(x, y, z, ry, f, rx = 0, rz = 0) { this.pile.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), v3(1, 1, 1))); f(this); this.m.copy(this.pile.pop()); return this; }
  met(mat, g, k) { g = uvm(g, k); g.applyMatrix4(this.m); (this.t[mat] ??= []).push(g); return this; }
  boite(mat, x, y, z, w, h, d, r = .004, rot, k) { const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); g.translate(x, y, z); return this.met(mat, g, k); }
  tube(mat, pts, r, seg = 10, k, tendu = .0) { const c = new THREE.CatmullRomCurve3(pts.map(p => v3(...p)), false, 'catmullrom', tendu || .5); return this.met(mat, new THREE.TubeGeometry(c, pts.length * 10, r, seg), k); }
  tour(mat, x, y, z, prof, seg = 32, k) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), seg); g.translate(x, y, z); return this.met(mat, g, k); }
  barre(mat, a, b, w, d, k) { const A = v3(...a), B = v3(...b), l = A.distanceTo(B), g = new THREE.BoxGeometry(w, l, d); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), B.clone().sub(A).normalize())); const c = A.add(B).multiplyScalar(.5); g.translate(c.x, c.y, c.z); return this.met(mat, g, k); }
  /** Cornière : deux ailes à angle droit. */
  corniere(mat, a, b, w, e = .008) { this.barre(mat, a, b, w, e); return this.barre(mat, [a[0] + w / 2, a[1], a[2] + w / 2], [b[0] + w / 2, b[1], b[2] + w / 2], e, w); }
  rend(M, ombre = true) { const G = new THREE.Group(); for (const k in this.t) { const m = new THREE.Mesh(mergeGeometries(this.t[k]), M[k]); m.castShadow = ombre && k !== 'verre' && k !== 'feu'; m.receiveShadow = k !== 'feu'; m.name = k; G.add(m); } return G; }
}
/** La chaise de l'Institut, neuve ou presque : tube d'acier, contreplaqué cintré. Assise à 45 cm, avant = -z. */
function chaise(t) {
  for (const s of [-1, 1]) { t.tube('tube', [[s * .195, .008, -.225], [s * .193, .2, -.212], [s * .190, .405, -.200], [s * .189, .432, -.172], [s * .187, .436, -.02], [s * .185, .440, .14], [s * .184, .468, .178], [s * .181, .66, .222], [s * .178, .845, .268]], .0105, 12); t.tube('tube', [[s * .189, .428, -.06], [s * .190, .30, .06], [s * .193, .12, .20], [s * .195, .008, .275]], .0095, 10);
    for (const z of [-.225, .275]) t.tour('gomme', s * .195, 0, z, [[0, 0], [.0145, 0], [.015, .02], [.0115, .024], [.0112, .03]], 14); for (const [y, z] of [[.452, -.12], [.452, .08]]) t.tour('tube', s * .17, y + .0045, z, [[.0055, 0], [.005, .002], [0, .0025]], 10); for (const y of [.70, .78]) t.dans(s * .165, y, .228 + (y - .66) * .25 - .013, 0, q => q.tour('tube', 0, 0, 0, [[.005, 0], [.0045, .002], [0, .0025]], 10), -PI / 2 - .2); }
  t.tube('tube', [[-.189, .30, .06], [0, .30, .06], [.189, .30, .06]], .008, 10); t.tube('tube', [[-.189, .425, -.17], [0, .425, -.17], [.189, .425, -.17]], .008, 10);
  const plaque = (w, d, e, f, pose) => { const g = new RoundedBoxGeometry(w, e, d, 3, .0055), a = []; const G = new THREE.BoxGeometry(w, e, d, 18, 1, 14), p = G.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const cx = Math.abs(x) / (w / 2), cz = Math.abs(z) / (d / 2); if (cx > .8 && cz > .8) { const k = Math.hypot((cx - .8) / .2, (cz - .8) / .2); if (k > 1) { x = Math.sign(x) * (.8 + (cx - .8) / k) * w / 2; z = Math.sign(z) * (.8 + (cz - .8) / k) * d / 2; } } p.setXYZ(i, x, y + f(x / (w / 2), z / (d / 2)), z); } G.computeVertexNormals(); g.dispose(); pose(G); t.met('pli', G, 2.1); };
  plaque(.40, .40, .011, (x, z) => .004 + .012 * x * x - .012 * (1 - z * z) * .5 - (z < -.55 ? ((-z - .55) / .45) ** 2 * .018 : 0), g => g.translate(0, .452, -.02));
  plaque(.40, .19, .010, (x, z) => .030 * (1 - x * x), g => { g.rotateX(PI / 2 - .20); g.translate(0, .752, .262); });
}
function caisse(t) { const W = .52, D = .40, Hh = .40; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) t.boite('bois', (H2(i, s) - .5) * .004, .055 + i * .098, s * D / 2, W, .090, .016, .003, [0, 0, (H2(i + 4, s) - .5) * .008], 1.4); for (let i = 0; i < 4; i++) t.boite('bois', s * (W / 2 - .008), .055 + i * .098, 0, .016, .090, D - .02, .003, null, 1.4); for (const q of [-1, 1]) t.boite('bois', s * (W / 2 - .045), .20, q * (D / 2 + .014), .055, .39, .014, .003, null, 1.4); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) for (const a of [-.014, .014]) t.dans(s * (W / 2 - .045) + a, .055 + i * .098, q * (D / 2 + .021), 0, k => k.tour('tube', 0, 0, 0, [[.0038, 0], [.003, .0012], [0, .0016]], 8), q * PI / 2); }
  for (let i = 0; i < 4; i++) t.boite('bois', 0, Hh + .008, -D / 2 + .052 + i * .1005, W + .02, .016, .095, .003, [0, (H2(i, 9) - .5) * .008, 0], 1.4); }
/** Lampe-tempête : réservoir, brûleur, verre, montants, chapeau, anse. Pied à l'origine. */
function lanterne(t) {
  t.tour('email', 0, 0, 0, [[0, .002], [.072, .002], [.078, .008], [.079, .020], [.079, .046], [.074, .056], [.050, .062], [.034, .066], [.032, .078], [.036, .084], [.036, .090], [.022, .094], [0, .094]], 40); t.tour('laiton', .052, .058, .0, [[0, .014], [.012, .014], [.013, .010], [.013, 0]], 18);
  t.tour('laiton', 0, .090, 0, [[.040, 0], [.041, .010], [.036, .016], [.022, .022], [.012, .024], [.010, .030]], 28);
  t.tour('verre', 0, .104, 0, [[.034, 0], [.040, .016], [.0475, .040], [.0480, .058], [.042, .082], [.033, .104]], 40);
  t.tour('email', 0, .206, 0, [[.034, 0], [.041, .004], [.041, .010], [.032, .020], [.028, .030], [.029, .046], [.040, .052], [.038, .060], [.012, .072], [0, .074]], 36);
  for (const s of [-1, 1]) { t.tube('email', [[s * .070, .052, 0], [s * .083, .085, 0], [s * .078, .15, 0], [s * .070, .20, 0], [s * .052, .236, 0], [s * .030, .246, 0]], .0052, 10); for (const y of [.128, .165]) t.met('tube', new THREE.TorusGeometry(y > .15 ? .0465 : .0495, .0011, 6, 40).rotateX(PI / 2).translate(0, y, 0)); }
  t.tube('tube', [[-.074, .20, 0], [-.10, .25, .015], [-.075, .315, .03], [0, .338, .036], [.075, .315, .03], [.10, .25, .015], [.074, .20, 0]], .0016, 8);
}
const gobelet = t => { t.tour('email2', 0, 0, 0, [[0, .003], [.032, .003], [.036, .008], [.0375, .074], [.0392, .078], [.0385, .0795], [.0362, .077], [.0348, .010], [0, .007]], 34); t.tube('email2', [[.037, .064, 0], [.058, .066, 0], [.066, .046, 0], [.056, .024, 0], [.0365, .022, 0]], .0036, 8); t.tour('cafe', 0, .058, 0, [[.0352, .0012], [.033, 0], [0, 0]], 30); };
const thermos = t => { t.tour('kaki', 0, 0, 0, [[0, .002], [.046, .002], [.049, .008], [.049, .215], [.046, .224], [.036, .232], [.036, .238]], 40); t.tour('tube', 0, .232, 0, [[.0385, 0], [.0385, .012]], 36); t.tour('email', 0, .240, 0, [[.040, 0], [.041, .004], [.0395, .058], [.036, .066], [0, .068]], 36); };
/** La tour : quatre pieds en cornières sur des massifs, croisillons, échelle, câbles. */
function tour(t) {
  const X = 3.3, Z0 = -4.7, Z1 = -11.3, HT = 24, at = (s, z, y) => { const k = 1 - y / HT * .28; return [s * X * k, y, (z - (Z0 + Z1) / 2) * k + (Z0 + Z1) / 2]; };
  for (const s of [-1, 1]) for (const z of [Z0, Z1]) { t.boite('beton', s * X, .10, z, 1.05, .62, 1.05, .03, null, .6); t.boite('rouille', s * X, .425, z, .46, .03, .46, .004, null, 1.2); for (const a of [-1, 1]) for (const b of [-1, 1]) { t.tour('rouille', s * X + a * .17, .44, z + b * .17, [[.022, 0], [.022, .024], [.012, .026], [.012, .06], [0, .062]], 6); t.barre('acier', [s * X + a * .02, .44, z + b * .11], [s * X + a * .02, .72, z + b * .02], .012, .16); }
    for (let i = 0; i < 6; i++) t.corniere('acier', at(s, z, .44 + i * 4), at(s, z, .44 + (i + 1) * 4), .17, .016); for (let i = 0; i < 6; i++) { const p = at(s, z, .44 + i * 4); t.boite('acier', p[0] - s * .10, p[1] + .1, p[2], .34, .42, .014, .002); t.boite('acier', p[0], p[1] + .1, p[2] + (z === Z0 ? -.12 : .12), .014, .42, .34, .002); for (const a of [-.1, 0, .1]) for (const b of [-.1, .1]) t.dans(p[0] - s * (.10 + b * .8), p[1] + .1 + a, p[2] + .010, 0, q => q.tour('acier', 0, 0, 0, [[.013, 0], [.010, .008], [0, .010]], 8), PI / 2); } }
  for (let i = 0; i < 6; i++) { const a = .55 + i * 4, b = a + 3.8; for (const z of [Z0, Z1]) { t.corniere('acier', at(-1, z, a), at(1, z, b), .075, .009); t.corniere('acier', at(1, z, a), at(-1, z, b), .075, .009); t.corniere('acier', at(-1, z, b), at(1, z, b), .09, .01); } for (const s of [-1, 1]) { t.corniere('acier', at(s, Z0, a), at(s, Z1, b), .075, .009); t.corniere('acier', at(s, Z1, a), at(s, Z0, b), .075, .009); t.corniere('acier', at(s, Z0, b), at(s, Z1, b), .09, .01); } }
  for (const q of [-.2, .2]) t.barre('acier', [1.35 + q, 0, Z0 - .08], [1.35 + q, 22, Z0 - 1.1], .04, .012); for (let i = 1; i < 60; i++) t.barre('acier', [1.15, i * .32, Z0 - .08 - i * .32 * .0464], [1.55, i * .32, Z0 - .08 - i * .32 * .0464], .018, .018);
  t.tube('gomme', [[-3.2, 4.2, -5.1], [-2.6, 2.7, -4.6], [-2.35, .9, -4.1], [-2.3, .03, -3.9], [-1.9, .02, -3.2], [-2.4, .03, -2.4], [-3.4, .04, -2.0], [-5, .05, -1.2]], .017, 8); t.tube('gomme', [[-3.1, 5.6, -5.2], [-2.9, 3.2, -4.8], [-2.55, 1.0, -4.3], [-2.5, .03, -4.0], [-2.7, .03, -3.0], [-3.6, .05, -2.6], [-5.2, .05, -2.3]], .012, 8);
  t.barre('tube', [0, 3.6, -8], [0, 24, -8], .014, .014); t.tube('tube', [[0, 3.62, -8], [.09, 3.5, -8], [.09, 3.34, -8], [0, 3.27, -8], [-.08, 3.33, -8]], .024, 10); // le crochet du palan, nu
}
/** La baraque où Irène prépare demain : planches, toit de tôle, une seule fenêtre allumée. Façade vers +z. */
export const BARAQUE = [5.7, -.05, -10.6, -.42];
function baraque(t) {
  const W = 5.2, D = 3, Hh = 2.55, wx = -.55, wy = 1.62, w = .60, h = .48; for (let i = 0; i < 15; i++) { const y = .12 + i * .17, d = D / 2 + .004; if (Math.abs(y - wy) > h + .06) t.boite('bois2', 0, y, d, W, .166, .022, .003, [-.05, 0, 0], 1.1); else { t.boite('bois2', (-W / 2 + wx - w) / 2, y, d, wx - w + W / 2, .166, .022, .003, [-.05, 0, 0], 1.1); t.boite('bois2', (W / 2 + wx + w) / 2, y, d, W / 2 - wx - w, .166, .022, .003, [-.05, 0, 0], 1.1); } for (const s of [-1, 1]) t.boite('bois2', s * W / 2, y, 0, .022, .166, D, .003, null, 1.1); }
  t.boite('bois2', wx, wy + h + .05, D / 2 + .03, w * 2 + .24, .10, .05); t.boite('bois2', wx, wy - h - .05, D / 2 + .05, w * 2 + .28, .07, .10); for (const s of [-1, 1]) t.boite('bois2', wx + s * (w + .05), wy, D / 2 + .03, .10, h * 2, .05); t.boite('bois2', wx, wy, D / 2 + .02, .032, h * 2, .03); t.boite('bois2', wx, wy + .06, D / 2 + .02, w * 2, .026, .03);
  t.boite('rouille', 0, Hh + .16, .1, W + .5, .03, D + .8, .004, [.07, 0, 0], .8); t.boite('bois2', 1.45, 1.02, D / 2 + .03, .86, 2.0, .04, .004, null, 1.1); t.boite('bois2', 1.45, .05, D / 2 + .45, 1.3, .12, .8, .01, null, 1.1); t.barre('tube', [2.2, Hh, -.6], [2.2, Hh + 2.6, -.6], .03, .03); t.barre('tube', [1.7, Hh + 2.2, -.6], [2.7, Hh + 2.2, -.6], .014, .014);
}
/** Murs courbes de la cour, à l'ouest ; ils laissent la fente du couchant. */
function murs(t) { for (let i = 0; i < 15; i++) { const a = -2.75 + i * .105 + (i > 6 ? .30 : 0), R = 15.5, x = Math.sin(a) * R, z = Math.cos(a) * R; t.dans(x, -.2, z, a, k => k.boite('beton', 0, 1.35, 0, 1.60, 2.9 - (i === 6 || i === 7 ? .5 : 0), .34, .03, null, .5)); } }
/** Fenêtre : lampe de bureau, étagère, rideau, et une silhouette qui va et vient. Toujours vue floue. */
function fenetre() { return new THREE.ShaderMaterial({ toneMapped: false, uniforms: { uT: { value: 0 }, uF: { value: 1 }, uQui: { value: new THREE.Vector4(.6, 0, 1, 0) } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vU;uniform float uT,uF;uniform vec4 uQui;float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
  float c(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
  void main(){vec2 p=vU*vec2(1.26,1.);float l=exp(-dot(p-vec2(.28,.52),p-vec2(.28,.52))*5.);vec3 k=vec3(1.,.55,.22)*(.55+2.6*l);k*=mix(1.,.45,smoothstep(.01,.0,abs(p.y-.74)-.02)*step(.62,p.x));for(int i=0;i<6;i++){float x=.68+float(i)*.085,h=.07+.05*fract(sin(float(i)*37.)*91.);k*=mix(1.,.5,smoothstep(.006,-.006,max(abs(p.x-x)-.028,abs(p.y-.76-h*.5)-h*.5)));}
   vec2 q=(p-vec2(uQui.x,uQui.y));float pen=uQui.w,f=-clamp(pen*4.,-1.,1.),ap=abs(pen),br=sin(uT*1.3)*.5+sin(uT*2.9)*.25;vec2 F=vec2(f,1.),T=vec2(-pen*.10,.530-ap*.040),N=vec2(-pen*.045,.40-ap*.01);
   float s=length((q-T)/vec2(.052,.068))*.058-.058;s=sm(s,c(q,T+F*vec2(.018,-.030),T+F*vec2(.026,-.050),.022),.022);s=sm(s,length(q-T-F*vec2(.055,-.012))-.006,.018);s=sm(s,length(q-T-vec2(-f*.052+.012*(1.-abs(f)),.046))-.028,.012);
   s=sm(s,c(q,T-vec2(0.,.05),N,.023),.034);float z=1.-abs(f),w=.036+.040*z;s=sm(s,min(c(q,N,N+vec2(-w,-.050),.026),c(q,N,N+vec2(w,-.050),.026)),.045); /* épaules : étroites de profil */
   float g=min(c(q,N+vec2(-w*.5,-.085),vec2(-pen*.02-w*.35,.17),.046),c(q,N+vec2(w*.5,-.085),vec2(-pen*.02+w*.35,.17),.046));g=sm(g,c(q,vec2(0.,.10),vec2(0.,-.12),.066+.012*z),.10);s=sm(s,g,.05);
   vec2 E1=N+vec2(f*.070-.118*z,-.178),H1=E1+vec2(f*.108+.085*z,.040+.018*br),E2=N+vec2(f*.018+.118*z,-.182),H2=E2+vec2(f*.120-.080*z,.030-.012*br);
   s=sm(s,min(c(q,N+vec2(f*.016-w*z,-.055),E1,.025),c(q,E1,H1,.017)),.028);s=sm(s,min(c(q,N+vec2(-f*.010+w*z,-.055),E2,.025),c(q,E2,H2,.017)),.028);
   k*=mix(1.,.07,smoothstep(.02,-.012,s)*uQui.z);float ri=smoothstep(.20,.10,p.x+.02*sin(p.y*9.))+smoothstep(1.08,1.17,p.x);k*=1.-.62*ri*(.75+.25*sin(p.x*150.));gl_FragColor=vec4(k*uF,1.);}` }); }

export function createDecor(ctx) {
  const scene = new THREE.Scene(), T = ctx.textures, R = ctx.renderer, std = (n, o = {}) => { const s = T.pbr(n); return new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, roughnessMap: s.ormMap, metalnessMap: s.ormMap, aoMap: s.ormMap, roughness: 1, metalness: 1, ...o }); }, mt = o => new THREE.MeshStandardMaterial(o), nr = n => T.pbr(n).normalMap, orm = n => T.pbr(n).ormMap;
  const M = {
    acier: std('rust', { color: 0x9a938c, metalness: .55, normalScale: new THREE.Vector2(.7, .7) }), rouille: std('rust', { metalness: .5 }), beton: std('concrete_dirty', { color: 0xc8b7a2 }), bois: std('planks', { color: 0xa89a86 }), tube: mt({ color: 0x8b8f92, metalness: 1, roughness: .34, roughnessMap: orm('metal'), normalMap: nr('metal'), normalScale: new THREE.Vector2(.25, .25) }), gomme: mt({ color: 0x15130f, roughness: .82 }),
    pli: std('bark', { map: T.pbr('planks').map, normalMap: nr('planks'), roughnessMap: null, metalnessMap: null, aoMap: null, color: 0xc8a77a, roughness: .40, metalness: 0, normalScale: new THREE.Vector2(.18, .18) }), email: mt({ color: 0x1d2a26, metalness: .35, roughness: .38, normalMap: nr('metal'), normalScale: new THREE.Vector2(.35, .35) }), email2: mt({ color: 0xe6dfcf, metalness: 0, roughness: .24 }), kaki: mt({ color: 0x3d4130, metalness: .2, roughness: .52, normalMap: nr('metal'), normalScale: new THREE.Vector2(.3, .3) }), laiton: mt({ color: 0xb08a46, metalness: 1, roughness: .36 }), cafe: mt({ color: 0x120804, roughness: .06, metalness: 0 }),
    verre: new THREE.MeshStandardMaterial({ color: 0xfff1df, roughness: .05, metalness: 0, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2 }), bois2: std('planks', { color: 0x9b8a78 }), feu: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.1, 1.15) }),
  };
  // --- sol : près de l'action en mailles de 1,6 cm, puis large
  const ms = sable(ctx), pres = new THREE.Mesh(maillage(0, .75, 4.9, 7.8, 210, 340, false), ms), loin = new THREE.Mesh(maillage(0, 0, 110, 110, 180, 180, true), ms); pres.receiveShadow = loin.receiveShadow = true; pres.castShadow = false; scene.add(pres, loin);
  // cailloux
  { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .5 * bn(x * 2.2 + 5, y * 2.2 + z * 1.7); p.setXYZ(i, x * k, y * k * .62, z * k); } g.computeVertexNormals(); const N = 420, I = new THREE.InstancedMesh(g, std('rock', { color: 0xb59a80, metalness: 0 }), N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < N; i++) { const a = H2(i, 1) * 6.283, r = .5 + 15 * H2(i, 2) ** 1.6, x = Math.cos(a) * r, z = Math.sin(a) * r - .9, s = .006 + .034 * H2(i, 3) ** 4 * (r > 2.2 ? 2.2 : 1); q.setFromEuler(e.set(H2(i, 4) * 6, H2(i, 5) * 6, H2(i, 6) * 6)); m.compose(v3(x, sol(x, z) + s * .18, z), q, v3(s, s, s)); I.setMatrixAt(i, m); } I.castShadow = I.receiveShadow = true; scene.add(I); }
  // --- accessoires
  const deux = [0, 1].map(i => { const g = new Tas(); chaise(g); const G = g.rend(M); G.position.set(0, sol(0, i ? -ECART : 0, false) - .012, i ? -ECART : 0); G.rotation.y = i ? PI + .06 : -.03; scene.add(G); return G; });
  const [cx, , cz] = LIEU.caisse, cy = sol(cx, cz, false) - .03, hc = cy + .416, fixe = new Tas(); fixe.dans(cx, cy, cz, .10, caisse); fixe.dans(cx + .06, hc, cz + .02, .5, lanterne); const lampe = v3(cx + .06, hc + .148, cz + .02); LIEU.lampe = lampe.toArray(); LIEU.table = [cx, hc, cz];
  fixe.dans(cx + .19, hc, cz + .13, .6, gobelet).dans(cx + .19, hc, cz - .12, 2.4, gobelet).dans(cx - .15, hc, cz - .04, .3, thermos); tour(fixe); fixe.dans(...BARAQUE, k => baraque(k)); murs(fixe); scene.add(fixe.rend(M));
  const flamme = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.0055, .003], [.0078, .010], [.0062, .020], [.003, .031], [0, .040]].map(p => new THREE.Vector2(...p)), 16), M.feu); flamme.position.copy(lampe); flamme.position.y -= .018; scene.add(flamme);
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(1.16, .92), fenetre()); vitre.position.set(-.55, 1.62, 1.512); { const g = new THREE.Group(); g.position.set(BARAQUE[0], BARAQUE[1], BARAQUE[2]); g.rotation.y = BARAQUE[3]; g.add(vitre); scene.add(g); g.updateMatrixWorld(); } LIEU.fenetre = vitre.getWorldPosition(v3(0, 0, 0)).toArray();
  // --- ciel : nappe de poussière qui se déchire, étoiles derrière
  const cu = { uH: { value: new THREE.Color() }, uZ: { value: new THREE.Color() }, uL: { value: new THREE.Color() }, uEt: { value: 0 }, uT: { value: 0 }, uTr: { value: 1 } };
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: cu, toneMapped: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vD;uniform vec3 uH,uZ,uL;uniform float uEt,uT,uTr;${GRAINS}
    float f(vec2 p){return vn2(p)*.5+vn2(p*2.1+3.)*.26+vn2(p*4.3)*.14+vn2(p*8.7)*.10;}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec2 q=d.xz/(y+.18);float n=f(q*1.1+vec2(uT*.02,0.)),b=f(q*2.6+n*2.-vec2(uT*.05,0.));vec3 c=mix(uH,uZ,smoothstep(-.02,.42,y+(n-.5)*.22*uTr));float gl=pow(max(dot(normalize(d.xz+1e-5),normalize(vec2(-.35,-1.))),0.),5.)*exp(-y*5.);c+=uL*gl;c*=mix(1.,.45+1.1*b,uTr*.8);
     if(uEt>.001){vec3 a=d*190.;vec3 i=floor(a),g=fract(a)-.5;float h=h2(i.xy+i.z*17.),r=length(g-(vec3(h2(i.yz),h2(i.zx),h2(i.xy+3.))-.5)*.6);float s=step(.984,h)*exp(-r*r*70.)*(.3+2.2*pow(h2(i.xz+7.),6.));c+=vec3(.8,.9,1.1)*s*uEt*smoothstep(.10,.45,d.y)*smoothstep(.75,.35,n*uTr+(1.-uTr)*.3);}
     gl_FragColor=vec4(c,1.);}` })); ciel.renderOrder = -10; ciel.frustumCulled = false; scene.add(ciel);
  // --- lumières : lampe (clé), contre-jour côté tour, contre-jour côté désert, réflecteur doux, ciel
  const spot = (x, y, z, tx, ty, tz, col, ang, pen, n, rad) => { const s = new THREE.SpotLight(col, 0, 0, ang, pen, 2); s.position.set(x, y, z); s.target.position.set(tx, ty, tz); s.castShadow = true; s.shadow.mapSize.set(n, n); s.shadow.camera.near = .2; s.shadow.camera.far = 26; s.shadow.bias = -.00025; s.shadow.normalBias = .006; s.shadow.radius = rad; scene.add(s, s.target); return s; };
  const contreT = spot(-7.6, 4.6, -26, .2, .9, .6, 0xff9a52, .23, .35, 4096, 2), contreD = spot(2.5, 3.3, 6.4, 0, .9, -1.2, 0x9fc0e0, .34, .7, 2048, 4); for (const s of [contreT, contreD]) s.decay = 0; contreT.shadow.camera.near = 4; contreT.shadow.camera.far = 44; contreT.shadow.normalBias = .012;
  // la clé triche : même côté et même couleur que la lampe, mais 55 cm plus haut, sinon tous les visages sont éclairés par en dessous
  const cle = spot(lampe.x - .16, lampe.y + .57, lampe.z - .06, .08, .98, 0, 0xffa860, .62, .8, 2048, 6), cle2 = spot(lampe.x - .16, lampe.y + .57, lampe.z + .06, .08, .98, -ECART, 0xffa860, .62, .8, 2048, 6); for (const c of [cle, cle2]) { c.shadow.camera.near = .16; c.shadow.camera.far = 6; }
  const halo = new THREE.PointLight(0xffa052, 0, 9, 2); halo.position.copy(lampe).setY(lampe.y + .05); scene.add(halo); const debouche = new THREE.PointLight(0xffc79a, 0, 4, 2); scene.add(debouche);
  const voute = new THREE.HemisphereLight(0x90a4c0, 0x5a3a22, .3); scene.add(voute);
  // --- reflets : un petit studio autour, cuit une fois (yeux, visière, métal)
  { const e = new THREE.Scene(), pan = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vD;void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(vec3(.34,.20,.12),vec3(.055,.075,.12),smoothstep(-.02,.5,y));c=mix(c,vec3(.10,.055,.03),smoothstep(.02,-.12,y));c+=vec3(.5,.26,.12)*pow(max(dot(normalize(d.xz),normalize(vec2(-.35,-1.))),0.),4.)*exp(-abs(y)*6.);gl_FragColor=vec4(c,1.);}' })));
    pan(-3.2, -.4, 0, .8, 1.1, 0xffa050, 26); pan(2.8, 3.4, 3.2, 1.8, .7, 0xa8c8ea, 3.2); pan(3.6, 1.0, -4.6, .5, .5, 0xffe0b8, 14); pan(-2.4, 1.15, -2.6, .55, .75, 0xffd2a0, 13); pan(-2.4, 1.15, 2.6, .55, .75, 0xffd2a0, 13); /* un point dans l'œil de chacun */ const p = new THREE.PMREMGenerator(R); scene.environment = p.fromScene(e, .012).texture; p.dispose(); e.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  const air = { t: 0, vent: v3(3, 0, .6), derive: v3(0, 0, 0), densite: .1, nappe: 0, trouble: 1, grains: 1, ciel: new THREE.Color(), horizon: new THREE.Color(), lampe, lampeC: new THREE.Color() }, objectif = { foyer: 3, focale: 40, ouverture: 2.8, capteur: 36 };
  const col = (o, a) => o.setRGB(a[0], a[1], a[2]);
  const D = {
    scene, M, air, objectif, spots: [contreT, contreD], lampes: { contreT, contreD, cle, cle2, halo, debouche, voute }, chaises: deux, flamme, lampe, vitre, tas: () => new Tas(), rendTas: t => t.rend(M),
    /** L : réglage de lumière (voir LUMIERES). f : souffle de la flamme. */
    eclaire(L, dt) {
      air.t += dt; air.derive.addScaledVector(air.vent, dt * .5); const t = air.t, f = 1 + (fbm(t * 5.2, 3) * .10 + fbm(t * 13, 5) * .05) * L.vacille, e = L.lampe * f; cle.intensity = e * L.cle; cle2.intensity = e * L.cle2; halo.intensity = e * .42; air.lampeC.setRGB(1, .52, .20).multiplyScalar(e * 1.5); flamme.scale.set(.9 + .1 * f, .25 + .75 * clamp(L.lampe / 4, 0, 1.15) * (1 + (f - 1) * 3), .9 + .1 * f); flamme.rotation.z = fbm(t * 3, 9) * .16 * L.vacille; flamme.visible = L.lampe > .02; M.feu.color.setRGB(9, 4.1, 1.15).multiplyScalar(clamp(L.lampe / 3, .0, 1.2));
      contreT.intensity = L.contreT; col(contreT.color, L.soleil); contreT.userData.air = L.airT; contreD.intensity = L.contreD; col(contreD.color, L.froid); contreD.userData.air = L.airD; { const u = vitre.material.uniforms; u.uT.value = t; u.uF.value = L.fenetre; } debouche.intensity = L.debouche; voute.intensity = L.voute; col(voute.color, L.haut); col(voute.groundColor, L.bas); scene.environmentIntensity = L.reflets;
      col(cu.uH.value, L.horizon); col(cu.uZ.value, L.zenith); col(cu.uL.value, L.lueur); cu.uEt.value = L.etoiles; cu.uT.value = t; cu.uTr.value = L.trouble; col(air.ciel, L.airHaut); col(air.horizon, L.airBas); air.densite = L.densite; air.nappe = L.nappe; air.trouble = L.trouble; air.grains = L.grains; air.vent.set(L.vent, 0, L.vent * .22);
    },
    dispose() { scene.traverse(o => { o.geometry?.dispose(); }); for (const m of Object.values(M)) m.dispose(); ms.dispose(); scene.environment?.dispose(); for (const s of [contreT, contreD, cle, cle2]) s.shadow.map?.dispose(); },
  };
  return D;
}
/** États de lumière ; on passe de l'un à l'autre en fondu. */
const L0 = { lampe: 3.0, vacille: 1, cle: 1, cle2: 1, contreT: 1.8, soleil: [1, .50, .20], airT: 1.0, contreD: 0, airD: .3, froid: [.36, .55, .80], debouche: 0, voute: .5, haut: [.62, .42, .26], bas: [.30, .17, .09], reflets: .45, horizon: [.52, .245, .10], zenith: [.13, .065, .035], lueur: [1.9, .74, .22], etoiles: 0, airHaut: [.20, .105, .055], airBas: [.42, .20, .088], densite: .150, nappe: .26, trouble: 1, grains: 1.4, vent: 7, fenetre: 2.2 };
export const LUMIERES = {
  tempete: L0,
  tombe: { ...L0, contreT: 2.6, soleil: [1, .46, .17], voute: .34, haut: [.40, .34, .34], horizon: [.36, .160, .075], zenith: [.050, .038, .040], lueur: [2.0, .66, .17], etoiles: .3, airHaut: [.060, .042, .042], airBas: [.17, .080, .042], densite: .062, nappe: .09, trouble: .85, grains: 1.5, vent: 1.2, fenetre: 2.6 },
  calme: { ...L0, lampe: 3.4, vacille: .5, contreT: 1.5, soleil: [1, .36, .13], contreD: .9, voute: .22, haut: [.26, .34, .50], bas: [.22, .13, .08], reflets: .40, horizon: [.170, .082, .058], zenith: [.012, .018, .034], lueur: [1.1, .32, .09], etoiles: 1, airHaut: [.018, .024, .038], airBas: [.060, .038, .036], densite: .030, nappe: .03, trouble: .6, grains: 1.2, vent: .12, fenetre: 3 },
  nuit: { ...L0, lampe: 3.6, vacille: .35, contreT: .35, soleil: [1, .30, .12], contreD: 1.1, voute: .20, haut: [.20, .30, .50], bas: [.20, .12, .08], reflets: .36, horizon: [.060, .044, .050], zenith: [.007, .012, .026], lueur: [.30, .10, .05], etoiles: 1.3, airHaut: [.012, .018, .032], airBas: [.034, .028, .034], densite: .024, nappe: .02, trouble: .5, grains: 1.1, vent: .10, fenetre: 3 },
  /** Contre-jour de la tenue : le dernier soleil derrière lui, la poussière qui fume, la lampe loin dans son dos. */
  dos: { ...{} }, phares: { ...{} },
  aube: { ...{} },
};
Object.assign(LUMIERES.dos, L0, { lampe: 3.2, vacille: .5, cle: .30, cle2: .5, contreT: 8.5, soleil: [1, .47, .19], airT: .85, contreD: .25, airD: .1, froid: [.36, .55, .80], voute: .16, haut: [.30, .34, .46], bas: [.24, .14, .08], reflets: .34, horizon: [.105, .040, .022], zenith: [.012, .014, .026], lueur: [3.4, 1.05, .25], etoiles: .8, airHaut: [.014, .016, .026], airBas: [.026, .014, .013], densite: .040, nappe: .06, trouble: .8, grains: 1.6, vent: .6, fenetre: 3 });
Object.assign(LUMIERES.phares, LUMIERES.nuit, { contreD: 2.6, airD: 1.2, densite: .034 });
Object.assign(LUMIERES.aube, LUMIERES.calme, { lampe: 0, contreT: 0, contreD: 2.4, airD: .5, froid: [1, .62, .36], voute: 1.0, haut: [.62, .66, .78], bas: [.40, .27, .18], reflets: .75, horizon: [.95, .56, .34], zenith: [.16, .24, .38], lueur: [.5, .3, .2], etoiles: 0, airHaut: [.16, .17, .20], airBas: [.42, .27, .19], densite: .030, fenetre: 0, vent: 1.6 });
const lerpL = (a, b, k, o) => { for (const n in a) { const x = a[n], y = b[n]; if (typeof x === 'number') o[n] = mix(x, y, k); else { o[n] ??= [0, 0, 0]; for (let i = 0; i < 3; i++) o[n][i] = mix(x[i], y[i], k); } } return o; };
export const melange = (a, b, k, o = {}) => lerpL(a, b, k, o);
