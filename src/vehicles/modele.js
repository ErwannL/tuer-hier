// Modèles des engins : trois niveaux de détail cuits dans Blender (tools/blender/vehicules), articulés par sept pièces (caisse, quatre roues ou skis, volant, fourche).
import * as THREE from 'three';
import { U } from '../world/shared.js'; import { siteDe } from '../world/layout.js';
import { TYPES } from './types.js'; import { lire } from './moules.js'; import { TEINTES, LAMPES, ECHELLE } from './livree.js'; import { caisse, vitre, spectre, uniformes, NBOSSES, NTROUS } from './matiere.js';
const V = () => new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), NP = 7, I4 = new THREE.Matrix4();
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), a = V(), b = V(), c = V(), n = V(), ax = V(), cai = new THREE.Matrix4(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
/** Squelette à plat : les matrices sont écrites dans le repère de l'engin. */
class Pieces extends THREE.Skeleton {
  constructor() { super(Array(NP).fill(null), Array.from({ length: NP }, () => I4)); this.computeBoneTexture(); for (let i = 0; i < NP; i++) I4.toArray(this.boneMatrices, i * 16); }
  update() { if (this.sale) { this.boneTexture.needsUpdate = true; this.sale = false; } }
  pose(i, m) { m.toArray(this.boneMatrices, i * 16); this.sale = true; }
}
/** Saleté par sol courant : teinte, quantité. */
const BOUE = { desert: [.44, .31, .19, .62], ville: [.10, .092, .082, .34], institut: [.17, .135, .098, .46], neige: [.42, .43, .44, .36] };
const LOIN = { low: [4, 26, 130], medium: [8, 38, 180], high: [17, 60, 260], ultra: [28, 95, 420] };

export function createModeles(ctx) {
  const geo = {}, recu = {}, tous = new Set(), halo = halos(ctx); let phare = null, vernis = null;
  const Q = () => ctx.settings.quality ?? 'high';
  /** Lit la géométrie d'un type d'engin à sa première apparition ; les modèles déjà posés s'habillent à l'arrivée. */
  const charge = t => recu[t] ??= (async () => { const url = `assets/vehicules/${t}.bin`; ctx.loader?.itemStart?.(url); try { geo[t] = await lire(t); for (const m of tous) if (m.type === t) m.habille(); } catch (e) { delete recu[t]; throw e; } finally { ctx.loader?.itemEnd?.(url); } })();
  const chargeTous = L => Promise.all(L.map(charge)).then(() => {});
  function regle() { const v = Q() === 'high' || Q() === 'ultra'; if (v === vernis) return; vernis = v; for (const m of tous) if (m.mat) { m.mat.clearcoat = v ? 1 : 0; m.mat.needsUpdate = true; } }
  ctx.events?.on?.('settings', regle); regle();
  // un seul projecteur réel, pour l'engin du joueur ou le plus proche ; toujours dans la scène, donc aucun nuanceur à refaire
  if (Q() !== 'low') { phare = new THREE.SpotLight(0xffe2b8, 0, 70, .52, .75, 1.35); phare.name = 'phares'; phare.position.set(0, -300, 0); ctx.scene.add(phare, phare.target); }

  class Modele {
    constructor(type, couleur, spectral) {
      this.type = type; this.T = TYPES[type]; this.spectral = spectral; this.root = new THREE.Group(); this.root.name = `engin-${type}`; this.root.matrixAutoUpdate = true; this.os = new Pieces(); this.niv = -1; this.dedans = false; this.lum = 0; this.stop = 0; this.nb = 0; this.nt = 0; this.graine = Math.random() * 9; this.braise = 0; this.mort = false; this.neige = 0;
      if (spectral) { this.S = spectre(); this.mats = [this.S.fond, this.S.mat]; } else { this.u = uniformes(type); this.mat = caisse(this.u, vernis); this.vit = vitre(this.u); this.mats = [this.mat, this.vit]; this.teinte(couleur); }
      this.mesh = this.mats.map((m, i) => { const s = new THREE.SkinnedMesh(new THREE.BufferGeometry(), m); s.bindMode = THREE.DetachedBindMode; s.bind(this.os, I4); s.name = i ? 'vitres' : 'caisse'; s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, this.T.taille[1] / 2, 0), Math.hypot(...this.T.taille) * .56); s.castShadow = !spectral && !i; s.receiveShadow = !spectral; s.renderOrder = spectral ? 4 + i : i ? 3 : 0; s.visible = false; this.root.add(s); return s; });
      tous.add(this); if (geo[type]) this.habille(); else charge(type).catch(e => console.warn('engin absent', e.message));
    }
    habille() { this.niv = -1; this.niveau(0); }
    niveau(l) { const G = geo[this.type]; if (!G || l === this.niv) return; this.niv = l; const g = G.lods[Math.min(l, 2)]; if (this.spectral) { this.entier ??= {}; const e = G.entiers ??= []; const k = Math.min(2, l); if (!e[k]) { const x = new THREE.BufferGeometry(); for (const n in g[0].attributes) x.setAttribute(n, g[0].attributes[n]); x.setIndex(g[0].index); e[k] = x; } this.mesh[0].geometry = this.mesh[1].geometry = e[k]; } else { this.mesh[0].geometry = g[0]; this.mesh[1].geometry = g[1]; } for (const m of this.mesh) m.visible = l < 3; if (!this.spectral && g[1].drawRange.count === 0) this.mesh[1].visible = false; }
    teinte(k) { if (this.spectral) return; const L = TEINTES[this.type], t = L[((k % L.length) + L.length) % L.length]; this.u.uP1.value.set(t[0]); this.u.uP2.value.set(t[1]); this.u.uFin.value.x = t[2]; this.u.uFin.value.y = t[3]; }
    fantome(k) { if (this.S && k !== undefined && k !== null) this.S.u.uCol.value.set(k); }
    fond(k) { if (this.S) { this.S.u.uFond.value = k; for (const m of this.mesh) m.visible = k > .01 && this.niv < 3; } }
    /** Place les pièces et règle lampes, cadrans et saleté. */
    pose(v, dt) {
      const T = this.T, C = v.corps, R = this.root; R.position.copy(v.pos); R.quaternion.copy(v.quat); const pli = v.pli ? cai.makeRotationFromEuler(eu.set(v.pli.x, 0, v.pli.z)) : I4; /* roues au sol, caisse inclinée sur ses ressorts */ const D = LOIN[Q()] ?? LOIN.high, d = (v.dist ?? 0) / Math.max(1, T.taille[2] / 4.4), z = ctx.camera ? 60 / Math.max(20, ctx.camera.fov) : 1, dd = d / z, h = this.niv; if (geo[this.type]) this.niveau(this.dedans ? 0 : dd < D[0] * (h === 0 ? 1.1 : 1) ? 0 : dd < D[1] * (h === 1 ? 1.1 : 1) ? 1 : dd < D[2] ? 2 : 3); if (this.niv > 2) { this.lampes(v, dt, false); return; }
      if (dd < D[1] || (this.pas = (this.pas ?? 0) + 1) % 3 === 0) {
        const moto = T.deux, st = v.braque ?? 0; this.os.pose(0, pli); if (T.glisse || moto) { // guidon : axe incliné de la colonne
          ax.set(0, Math.cos(.44), Math.sin(.44)); m1.makeRotationAxis(moto ? ax : Y, -st * T.braque * .8); const p = moto ? [0, .95, -.42] : T.volant; m2.makeTranslation(p[0], p[1], p[2]).multiply(m1).multiply(m1.makeTranslation(-p[0], -p[1], -p[2])); m2.premultiply(pli); this.os.pose(moto ? 6 : 5, m2); this.os.pose(moto ? 5 : 6, m2);
        } else { const [x, y, zz, , i] = T.volant; ax.set(0, Math.sin(i), Math.cos(i)); m1.makeRotationAxis(ax, -clamp(st, -1, 1) * 1.15); m2.makeTranslation(x, y, zz).multiply(m1).multiply(m1.makeTranslation(-x, -y, -zz)); m2.premultiply(pli); this.os.pose(5, m2); }
        const nr = moto ? 2 : 4; for (let i = 0; i < nr; i++) { const W = C.roues[i]; if (!W) break; const h0 = T.roues[i], dy = clamp(W.c - C.affaisse, -.3, .3) || 0; b.set(h0[0], h0[1], h0[2]);
          if (T.glisse) { if (i > 1) { m2.copy(pli); this.os.pose(1 + i, m2); continue; } m1.makeRotationY(-(W.angle || 0)); m2.makeTranslation(b.x, dy, b.z).multiply(m1).multiply(m1.makeTranslation(-b.x, 0, -b.z)); this.os.pose(1 + i, m2); continue; }
          if (moto && i === 0) { ax.set(0, Math.cos(.44), Math.sin(.44)); m2.makeTranslation(0, .95, -.42).multiply(m1.makeRotationAxis(ax, -st * T.braque * .8)).multiply(m1.makeTranslation(b.x, b.y + dy - .95, b.z + .42)); } else { m2.makeTranslation(b.x, b.y + dy, b.z); if (W.angle) m2.multiply(m1.makeRotationY(-W.angle)); }
          m2.multiply(m1.makeRotationX(-(W.tour % 6.283185))).multiply(m1.makeTranslation(-b.x, -b.y, -b.z)); this.os.pose(1 + i, m2); }
      }
      this.lampes(v, dt, true); if (this.spectral) { this.S.u.uEclat.value = Math.max(0, this.S.u.uEclat.value - dt * 5); return; }
      const u = this.u, on = v.alive && !!v.driver, reg = T.regimes, mx = Math.ceil(reg[1] / 1000 + .3) * 1000; u.uAig.value.x += (Math.abs(C.vitesse || 0) * 3.6 / ECHELLE(T) - u.uAig.value.x) * Math.min(1, dt * 14); u.uAig.value.y += ((on ? (reg[0] + (reg[1] - reg[0]) * (v.regime || 0)) / mx : 0) - u.uAig.value.y) * Math.min(1, dt * 16);
      const S = siteDe(ctx.era).id, sol = BOUE[U.uSnow.value > .3 ? 'neige' : S] ?? BOUE.institut, s = u.uSale.value; s.set(sol[0], sol[1], sol[2], sol[3] + (this.graine % 1 - .5) * .22 + (v.sali ?? 0)); if (v.speed > 4 && dt > 0 && SOULEVE.has(C.surface)) v.sali = Math.min(.35, (v.sali ?? 0) + dt * .006);
      const nv = U.uSnow.value > .3 ? clamp(U.uSnow.value * 1.1 - v.speed * .035, .22, 1) : 0; this.neige += (nv - this.neige) * Math.min(1, dt ? dt * .7 : 1); u.uNeige.value = this.mort ? 0 : this.neige; u.uVue.value = this.dedans ? 1 : 0; u.uEclat.value = Math.max(0, u.uEclat.value - dt * 6); if (this.braise > 0) { this.braise -= dt; u.uBraise.value = clamp(this.braise / 9, 0, 1); }
    }
    lampes(v, dt, pres) {
      const bat = (ctx.clock?.real ?? 0) % 1.2 < .6, on = v.alive && v.phares && !!v.driver, k = Math.min(1, dt * 12); this.clin = v.signale && v.alive && !v.driver && !this.spectral && bat ? 1 : 0; /* feux de détresse, sur tous les lieux : on reconnaît de loin l'engin qu'on peut prendre */ this.lum += ((on ? 1 : 0) - this.lum) * k; this.stop += ((v.alive && !!v.driver ? v.frein ? 1 : .22 * (v.phares ? 1 : 0) : 0) - this.stop) * k; const f = (this.u ?? this.S.u).uFeux.value; f.x = this.lum; f.y = this.stop; if (this.u) { f.z = v.alive && v.feu > 0 ? (Math.sin((ctx.clock?.real ?? 0) * 11) > 0 ? 1 : 0) : v.signale && v.alive && !v.driver && bat ? 1 : 0; f.w = v.alive && v.driver && v.corps.recule ? 1 : 0; this.u.uAig.value.z = this.lum * .5; }
      if (this.lum > .03 || this.stop > .05 || this.clin) halo.ajoute(this, v);
    }
    /** Enfonce la tôle au point touché (monde). */
    choc(v, point, normal, force) {
      if (this.spectral || !(force > 3.5)) return; const u = this.u; q.copy(v.quat).invert(); a.copy(point).sub(v.pos).applyQuaternion(q); n.copy(normal).applyQuaternion(q).normalize(); const pr = clamp((force - 3) * .011, .02, .17) * (this.T.deux ? .35 : 1), r = clamp(.34 + force * .018, .34, .75) * (this.T.masse > 5000 ? 1.3 : this.T.deux ? .5 : 1); let j = -1; for (let i = 0; i < this.nb; i++) if (c.copy(u.uBosse.value[i]).distanceTo(a) < r * .7) { j = i; break; }
      if (j >= 0) { u.uBosse.value[j].w = Math.min(.24, u.uBosse.value[j].w + pr * .5); return; } if (this.nb < NBOSSES) j = this.nb++; else { j = 0; for (let i = 1; i < NBOSSES; i++) if (u.uBosse.value[i].w < u.uBosse.value[j].w) j = i; if (u.uBosse.value[j].w > pr) return; } u.uBosse.value[j].set(a.x, a.y, a.z, pr); u.uBosseN.value[j].set(n.x, n.y, n.z, r); u.uNb.value.x = this.nb; if (force > 9 && this.T.masse > 500) { b.set(a.x * .6, this.T.taille[1] * .78, a.z * .5); this.troue(b); }
    }
    troue(p) { const u = this.u; u.uTrou.value[this.nt % NTROUS].set(p.x, p.y, p.z, 1); this.nt++; u.uNb.value.y = Math.min(NTROUS, this.nt); }
    balle(v, point) { const u = this.u ?? this.S.u; u.uEclat.value = Math.min(.5, u.uEclat.value + .22); if (this.spectral) return; q.copy(v.quat).invert(); a.copy(point).sub(v.pos).applyQuaternion(q); this.troue(a); }
    etat(k) { if (this.u) this.u.uCasse.value = clamp(.92 - k * 1.05, 0, .72); }
    epave(o) { this.mort = o; if (this.u) { this.u.uBrule.value = o ? 1 : 0; this.braise = o ? 11 : 0; this.u.uBraise.value = o ? 1 : 0; if (o) this.u.uCasse.value = 1; } else if (o) this.S.u.uEclat.value = 1; }
    neuf() { this.nb = this.nt = 0; this.lum = this.stop = 0; this.epave(false); if (this.u) { this.u.uNb.value.set(0, 0); this.u.uCasse.value = 0; this.u.uAig.value.set(0, 0, 0); } }
    vue(x) { this.dedans = x === 'dedans'; }
    libere() { this.root.removeFromParent(); tous.delete(this); for (const m of this.mats) m.dispose(); this.os.dispose(); }
  }
  const SOULEVE = new Set(['dirt', 'sable', 'grass', 'snow']); let zoom = 0;
  return {
    /** Les engins déjà sortis sont prêts. */ get ready() { return chargeTous([...new Set([...tous].map(m => m.type))]); }, /** Tous les types, en avance. */ toutLire: () => chargeTous(Object.keys(TYPES)), couleurs: t => (TEINTES[t] ?? TEINTES.berline).length, faire: (t, k = 0, s = false) => new Modele(t, k, s), nuit: () => zoom,
    update(dt) {
      halo.rend(); if (!phare) return; const E = ctx.vehicles; let v = E?.current ?? null; if (!v) { let m = 60; for (const x of E?.list ?? []) if (x.vu && x.alive && x.driver && x.phares && x.genre === 'monture' && x.dist < m) { m = x.dist; v = x; } }
      const but = v && v.phares && v.alive ? 1 : 0; phare.k = (phare.k ?? 0) + (but - (phare.k ?? 0)) * Math.min(1, dt * 8); if (!v || phare.k < .01) { phare.intensity = 0; return; } const L = LAMPES[v.type].c; phare.position.set(L[0], L[1] + .06, L[2] - .15).applyQuaternion(v.quat).add(v.pos); phare.target.position.set(0, L[1] - 2.2, L[2] - 24).applyQuaternion(v.quat).add(v.pos); phare.target.updateMatrixWorld(); phare.intensity = 150 * phare.k * (v === E.current && v.modele.dedans ? .85 : 1);
    },
    eteint() { if (phare) phare.intensity = 0; },
  };
}
/** Halos des lampes : un seul appel pour tous les engins. */
function halos(ctx) {
  const N = 144, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const P = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), K = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', P); g.setAttribute('aK', K); g.instanceCount = 0; let i = 0; const o = V(), d = V(), e = V();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aP, aK; varying vec2 vU; varying vec3 vC; void main(){ vU = position.xy; vC = aK.rgb; vec4 q = viewMatrix * vec4(aP.xyz, 1.); float l = length(q.xyz); q.xyz *= 1. - min(.3, .35 / max(l, .4)); q.xy += position.xy * aP.w * (.5 + l * .035); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 vU; varying vec3 vC; void main(){ float r = length(vU); if (r > 1.) discard; float a = exp(-r * r * 9.) * .5 + pow(1. - r, 3.) * .16 + exp(-abs(vU.y) * 26.) * pow(1. - r, 2.) * .12; gl_FragColor = vec4(vC * a, 0.); }' })); m.frustumCulled = false; m.renderOrder = 9; m.name = 'halos-engins'; ctx.scene.add(m);
  const met = (v, L, r, G, B, sens, k, x = sens < 0 ? 3 : 1.4) => { for (const l of L) { if (i >= N) return; o.set(l[0], l[1], l[2]).applyQuaternion(v.quat).add(v.pos); d.set(0, 0, sens).applyQuaternion(v.quat); e.copy(ctx.camera.position).sub(o); const dl = e.length() || 1, f = e.dot(d) / dl; if (f <= .05) continue; const w = k * Math.pow(f, x) * Math.min(1, 160 / dl); P.setXYZW(i, o.x, o.y, o.z, l[3] * (sens < 0 ? 4.2 : 2.4)); K.setXYZW(i, r * w, G * w, B * w, 1); i++; } };
  return { ajoute(M, v) { if (M.niv === 0 && M.dedans) return; const L = LAMPES[M.type], s = M.spectral; if (M.lum > .03) s ? met(v, L.av, .35, .75, 1, -1, M.lum * 1.6) : met(v, L.av, 1, .80, .52, -1, M.lum * 5); if (M.stop > .05) s ? met(v, L.ar, .3, .6, .8, 1, M.stop * .6) : met(v, L.ar, 1, .05, .03, 1, M.stop * 2.2); if (M.clin) { met(v, L.av, 1, .42, .04, -1, 8, .5); met(v, L.ar, 1, .42, .04, 1, 8, .5); } }, rend() { g.instanceCount = i; if (i) { P.needsUpdate = K.needsUpdate = true; } m.visible = i > 0; i = 0; } };
}
