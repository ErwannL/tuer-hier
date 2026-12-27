// Un corps qui joue : assise, poids, souffle, mains, regard. Pas de visage : un masque, un casque, ou l'ombre d'une capuche. Tout est piloté par une partition (voir partition.js) lue à l'instant t :
// le jeu ne dépend jamais du montage, donc une coupe ne fait ni sauter une main ni recommencer une respiration.
import * as THREE from 'three';
import { Body } from '../actors/body.js'; import { Animator, atteint, surCuisse } from '../actors/anim.js'; import { B } from '../actors/rig.js';
import { clamp, encours, fbm, geste, mix, piste, sm } from './outils.js';
const V3 = THREE.Vector3, a = new V3(), b = new V3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
/** Poses des mains, repère du buste (x droite, y haut, -z devant) : poignet, doigts, paume, coude, fermeture. Une seule entrée : même pose en miroir. */
const P = (p, f, n, c, d = .5, cu = 0) => ({ p, f, n, c, d, cu }), // cu : la main est posée sur la cuisse, là où elle est vraiment
  mir = o => P([-o.p[0], o.p[1], o.p[2]], [-o.f[0], o.f[1], o.f[2]], [-o.n[0], o.n[1], o.n[2]], [-o.c[0], o.c[1], o.c[2]], o.d, o.cu), M = (o, l) => ({ R: o, L: l ?? mir(o) });
const CUISSE = P([.155, -.335, -.265], [-.22, -.40, -.89], [.05, -1, .25], [.95, -.35, .7], .42, 1), PEND = P([.25, -.33, .02], [.08, -1, -.18], [-1, 0, 0], [.35, -.2, 1], .45);
export const POSES = {
  cuisses: M(CUISSE), debout: M(PEND),
  /** Penché, avant-bras sur les cuisses, mains l'une dans l'autre. */
  jointes: M(P([.050, -.300, -.395], [-.66, -.30, -.68], [-.62, .30, .72], [1, -.5, .35], .72), P([-.062, -.318, -.375], [.70, -.25, -.66], [.66, .15, .73], [-1, -.5, .35], .62)),
  menton: M(P([.085, .238, -.225], [-.52, .80, .22], [-.55, -.10, .84], [1, -.85, .1], .62), CUISSE && mir(CUISSE)),
  tire: M(P([.120, .170, -.375], [-.50, .74, .10], [-.62, -.05, .78], [1, -.9, .1], .78), mir(CUISSE)),
  /** Masque posé sur les genoux, tenu des deux mains. */
  masque: M(P([.105, -.265, -.360], [-.40, -.12, -.90], [-.72, .45, .50], [1, -.6, .4], .60)),
  casque: M(P([.158, .300, -.030], [-.12, .97, -.20], [-1, -.08, .05], [1, -1.5, -.35], .34)), casqueHaut: M(P([.150, .420, -.190], [-.10, .90, -.42], [-1, -.05, 0], [1, -.7, -.1], .34)), casqueBas: M(P([.150, -.200, -.400], [-.10, .20, -.97], [-1, .05, 0], [1, -.7, .2], .34)),
  /** La main gauche s'ouvre, paume au ciel, au-dessus de la lampe. */
  offre: M(CUISSE, P([-.225, -.150, -.430], [.10, .12, -.98], [.12, .985, .10], [-.8, -.9, .4], .10)),
  paume: M(P([.045, -.110, -.335], [-.80, -.32, -.45], [.05, -.97, -.2], [.9, -.6, .2], .55), P([-.050, -.185, -.335], [.74, .10, -.62], [0, .98, .18], [-.8, -.7, .2], .22)),
  tasse: M(CUISSE, P([-.33, -.205, -.375], [-.15, .05, -.98], [.92, .10, -.1], [-1, -.7, .5], .80)), boit: M(CUISSE, P([-.115, .115, -.235], [.62, .30, -.72], [.55, -.1, .82], [-1, -.9, .1], .82)),
  nuque: M(P([.105, .315, .060], [-.80, .25, .52], [-.35, -.2, -.90], [1, -.1, -.5], .45), mir(CUISSE)),
  /** L'arme sur les genoux : même tenue pour les deux. */
  arme: M(CUISSE),
  // --- la tenue : une manche après l'autre, la fermeture, le plastron, le dosseret, les gants, le casque
  taille: M(P([.150, -.250, -.165], [-.62, -.55, -.56], [-.60, .10, .79], [1, -.3, .9], .85)),
  mancheG: M(P([-.215, -.165, -.330], [-.72, .10, -.68], [.10, -.95, -.28], [.6, -1, .3], .85), P([-.255, -.215, -.370], [-.18, -.35, -.92], [.80, -.55, .10], [-1, -.5, .3], .35)),
  epauleG: M(P([-.120, .205, -.165], [-.88, .30, .36], [.05, -.70, .72], [.4, -1, -.3], .85), P([-.330, -.120, -.180], [-.42, -.55, -.72], [.85, -.45, -.15], [-1, -.3, .5], .30)),
  mancheD: M(P([.255, -.215, -.370], [.18, -.35, -.92], [-.80, -.55, .10], [1, -.5, .3], .35), P([.215, -.165, -.330], [.72, .10, -.68], [-.10, -.95, -.28], [-.6, -1, .3], .85)),
  epauleD: M(P([.330, -.120, -.180], [.42, -.55, -.72], [-.85, -.45, -.15], [1, -.3, .5], .30), P([.120, .205, -.165], [.88, .30, .36], [-.05, -.70, .72], [-.4, -1, -.3], .85)),
  col: M(P([.112, .205, -.150], [-.55, .62, .55], [-.45, -.30, .84], [1, -.7, .1], .85)),
  roule: M(P([.300, -.255, .075], [.10, -.98, .10], [-1, -.1, 0], [.6, .1, 1], .5)),
  zipBas: M(P([.030, -.215, -.205], [-.70, .35, -.62], [-.35, .30, .88], [1, -.4, .2], .92), P([-.040, -.300, -.175], [.60, -.55, -.58], [.50, .10, .86], [-1, -.3, .5], .85)), zipHaut: M(P([.030, .185, -.185], [-.70, .55, -.45], [-.35, .10, .93], [1, -.7, -.1], .92), P([-.055, -.225, -.185], [.60, -.50, -.62], [.50, .10, .86], [-1, -.3, .5], .85)),
  plastronLoin: M(P([.150, -.030, -.420], [-.30, .35, -.88], [-.92, .05, .38], [1, -.7, .3], .70)), plastron: M(P([.146, .045, -.235], [-.42, .62, -.66], [-.86, .10, .50], [1, -.7, .2], .62)),
  boucle: M(P([.300, -.250, -.060], [.05, -.96, -.28], [-1, -.1, 0], [.8, .1, .8], .5), P([.004, -.020, -.222], [.93, -.02, .32], [.30, .05, .95], [-.7, -1, .1], .72)), boucleHaut: M(P([.300, -.250, -.060], [.05, -.96, -.28], [-1, -.1, 0], [.8, .1, .8], .5), P([.004, .014, -.226], [.93, -.02, .32], [.30, .05, .95], [-.7, -1, .1], .72)),
  bretelles: M(P([.112, .185, -.155], [-.12, .80, .58], [-.10, -.50, .86], [1, -.9, .1], .92)),
  gantG: M(P([-.030, -.030, -.330], [-.72, .66, -.10], [-.10, -.35, -.93], [1, -.8, .2], .88), P([-.085, -.075, -.355], [.18, .95, -.24], [.90, -.05, .42], [-1, -.7, .3], .16)), poingG: M(P([.120, -.180, -.300], [-.55, .20, -.81], [-.70, .50, .50], [1, -.6, .4], .60), P([-.080, .020, -.340], [.10, .97, -.20], [.55, .10, .82], [-1, -.8, .2], 1.25)),
  casqueLeve: M(P([.150, .500, -.075], [-.10, .97, -.20], [-1, -.08, .05], [1, -.6, .0], .34)), nuque2: M(P([.118, .325, .080], [-.78, .20, .58], [-.42, -.2, -.88], [1, -.1, -.5], .62)),
};
/** L'année d'Institut, sur la main gauche : gant fondu, croûte sombre, peau rouge dans les fentes. Repère de repos du corps. */
function bruler(m) {
  const u = { value: 0 }, av = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { av.call(m, sh, r); sh.uniforms.uBrule = u; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uBrule; float bh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);} float bn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    if (uBrule > 0.) { float g = bn(vB * 38.) * .6 + bn(vB * 95.) * .4, z = uBrule * smoothstep(.60, .68, -vB.x + (g - .5) * .14), cr = abs(bn(vB * 70.) - .5) * 2.; vec3 croute = mix(vec3(.018, .013, .012), vec3(.10, .055, .04), g), chair = mix(vec3(.42, .11, .075), vec3(.58, .25, .18), g); diffuseColor.rgb = mix(diffuseColor.rgb, mix(chair, croute, smoothstep(.10, .30, cr)), z); roughnessFactor = mix(roughnessFactor, mix(.34, .82, smoothstep(.1, .3, cr)), z); metalnessFactor *= 1. - z; }`); };
  m.customProgramCacheKey = () => 'th-lit-brule'; return u;
}
const lp = (x, y, k, o) => { for (let i = 0; i < 3; i++) o[i] = mix(x[i], y[i], k); return o; };
/** Le manteau sans la forme noire qui bouche la capuche : la pièce (maille d'un seul tenant) qui ne tient qu'aux os du cou et de la tête. */
function sansFond(g) {
  if (g.userData.sansFond) return g.userData.sansFond; const X = g.index.array, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, n = P.count, id = new Uint32Array(n), vu = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 5e3) + 4e4 + (Math.round(P.getY(i) * 5e3) + 4e4) * 1e5 + (Math.round(P.getZ(i) * 5e3) + 4e4) * 1e10; if (!vu.has(k)) vu.set(k, i); id[i] = vu.get(k); }
  const pere = Uint32Array.from({ length: n }, (_, i) => i), f = i => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; }; for (let i = 0; i < X.length; i += 3) { const r = f(id[X[i]]); pere[f(id[X[i + 1]])] = r; pere[f(id[X[i + 2]])] = f(r); }
  const mauvais = new Uint8Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, m)) m = k; const o = J.getComponent(i, m); if (o !== B.neck && o !== B.head) mauvais[f(id[i])] = 1; }
  const Y = []; for (let i = 0; i < X.length; i += 3) if (mauvais[f(id[X[i]])]) Y.push(X[i], X[i + 1], X[i + 2]); const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(new THREE.BufferAttribute(new Uint16Array(Y), 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return g.userData.sansFond = o;
}
export class Acteur {
  /** genre : 'target' (manteau, masque) ou 'agent' (tenue, casque). */
  constructor(ctx, genre, scene, solY) {
    const { assets, fabric } = ctx.acteurs3d, T = genre === 'target'; this.ctx = ctx; this.genre = genre; this.solY = solY; this.body = new Body(assets[genre], { fabric, coat: T, weapon: false, calm: false, emit: T ? 1.1 : 2.2 }); scene.add(this.body.root); this.brulure = bruler(this.body.mesh.material);
    this.root = this.body.root; this.pos = this.root.position; this.head = new V3(); this.oeil = new V3(); this.dirTete = new V3(0, 0, -1); this.st = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, ground: true }; this.assis = 1; this.g = T ? 0 : 40; this.t = 0; this.main = { R: this.#vide(), L: this.#vide() }; this.buste = [0, 0, 0]; this.tete = [0, 0, 0]; this.rg = { y: 0, p: 0, vy: 0, vp: 0 }; this.cible = new V3(0, 1.2, -4); this.yeux = new V3(0, 1.2, -4); this.cou = new THREE.Quaternion(); this.sac = 0;
    if (T) this.body.mesh.geometry = sansFond(this.body.ch.lods[0]);
    const an = this.body.anim; an.fk = () => { this.#corps(an); Animator.prototype.fk.call(an); }; an.pose = (sd, p, f, n, c) => { const m = this.main[sd]; p.fromArray(m.p); f.fromArray(m.f); n.fromArray(m.n); c.fromArray(m.c); this.#contact(an, sd, m, p, f, n); an['w' + sd]?.copy(p); }; an.curl = { R: .4, L: .4 }; an.hide[B.weapon] = 1; this.masque = 'porte'; an.hide[B.mask] = 1; // le masque du jeu est remplacé par sa version de près (masques.js)
  }
  /** La main se pose sur la vraie cuisse et contourne le buste. */
  #contact(an, sd, m, p, f, n) {
    if (p.y < .13 && p.y > -.36 && this.assis < .5) { const r = Math.hypot(p.x / .205, p.z / .170); if (r < 1 && r > .01) { p.x /= r; p.z /= r; } }
    surCuisse(an, sd, p, f, n, m.cu * this.assis, this.genre === 'target' ? .100 : .094); atteint(sd, p);
  }
  #vide() { return { p: [0, 0, 0], f: [0, 0, -1], n: [0, -1, 0], c: [1, 0, 0], d: .4, cu: 0 }; }
  place(x, z, yaw, assis = 1) { const s = this.st; s.x = x; s.z = z; s.y = this.solY(x, z); s.yaw = yaw; this.pos.set(x, s.y, z); this.assis = assis; this.body.anim.reset(); }
  /** partition : { regard, buste, tete, mains }. */
  donne(partition) { this.part = partition; }
  /** Va droit à l'instant t, sans mouvement à l'image. */
  saute(t) { this.t = t; this.rg.vy = this.rg.vp = 0; this.pret = false; for (let i = 0; i < 40; i++) this.update(1 / 60, t - (40 - i) / 60); }
  #corps(an) { // bassin posé, colonne, tête : tout ce qui fait qu'un homme est assis et vivant
    const s = this.st, t = this.t, g = this.g, Q = an.q, p = an.p, A = this.assis, y = s.yaw, S = Math.sin(y), C = Math.cos(y), souffle = this.souffle, bu = this.buste, len = 1 - .5 * A;
    if (A > 0) { p[0].y = mix(p[0].y, .545, A); p[0].x += (-S * -.02) * A; p[0].z += (-C * -.02) * A; for (const sd of ['L', 'R']) { const f = an.feet[sd], k = sd === 'R' ? 1 : -1, av = sd === 'R' ? .40 : .47, ec = sd === 'R' ? .155 : .135; f.x = s.x + C * ec * k - S * av; f.z = s.z - S * ec * k - C * av; f.y = this.solY(f.x, f.z); f.yaw = y - k * .16; f.pitch = 0; f.plant = true; f.hop = false; } }
    const pv = fbm(t * .11, g) * .030, pc = fbm(t * .16, g + 3) * .022; e.set(.10 * A * len - bu[0] * .35 + pv * .4, y + bu[1] * .25, pc * .7 + bu[2] * .3); if (A > 0) { a.set(0, 0, 0); Q[0].slerp(q.setFromEuler(e), A); }
    e.set(-bu[0] - .020 * A + souffle * .014 + pv, y + bu[1] + fbm(t * .13, g + 5) * .025, bu[2] + pc); Q[B.chest].setFromEuler(e); Q[B.spine].slerpQuaternions(Q[0], Q[B.chest], .55);
    const r = this.rg, te = this.tete, n = .012; e.set(r.p + te[1] + fbm(t * .47, g + 11) * n + souffle * -.006, y + r.y + te[0] + fbm(t * .39, g + 17) * n * 1.4, te[2] + fbm(t * .29, g + 23) * .016 - r.y * .07); Q[B.head].setFromEuler(e); Q[B.neck].slerpQuaternions(Q[B.chest], Q[B.head], .48);
  }
  update(dt, t = this.t + dt) {
    this.t = t; const K = this.part, an = this.body.anim, s = this.st; if (!K) return; const g = this.g;
    // souffle : cycle irrégulier, plus ample avant de parler
    const w = piste(K.souffle ?? [[0, 1]], t), ph = t * 1.42 + fbm(t * .21, g + 31) * 1.1; this.partLu?.(K, t); this.souffle = (Math.sin(ph) + .28 * Math.sin(ph * 2 + .7)) * w;
    piste(K.buste, t, this.buste); piste(K.tete, t, this.tete);
    { const i = Math.max(0, encours(K.mains, t)), E = K.mains[i], D = K.mains[Math.max(0, i - 1)], k = i ? geste((t - E[0]) / (E[2] ?? 1.1)) : 1, X = POSES[D[1]], Y = POSES[E[1]]; for (const sd of ['R', 'L']) { const m = this.main[sd], x = X[sd], z = Y[sd], tr = fbm(t * 1.3, g + (sd === 'R' ? 41 : 47)) * .0035, arc = Math.sin(Math.PI * k) * .035 * (X === Y ? 0 : 1); lp(x.p, z.p, k, m.p); m.p[1] += arc + tr + this.souffle * .0018; m.p[0] += fbm(t * .9, g + 53) * .003; lp(x.f, z.f, k, m.f); { const op = -(x.f[0] * z.f[0] + x.f[1] * z.f[1] + x.f[2] * z.f[2]); if (op > 0) m.f[2] -= Math.sin(Math.PI * k) * op * .9; } /* doigts qui se retournent : ils passent par l'avant */ lp(x.n, z.n, k, m.n); lp(x.c, z.c, k, m.c); m.cu = mix(x.cu, z.cu, k); an.curl[sd] = mix(x.d, z.d, k) + fbm(t * .7, g + 59) * .06; } an.wR?.fromArray(this.main.R.p); an.wL?.fromArray(this.main.L.p); }
    // regard : les yeux partent, la tête suit un dixième de seconde plus tard et ne fait qu'une partie du chemin
    { const R = K.regard, i = Math.max(0, encours(R, t)), E = R[i]; this.point(E[1], a); this.yeux.copy(a); const el = t - E[0], j = i && el < .13 ? i - 1 : i; this.point(R[j][1], b); this.cible.copy(b); b.sub(this.head); const part = R[j][2] ?? .72, yy = clamp(wrap(Math.atan2(-b.x, -b.z) - s.yaw), -1.35, 1.35) * part, pp = clamp(Math.atan2(b.y, Math.hypot(b.x, b.z)), -.8, .6) * part, r = this.rg, w0 = R[j][3] ?? 7.5; if (!this.pret) { r.y = yy; r.p = pp; this.pret = true; } const h = Math.min(dt, .05); r.vy += ((yy - r.y) * w0 * w0 - r.vy * 2 * w0 * .92) * h; r.vp += ((pp - r.p) * w0 * w0 - r.vp * 2 * w0 * .92) * h; r.y += r.vy * h; r.p += r.vp * h; }
    if (K.pos) { const p = piste(K.pos, t, this.pp ??= [0, 0, 0]); s.vx = clamp((p[0] - s.x) / dt, -3, 3); s.vz = clamp((p[1] - s.z) / dt, -3, 3); s.x = p[0]; s.z = p[1]; s.yaw = p[2]; } else s.vx = s.vz = 0; s.y = mix(s.y, this.solY(s.x, s.z, false), K.pos ? 1 - Math.exp(-12 * dt) : 1); if (K.assis) this.assis = piste(K.assis, t); this.pos.set(s.x, s.y, s.z);
    an.update(dt, s, this.solY); this.#masque(an); this.body.flush(); const Qh = an.q[B.head]; this.head.copy(an.p[B.head]).add(this.pos); this.oeil.set(0, .092, -.085).applyQuaternion(Qh).add(this.head); this.dirTete.set(0, 0, -1).applyQuaternion(Qh); this.body.u.uTime.value = t;
  }
  point(c, o) { if (c?.isVector3) return o.copy(c); if (typeof c === 'function') return o.copy(c()); if (Array.isArray(c)) return o.fromArray(c); return o.copy(this.cibles?.[c]?.oeil ?? this.cibles?.[c] ?? o.set(0, 1.2, -3)); }
  /** Os du masque : sur la tête, dans la main droite, sur les genoux, ou absent. */
  #masque(an) {
    const m = this.masque, H = an.hide, P = an.p, Q = an.q; if (this.genre !== 'target') return; void H;
    if (m === 'porte' || m === 'absent') { an.maskFree = false; this.rp = null; return; }
    if (!an.maskFree) { an.maskFree = true; q.copy(Q[B.handR]).invert(); P[B.mask].set(0, .06, -.10).applyQuaternion(Q[B.head]).add(P[B.head]); this.rp = P[B.mask].clone().sub(P[B.handR]).applyQuaternion(q); this.rq = q.clone().multiply(Q[B.head]); this.r0 = this.t; }
    a.copy(this.rp).applyQuaternion(Q[B.handR]).add(P[B.handR]); q.copy(Q[B.handR]).multiply(this.rq); if (m === 'main') { P[B.mask].copy(a); Q[B.mask].copy(q); }
    if (m === 'remet' || m === 'genoux2') { b.addVectors(P[B.handR], P[B.handL]).multiplyScalar(.5).add(e2.set(0, .035, -.035)); if (m === 'genoux2') { P[B.mask].copy(b); Q[B.mask].setFromEuler(e.set(1.12, this.st.yaw, 0)); this.rm = null; return; } this.rm ??= { t: this.t, p: P[B.mask].clone(), q: Q[B.mask].clone() }; const k = geste((this.t - this.rm.t) / 2.5); a.set(0, .06, -.10).applyQuaternion(Q[B.head]).add(P[B.head]); P[B.mask].copy(this.rm.p).lerp(a, k); P[B.mask].z += this.st.yaw === 0 ? -.05 * Math.sin(Math.PI * k) : 0; Q[B.mask].copy(this.rm.q).slerp(Q[B.head], sm(.1, .8, k)); return; }
    if (m === 'genoux') { const k = this.gk = Math.min(1, (this.gk ?? 0) + 1 / 60 / .9); b.addVectors(P[B.handR], P[B.handL]).multiplyScalar(.5); b.add(e2.set(0, .035, -.035).applyQuaternion(Q[0])); qm.setFromEuler(e.set(1.12 + .05 * fbm(this.t * .4, 71), this.st.yaw + .05, .03)); P[B.mask].copy(a).lerp(b, geste(k)); Q[B.mask].copy(q).slerp(qm, geste(k)); }
  }
  dispose() { this.body.dispose(); }
}
const e2 = new V3(), qm = new THREE.Quaternion();
