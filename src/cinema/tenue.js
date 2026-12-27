// La tenue du joueur, démontée : le corps de l'agent est fait d'une seule peau, on la rend pièce par pièce pour que l'acteur puisse l'enfiler devant nous.
// Combinaison qui remonte et se ferme, plastron, dosseret dont l'anneau s'allume, gants, casque ; et la visière où tu te vois.
import * as THREE from 'three';
import { litMaterial } from '../actors/materials.js'; import { B } from '../actors/rig.js'; import { REFLET } from './masques.js'; import { clamp } from './outils.js';
const V3 = THREE.Vector3, a = new V3(), p = new V3(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
export const PIECES = ['bas', 'combi', 'plastron', 'dosseret', 'casque', 'epaules', 'avantbras', 'ceinture', 'gantD', 'gantG', 'cuisses', 'tuyaux'];
/** Pièces reconnues par leurs îlots de triangles et par l'os qui les porte ; l'arme reste à part. */
function trie(ch) {
  if (ch.pieces) return ch.pieces; const g = ch.lods[0], X = g.index.array, P = g.attributes.position, J = g.attributes.skinIndex, n = P.count, vu = new Map(), id = new Uint32Array(n), pere = Uint32Array.from({ length: n }, (_, i) => i), f = i => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = Math.round((P.getX(i) + 4) * 2e4) + Math.round((P.getY(i) + 4) * 2e4) * 2e5 + Math.round((P.getZ(i) + 4) * 2e4) * 4e10; if (!vu.has(k)) vu.set(k, i); id[i] = vu.get(k); }
  for (let i = 0; i < X.length; i += 3) { const r = f(id[X[i]]); pere[f(id[X[i + 1]])] = r; pere[f(id[X[i + 2]])] = f(r); }
  const T = new Map(); for (let i = 0; i < X.length; i++) { const r = f(id[X[i]]); let c = T.get(r); if (!c) T.set(r, c = { n: 0, b: new Map(), haut: -9 }); c.n++; c.haut = Math.max(c.haut, P.getY(X[i])); const b = J.getX(X[i]); c.b.set(b, (c.b.get(b) ?? 0) + 1); }
  for (const c of T.values()) { let m = 0; for (const [b, k] of c.b) if (k > m) { m = k; c.os = b; } }
  const S = Object.fromEntries([...PIECES, 'arme'].map(k => [k, []])), O = (c, ...o) => o.includes(c.os);
  for (let i = 0; i < X.length; i += 3) { const c = T.get(f(id[X[i]])), z = (P.getZ(X[i]) + P.getZ(X[i + 1]) + P.getZ(X[i + 2])) / 3; const p = O(c, B.weapon) ? 'arme' : c.os >= B.coat00 ? 'tuyaux' : c.n > 6000 && c.haut > 1.55 && O(c, B.uarmR, B.uarmL, B.farmR, B.farmL) ? 'combi' : O(c, B.head, B.neck) ? 'casque' : O(c, B.chest, B.spine) ? z < .035 ? 'plastron' : 'dosseret' : O(c, B.uarmR, B.uarmL) ? 'epaules' : O(c, B.farmR, B.farmL) ? 'avantbras' : O(c, B.hips) ? 'ceinture' : O(c, B.handR, B.fingAR, B.fingBR, B.thumbR) ? 'gantD' : O(c, B.handL, B.fingAL, B.fingBL, B.thumbL) ? 'gantG' : c.n > 9000 ? 'bas' : O(c, B.thighR, B.thighL, B.shinR, B.shinL) ? 'cuisses' : 'bas'; S[p].push(X[i], X[i + 1], X[i + 2]); }
  const o = {}; for (const k in S) { const h = new THREE.BufferGeometry(); for (const n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(new THREE.BufferAttribute(new Uint16Array(S[k]), 1)); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; o[k] = h; } return ch.pieces = o;
}
const HASH = 'float tn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n#define TH(q) fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453)\nreturn mix(mix(mix(TH(i),TH(i+vec3(1,0,0)),f.x),mix(TH(i+vec3(0,1,0)),TH(i+vec3(1,1,0)),f.x),f.y),mix(mix(TH(i+vec3(0,0,1)),TH(i+vec3(1,0,1)),f.x),mix(TH(i+vec3(0,1,1)),TH(i+vec3(1,1,1)),f.x),f.y),f.z);}';
export function createTenue(ctx, acteur, Q7) {
  const partage = Q7.partage, { assets, fabric } = ctx.acteurs3d, ch = assets.agent, G = trie(ch), body = acteur.body, base = body.mesh.material, U = { uEnf: { value: new V3(1, 1, 1) }, uZip: { value: 2 }, uBuee: { value: 0 }, uMoi: { value: 0 }, uCube: partage.uCube, uFace: partage.uFace }, M = {};
  body.mesh.visible = false; const mk = (nom, mat) => { const m = body.mk(mat, 0, { lods: [G[nom] ?? G.combi] }); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m; };
  const greffe = (cle, f, o) => { const m = litMaterial(ch, fabric, { share: body.u, ...o }), av = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { av.call(m, s, r); Object.assign(s.uniforms, U); f(s); }; m.customProgramCacheKey = () => 'tenue-' + cle; return m; };
  // les jambes de la combinaison s'arrêtent sous la ceinture : le haut est une pièce entière, faite pour ce plan
  const jambes = greffe('jambes', s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uEnf;').replace('#include <map_fragment>', 'if(uEnf.x<5.&&vB.y>1.012)discard;\n#include <map_fragment>'); }), rigide = greffe('rigide', () => {}); rigide.side = THREE.DoubleSide;
  const sousgant = greffe('sousgant', s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed-=normal*.0016;'); s.fragmentShader = s.fragmentShader.replace('// fin matiere', '\nfloat cote=.5+.5*sin(vB.y*1700.);diffuseColor.rgb=vec3(.052,.048,.043)*(.62+.6*cote)*(.85+.3*dt.b);roughnessFactor=.95;metalnessFactor=0.;'); });
  // la visière : le monde dedans, et la buée d'un premier souffle
  const heaume = greffe('casque', s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform samplerCube uCube;uniform vec3 uFace;uniform float uBuee,uMoi;${HASH}${REFLET}\nfloat bu=0.;`)
      .replace('// fin matiere', `\nif(glass&&uBuee>0.){float n=tn(vB*40.)*.5+tn(vB*110.)*.3+tn(vB*420.)*.2,r=length((vB.xy-vec2(0.,1.640))*vec2(1.,1.5));bu=smoothstep(.0,.35,uBuee*1.25-r*9.*.9-n*.35);roughnessFactor=mix(roughnessFactor,.62,bu);metalnessFactor*=1.-bu*.75;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.38,.40),bu*.55);}`)
      .replace('#include <opaque_fragment>', `if(glass&&uMoi>0.){vec3 R=reflet(vViewPosition,normal,.44,.6+bu*4.);float f=pow(1.-saturate(dot(normalize(vViewPosition),normal)),4.);outgoingLight=mix(outgoingLight,outgoingLight*.22+R*mix(vec3(.62,.66,.72),vec3(1.),f)*(1.-bu*.72),uMoi);}\n#include <opaque_fragment>`); });
  for (const k of PIECES) M[k] = mk(k, k === 'bas' ? jambes : k === 'casque' ? heaume : k === 'plastron' || k === 'dosseret' || k === 'tuyaux' ? rigide : base); { M.combi0 = M.combi; for (const [k, nu] of [['toile', 0], ['maillot', 1]]) { const V = Q7.vetement(U, nu), m = M[k] = body.mk(V.m, 0, { lods: [V.g] }); m.customDepthMaterial = V.dep; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; } } M.nueG = mk('gantG', sousgant); M.nueD = mk('gantD', sousgant);
  const t = {
    M, U, get anneau() { return body.u.uGlow.value; },
    /** Décale une pièce rigide avec le corps : d dans le repère du buste ou de la tête, r inclinaison (rad) autour du pivot. */
    porte(nom, os, piv, d, rx = 0, ry = 0, rz = 0) { const m = M[nom], an = body.anim; if (!d) { m.matrix.identity(); m.matrixWorldNeedsUpdate = true; return; } a.fromArray(d).applyQuaternion(an.q[os]); p.fromArray(piv).applyQuaternion(an.q[os]).add(an.p[os]); qi.copy(an.q[os]).invert(); q.setFromEuler(e.set(rx, ry, rz)).premultiply(an.q[os]).multiply(qi); m.matrix.copy(m1.makeTranslation(p.x + a.x, p.y + a.y, p.z + a.z)).multiply(m2.makeRotationFromQuaternion(q)).multiply(m1.makeTranslation(-p.x, -p.y, -p.z)); m.matrixWorldNeedsUpdate = true; },
    /** etat : { torse, brasD, brasG, zip, plastron, dos, gants, casque... } 0 absent .. 1 en place. Voir PORTE. */
    etat(E) {
      const v = (k, d = 1) => E?.[k] ?? d; U.uEnf.value.set(v('torse', 9), v('brasD'), v('brasG')); U.uZip.value = 1.03 + v('zip', 1) * .60; const nu = v('torse') < .999 || v('zip', 1) < .985 || v('brasD') < .999 || v('brasG') < .999 || v('gantG') < 1 || v('gantD') < 1; M.maillot.visible = nu; const detail = !!E?.torse || E?.torse === 0; M.toile.visible = detail; M.combi0.visible = !detail;
      const P = v('plastron'), k = 1 - P; M.plastron.visible = P > 0; t.porte('plastron', B.chest, [0, .06, -.10], k > 0 ? [0, -.055 * k, -.235 * k - .02 * Math.sin(k * 9) * k] : null, -.30 * k); M.epaules.visible = M.avantbras.visible = v('armure') > .5; M.ceinture.visible = v('ceinture') > .5;
      const D = v('dos'), j = 1 - D; M.dosseret.visible = D > 0; for (const n of ['dosseret', 'tuyaux']) t.porte(n, B.chest, [0, .20, .10], j > 0 ? [.10 * j, .16 * Math.sin(Math.PI * Math.min(1, j * 1.1)) + .10 * j, .24 * j] : null, .85 * j, 0, -.35 * j); M.tuyaux.visible = D > 0; body.anim.debranche = 1 - v('tuyau'); // les tuyaux pendent du dosseret, puis il les visse au casque
      for (const [n, os, w] of [['gantG', B.handL, v('gantG')], ['gantD', B.handR, v('gantD')]]) { M[n].visible = w > 0; M[n === 'gantG' ? 'nueG' : 'nueD'].visible = w < 1; t.porte(n, os, [0, 0, 0], w < 1 ? [(n === 'gantG' ? -.40 : .40) * (1 - w) * .20, -.17 * (1 - w), -.03 * (1 - w)] : null); }
      const H = v('casque'), h = 1 - H; M.casque.visible = H > 0; t.porte('casque', B.head, [0, .02, .02], h > 0 ? [0, .30 * h, .012 * Math.sin(Math.PI * clamp(h))] : null, .10 * Math.sin(Math.PI * clamp(h * .9))); body.u.uGlow.value = 2.2 * v('anneau'); U.uBuee.value = v('buee', 0); U.uMoi.value = v('moi', 1);
    },
    dispose() { jambes.dispose(); rigide.dispose(); sousgant.dispose(); M.toile.material.dispose(); M.maillot.material.dispose(); heaume.dispose(); },
  };
  return t;
}
