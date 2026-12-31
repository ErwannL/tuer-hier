// Réalisateur de la scène de fin : fait jouer les bobines de partition.js, tient la caméra, le point, la lumière et le montage.
import * as THREE from 'three';
import { B } from '../actors/rig.js'; import { Body } from '../actors/body.js';
import { createDecor, ECART, LIEU, LUMIERES, melange, sol } from './decor.js'; import { createOptique } from './optique.js'; import { Acteur } from './acteur.js'; import { BOBINES } from './partition.js'; import { createMasques } from './masques.js'; import { createTenue } from './tenue.js';
import { bruit, clamp, encours, fbm, geste, mix, piste, sm } from './outils.js';
const V3 = THREE.Vector3, PI = Math.PI, a = new V3(), b = new V3(), c = new V3(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), solY = (x, z, pas) => sol(x, z, pas !== false);
const quel = (K, t) => { let i = 0; while (i + 1 < K.length && K[i + 1].t <= t) i++; return i; };
const val = (K, t, d) => { if (!K) return d; const i = encours(K, t); return i < 0 ? d : K[i][1]; };
/** Étalonnage de la scène : pellicule douce, noirs un peu bleus, hautes lumières chaudes. */
const GRADE = { exp: 1.5, tint: [1, 1, 1], sat: .94, con: 1.10, lift: [.004, .005, .010], gam: [1.0, 1, .99], gain: [1.01, 1, .985], vig: .30, bloom: .085, vol: 0, ray: 0, eye: [.075, .82, 1.35] };
const TRACES = [[-2.3, -5.2], [-1.2, -6.3], [1.0, -5.0], [2.1, -5.9], [3.2, -4.6], [3.9, -6.6], [-3.4, -4.2], [.1, -7.4]];

/** Transitions d'un masque à l'autre : [effet sur celui qui part, effet sur celui qui vient, à l'envers]. */
const FX = { eclats: [1, 5], sable: [2, 4], rembobine: [4, 2, true], metal: [3, 3] };

export async function createFilm(ctx) {
  const D = createDecor(ctx), O = createOptique(ctx, D), Q7 = await createMasques(ctx, D);
  // « lui » est un seul homme et deux corps : le manteau et ses masques, puis la tenue, la tienne
  const homme = new Acteur(ctx, 'target', D.scene, solY), neuf = new Acteur(ctx, 'agent', D.scene, solY), toi = new Acteur(ctx, 'agent', D.scene, solY), tenue = createTenue(ctx, neuf, Q7), A = { lui: homme, toi }; neuf.g = homme.g; let lui = homme; const { assets, fabric } = ctx.acteurs3d;
  // --- objets portés par les personnages, sortis de leur corps : casque, armes
  const seul = (ch, os) => { const o = new Body(assets[ch], { fabric, weapon: false, emit: 2 }), an = o.anim; an.hide.fill(1); an.hide[os] = 0; D.scene.add(o.root); o.root.visible = false; return { o, pose(x, y, z, rx, ry, rz) { o.root.visible = true; an.p[os].set(x, y, z); an.q[os].setFromEuler(e.set(rx, ry, rz)); o.flush(); }, poseQ(p, Q) { o.root.visible = true; an.p[os].copy(p); an.q[os].copy(Q); o.flush(); }, cache() { o.root.visible = false; }, dispose() { o.dispose(); } }; };
  const casque = seul('agent', B.head), casque2 = seul('agent', B.head), arme = seul('agent', B.weapon), jumelle = seul('agent', B.weapon);
  const traces = TRACES.map(([x, z], i) => { const o = new Body(assets.agent, { fabric, spectral: true, color: 0x9fd8e6, weapon: i % 3 === 0 }); D.scene.add(o.root); o.root.visible = false; o.echo.mesh.visible = false; for (const m of o.meshes) m.geometry = assets.agent.lods[1]; o.x = x; o.z = z; o.st = { x, y: 0, z, yaw: Math.atan2(-(0 - x), -(-1 - z)), pitch: 0, vx: 0, vy: 0, vz: 0, ground: true }; return o; });
  let passant = null;
  const LP = { ...LIEU }, P = { lui, toi, mainG: new V3(), mainD: new V3(), nuque: new V3(), anneau: new V3(), buste: new V3(), cote: new V3(), siege: new V3(0, .50, -.02), face: new V3(), menton: new V3(), lampe: D.lampe, fenetre: new V3(...LIEU.fenetre), chaise: new V3(0, .5, -ECART), chaise0: new V3(.35, .25, -.35), tour: new V3(-.6, 4.2, -8), tour2: new V3(.6, 3.4, 6), casque: new V3(.36, .15, -1.10), mains: new V3(0, .84, -.92), arme: new V3(-.05, .62, -1.55), arme2: new V3(-.74, .48, -.80), toi0: new V3(.9, 1.4, 3) };
  for (const x of [homme, neuf, toi]) x.cibles = P;
  // --- état du montage
  const C = ctx.camera, S = { on: false, b: null, id: '', t: 0, plan: -1, dit: -1, L: {}, stable: false, noir: 0, lx: 0, ly: 0, vlx: 0, sens: 0, main: 0, hold: 0 }, F = { lui: new V3(), toi: new V3(), cl: new V3(), ct: new V3() }, aim = new V3(), foy = { v: 2 }, cb = {};
  const film = { scene: D.scene, optique(cible, prof, cam, w, h) { S.vu = true; O.rendre(cible, prof, cam, w, h); }, grade: GRADE, arme: false };
  function entre(id, t = 0) {
    const N = S.b = BOBINES[id]; S.id = id; S.t = t; S.plan = -1; S.dit = N.dits.filter(d => d[0] < t).length - 1; S.L0 = { ...S.L }; lui = N.tenue ? neuf : homme; A.lui = P.lui = lui; (N.tenue ? homme : neuf).root.visible = false; S.cube = 0; lui.root.visible = true; toi.root.visible = !N.toi.absent; lui.donne(N.lui); if (!N.toi.absent) toi.donne(N.toi); if (!N.toi.pos && !N.toi.absent) toi.place(0, -ECART, PI); if (!N.lui.pos) lui.place(0, 0, 0); for (const x of [casque, casque2, arme, jumelle]) x.cache(); for (const o of traces) if (!N.traces) o.root.visible = false; if (passant) passant.root.visible = false;
    D.chaises[1].position.set(0, solY(0, -ECART, false) - .012, -ECART); D.chaises[1].rotation.y = PI + .06; etat(N, t, true); for (const x of [lui, toi]) if (x.root.visible) x.saute(t); reperes(); lumiere(N, t); cb.bobine?.(id, t); ctx.post.clear();
  }
  function etat(N, t, net) {
    for (const k in A) { const K = N[k], x = A[k]; if (K.absent) continue; if (K.sort !== undefined && t > K.sort) x.root.visible = false; if (k === 'lui' && !N.tenue) { const m = val(K.masque, t, 'porte'); if (m !== x.masque) { x.masque = m; x.gk = 0; } } else { const an = x.body.anim, w = val(K.armeP, t, false); an.weapon = w; an.hide[B.weapon] = w ? 0 : 1; } }
    if (N.casques && t > N.casques) { const y = z => solY(.42, z, false); casque.pose(.40, y(-.62) + .135, -.62, .10, 2.3, .06); casque2.pose(.55, y(-.95) + .135, -.95, .06, 1.75, -.05); } else { casque.cache(); casque2.cache(); }
    if (val(N.toi.armeG, t, false)) { const y = toi.pos.y; arme.pose(-.02, y + .635, -ECART + .33, -.02, 1.42, 1.50); } else arme.cache();
    if (val(N.arme2, t, false)) { const y = LIEU.table[1]; arme.pose(LIEU.table[0] + .07, y + .042, LIEU.table[2] + .150, 0, 1.36, PI / 2); } if (val(N.arme2, t, true) === false) arme.cache();
    if (N.dos) D.chaises[1].rotation.y = .10; if (N.chaise2 && val(N.chaise2, t, 0)) { D.chaises[1].position.set(1.02, solY(1.02, .05, false) - .012, .05); D.chaises[1].rotation.y = -.05; }
    // traces : elles arrivent dans la poussière, puis s'en vont, chacune à sa vanne
    if (N.traces) { const [K0, K1] = N.traces, pars = K1?.[2] === 'partent'; for (let i = 0; i < traces.length; i++) { const o = traces[i], s = o.st, u = t - K0[0] - i * .55 * (K0[1] ? 1 : 0), w = pars ? Math.max(0, t - K1[0] - i * .32) : 0, venu = K0[1] ? geste(u / 4.4) : 1; if (u < 0) { o.root.visible = false; continue; } const d = (1 - venu) * 5.5, an = i / traces.length * 5.2 - 2.6, v = Math.min(1.5, w * 1.4), g = Math.max(0, w - .5) * 1.4, px = s.x, pz = s.z; s.x = o.x * (1 + d * .12) + Math.sin(an) * g; s.z = o.z - d - Math.abs(Math.cos(an)) * g; s.y = solY(s.x, s.z, false); s.vx = (s.x - px) * 60; s.vz = (s.z - pz) * 60; if (w > .2) s.yaw += Math.atan2(Math.sin(Math.atan2(-Math.sin(an), Math.abs(Math.cos(an))) - s.yaw), Math.cos(Math.atan2(-Math.sin(an), Math.abs(Math.cos(an))) - s.yaw)) * .06; if (net || Math.hypot(s.vx, s.vz) > 4) s.vx = s.vz = 0; o.root.visible = true; o.root.position.set(s.x, s.y, s.z); o.u.uAlpha.value = sm(0, 2.5, u) * (1 - sm(3.4, 7, w)); o.u.uTime.value = t; o.anim.look = a.copy(toi.head).sub(o.root.position).setY(-.2); o.anim.update(1 / 60, s, solY); o.flush(); } }
    if (N.passant) { passant ??= (() => { const x = new Acteur(ctx, 'agent', D.scene, solY); x.cibles = P; return x; })(); const K = N.passant, on = t > K[0][0]; passant.root.visible = on; if (on && !passant.part) { passant.donne({ pos: K, assis: [[0, 0]], regard: [[0, 'lui', .6]], buste: [[0, [.05, 0, 0]]], tete: [[0, [0, 0, 0]]], mains: [[0, 'debout']] }); passant.assis = 0; passant.body.anim.weapon = true; passant.body.anim.hide[B.weapon] = 0; passant.saute(t); } }
    lui.brulure.value = N.lui.brule === true ? 1 : N.lui.brule ? piste(N.lui.brule, t) : 0; toi.brulure.value = 1; toi.body.anim.hide[B.head] = 0;
    if (N.tenue) { const E = S.pieces ??= {}; for (const k in E) delete E[k]; for (const k in N.pieces ?? {}) E[k] = piste(N.pieces[k], t); tenue.etat(E); }
  }
  /** Masques de la bobine : celui qu'il porte, celui qui part, et ce que fait la matière entre les deux. */
  const E1 = new THREE.Matrix4().makeTranslation(0, 1.70, 0).scale(a.setScalar(.95)).multiply(new THREE.Matrix4().makeTranslation(0, -1.70, 0)), pq = new THREE.Quaternion(), pp = new V3();
  function masques(N, t) {
    Q7.cache(); Q7.temps(t); Q7.tout.visiere.u.uLed.value.w = N.led ? piste(N.led, t) : 5; const x = homme, b = x.body, pos = x.pos;
    if (N.miroirPose) { const [px, py, pz, rx, ry, rz] = N.miroirPose; pq.setFromEuler(e.set(rx, ry, rz)); pp.set(0, 1.674, -.08).applyQuaternion(pq).negate().add(a.set(px, py, pz)); if (t < (N.miroirPose[6] ?? 1e9)) { Q7.pose('miroir', pp, pq); Q7.partage.uFace.value.set(0, 0, -1).applyQuaternion(pq); reflets([px, py, pz], [neuf.root]); } // sa tenue lit ce même cube : elle ne peut pas s'y refléter
     }
    if (N.tenue) { const an = neuf.body.anim; if (val(N.cagoule, t, false)) { pq.copy(an.q[B.head]); pp.set(0, 1.60, 0).applyQuaternion(pq).negate().add(an.p[B.head]).add(neuf.pos); Q7.pose('cagoule', pp, pq).o.matrix.multiply(E1); }
      if (N.boucle) { const k = piste(N.boucle, t); if (t > N.boucle[0][0] && t < N.boucleFin) { pq.copy(an.q[B.chest]).multiply(q.setFromEuler(e.set(0, -.62, 0))); pp.set(.150, -.045, -.112).applyQuaternion(an.q[B.chest]).add(an.p[B.chest]).add(neuf.pos); P.cote.copy(pp); Q7.pose('bouclef', pp, pq); a.set(0, .030 * (1 - k), .006 * Math.sin(k * Math.PI)).applyQuaternion(pq).add(pp); Q7.pose('boucleh', a, pq); } }
      if (!S.cube || t > (N.moi ?? 0) && (S.pair = !S.pair)) { Q7.partage.uFace.value.copy(neuf.dirTete); reflets(neuf.oeil, [neuf.root], !S.cube); } return; }
    if (N.lui.absent || !homme.root.visible) return; const K = N.lui.masques ?? [[0, 'platre']], i = Math.max(0, encours(K, t)), [t0, nom, fx, dur = 1] = K[i], k = fx ? clamp((t - t0) / dur) : 1, av = K[i - 1]?.[1], sur = x.masque;
    Q7.vide(b, pos);
    Q7.face(b.anim.q[B.head]);
    if (fx === 'main') { Q7.met(nom, b, pos, 'tete', 0, 0, mix(.93, 1, sm(.25, .6, k))); if (sur !== 'absent') Q7.met(av, b, pos, sur === 'porte' ? 'tete' : 'main'); }
    else if (FX[fx] && k < 1) { const [f1, f2, inv] = FX[fx]; if (fx === 'metal') { if (k < .5) Q7.met(av, b, pos, 'tete', 3, sm(0, 1, k * 2) * 1); else Q7.met(nom, b, pos, 'tete', 3, 1 - sm(0, 1, k * 2 - 1)); } else { const q1 = inv ? 1 - k : k; Q7.met(av, b, pos, 'tete', f1, q1); Q7.met(nom, b, pos, 'tete', f2, q1); } }
    else if (!(sur === 'absent' && nom === 'platre')) Q7.met(nom, b, pos, sur === 'porte' || nom !== 'platre' ? 'tete' : 'main');
    if (nom === 'miroir' || fx === 'metal' && k < 1 || K[i + 1]?.[2] === 'metal' && K[i + 1][0] - t < .5) reflets(pp.set(0, .074, -.10).applyQuaternion(b.anim.q[B.head]).add(b.anim.p[B.head]).add(pos), [homme.root], !S.cube);
  }
  /** Le cube est fait en entier au premier passage, puis une face par image vraiment affichée : dedans, on ne voit que ce qui bouge. */
  function reflets(p, cache, tous = !S.cube) { if (!tous && !S.vu) return; S.vu = false; const v = toi.root.visible; if (!S.b.toi.absent) toi.root.visible = true; Q7.reflete(a.isVector3 && p.isVector3 ? p : c.fromArray(p), cache, tous); toi.root.visible = v; S.cube = 1; }
  function lumiere(N, t) {
    const K = N.lum, i = Math.max(0, encours(K, t)), to = LUMIERES[K[i][1]], de = i ? LUMIERES[K[i - 1][1]] : S.L0?.lampe !== undefined ? S.L0 : to, k = K[i][2] ? sm(0, 1, (t - K[i][0]) / K[i][2]) : 1; melange(de, to, k, S.L); if (N.fenetre) S.L.fenetre *= piste(N.fenetre, t); if (N.lampe) { let v = piste(N.lampe, t); if (ctx.settings.flashes === false) v = !N.barrage || t < N.barrage[0] ? v : t < N.barrage[1] ? 1 : piste(N.lampeDouce, t); S.L.lampe *= v; S.L.contreT *= mix(N.eteint ?? .35, 1, Math.min(1, v)); S.L.contreD *= mix(N.eteint ?? .35, 1, Math.min(1, v)); S.L.reflets *= mix(N.eteint ?? .35, 1, Math.min(1, v)); S.L.voute *= mix(.6, 1, Math.min(1, v)); } { const k = N.plans[quel(N.plans, t)].k; if (k) for (const n in k) S.L[n] *= k[n]; }
    const sT = D.lampes.contreT; if (N.dos) { sT.position.set(...N.dos[0]); sT.target.position.set(...N.dos[1]); } else { sT.position.set(-7.6, 4.6, -26); sT.target.position.set(.2, .9, .6); }
    if (N.phares) { const x = piste(N.phares, t); D.lampes.contreD.target.position.set(mix(-7, .2, geste((t - 17) / 5)), 1.1, -1.2); D.lampes.contreD.position.set(-4.5, 1.1, -7.5); S.L.contreD = 1.35 * x; S.L.froid = [1, .86, .62]; } else { const p = N.lum[0][1] === 'nuit' && val(N.lum, t) === 'aube'; D.lampes.contreD.position.set(p ? 9 : 2.5, p ? 2.6 : 3.3, p ? -3 : 6.4); D.lampes.contreD.target.position.set(0, p ? .3 : .9, p ? -.8 : -1.2); }
    const qui = D.vitre.material.uniforms.uQui.value; if (N.qui) { const v = piste(N.qui, t, S.q ??= [0, 0, 0, 0]); qui.set(v[0] + fbm(t * .5, 3) * .012, v[1], v[2], v[3] + fbm(t * .6, 9) * .08); }
  }
  /** Un point d'un plan : fixe, ou accroché à une tête avec le retard d'un cadreur. */
  const point = (p, ref, o) => typeof p[0] === 'string' ? o.copy(ref[p[0]] ?? P[p[0]]).add(b.set(p[1], p[2], p[3])) : o.fromArray(p);
  const dist = (n, t, pl) => { if (typeof n === 'number') return n; if (Array.isArray(n)) { const k = geste((t - pl.t - n[2]) / n[3]), d = x => typeof x === 'number' ? x : dist(x, t, pl); return 1 / mix(1 / d(n[0]), 1 / d(n[1]), k); } const x = P[n]; return C.position.distanceTo(x.oeil ?? x); };
  function camera(dt) {
    const N = S.b, t = S.t, i = quel(N.plans, t), p = N.plans[i], coupe = i !== S.plan; if (coupe) { S.plan = i; cb.plan?.(p, i); ctx.post.clear(); } // un plan nouveau n'hérite d'aucune image de l'ancien
    const fin = N.plans[i + 1]?.t ?? (Number.isFinite(N.duree) ? N.duree : p.t + 24), k = geste(clamp((t - p.t) / (fin - p.t)) * .86 + .07), kl = dt => 1 - Math.exp(-dt);
    for (const n of ['lui', 'toi']) { const h = A[n].head; if (coupe) { F[n].copy(h); F[n === 'lui' ? 'cl' : 'ct'].copy(h); } else { F[n].lerp(h, kl(dt * 4.5)); F[n === 'lui' ? 'cl' : 'ct'].lerp(h, kl(dt * .9)); } }
    const lent = { lui: F.cl, toi: F.ct }; if (p.pov) { c.copy(A[p.pov].oeil); if (coupe) foy.p = c.clone(); foy.p.lerp(c, coupe ? 1 : kl(dt * 9)); C.position.copy(foy.p); } else { point(p.cam[0], lent, a); point(p.cam[1], lent, c); C.position.lerpVectors(a, c, k); }
    point(p.vise[0], F, a); point(p.vise[1], F, c); aim.lerpVectors(a, c, k);
    // caméra à l'épaule : dérive lente, souffle du cadreur, micro-tremblement ; même angle ressenti quelle que soit la focale
    const f = mix(p.f[0], p.f[1], k), m = (p.main ?? .5) * (ctx.settings.shake ?? 1) * (matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1), u = 45 / f, d = C.position.distanceTo(aim), R = S.reel; C.position.x += fbm(R * .33, 101) * .012 * m; C.position.y += fbm(R * .41, 103) * .010 * m + Math.sin(R * 1.55) * .0018 * m;
    aim.x += (fbm(R * .52, 107) * .016 + bruit(R * 5.7, 109) * .0010) * m * u * d; aim.y += (fbm(R * .47, 113) * .013 + bruit(R * 6.3, 127) * .0010) * m * u * d; aim.z += fbm(R * .43, 131) * .012 * m * u * d; C.up.set(fbm(R * .23, 137) * .010 * m, 1, 0); C.lookAt(aim); C.up.set(0, 1, 0);
    if (p.libre) { C.rotateY(-S.lx); C.rotateX(-S.ly); }
    const o = D.objectif, z = dist(p.net, t, p); if (coupe) foy.v = 1 / z; else foy.v += (1 / z - foy.v) * kl(dt * 6); o.foyer = 1 / foy.v * (1 + fbm(R * .7, 139) * .008); o.focale = f; o.ouverture = p.n; const W = Math.max(C.aspect, 1.5), h = 18 / f, fov = 2 * Math.atan(h / W * (1 + (1 / foy.v - 1.5) * -.004)) * 180 / PI; if (Math.abs(C.fov - fov) > .002) { C.fov = fov; C.updateProjectionMatrix(); } C.updateMatrixWorld();
    const cache = p.pov ? p.pov : p.cache; for (const n of ['lui', 'toi']) if (!N[n].absent && !(N[n].sort !== undefined && t > N[n].sort)) A[n].root.visible = cache !== n; film.arme = !!p.libre && !!S.armeVue;
  }
  /** Points que la caméra peut suivre sur la tenue. */
  function reperes() { const an = lui.body.anim, p = lui.pos, os = (o, i, x, y, z) => o.set(x, y, z).applyQuaternion(an.q[i]).add(an.p[i]).add(p); os(P.mainG, B.fingAL, 0, 0, 0); os(P.mainD, B.fingAR, 0, 0, 0); os(P.nuque, B.head, 0, .005, .115); os(P.anneau, B.chest, 0, .09, .21); os(P.buste, B.chest, 0, .08, -.13); os(P.face, B.head, 0, .085, -.125); os(P.menton, B.head, -.034, .012, -.128); }
  const cone = new THREE.Frustum(), vue = new THREE.Matrix4(), boule = new THREE.Sphere(new V3(), 1.35);
  /** Une carte d'ombre n'est refaite que si sa lampe brûle et que l'acteur qu'elle éclaire est dans le champ. La première fois, toujours : sans carte, la carte graphique refuse de dessiner. */
  function ombres() {
    C.updateMatrixWorld(); cone.setFromProjectionMatrix(vue.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); const l = D.lampes;
    for (const s of D.spots) s.shadow.autoUpdate = !s.shadow.map || s.intensity > .01;
    for (let i = 0; i < 2; i++) { const s = i ? l.cle2 : l.cle, x = i ? toi : lui; boule.center.copy(x.pos); boule.center.y += .85; const vu = cone.intersectsSphere(boule); s.shadow.autoUpdate = !s.shadow.map || s.intensity > .01 && vu;  }
  }
  /** Le temps avance, sauf si la phrase suivante (ou la fin de la bobine) effacerait une phrase que personne n'a eu le temps de lire : S.lu, donné par l'interface. */
  function retient(N, t, dt) { const n = t + dt; if (S.reel >= (S.lu ?? 0)) return n; const s = N.dits[S.dit + 1]?.[0] ?? N.duree; return Number.isFinite(s) && n >= s ? Math.max(t, s - 1e-3) : n; }
  const api = {
    /** Prochain moment à voir après t : une phrase ou un plan. null : fin de la bobine. */
    apres(t = S.t) { const N = S.b, L = [...N.dits.map(d => d[0] - .15), ...N.plans.map(p => p.t)].filter(x => x > t + .6 && x < N.duree - .2); return L.length ? Math.min(...L) : null; },
    D, S, A, film, bobines: BOBINES, acteurs: () => ({ lui: A.lui, toi: S.b.toi.absent ? null : toi, passant, ...Object.fromEntries(S.b.traces ? traces.map((o, i) => ['trace' + i, o]) : []) }), sol: solY, get active() { return S.on; }, get choix() { return S.on && !!S.b.choix; },
    /** cb : { dit(qui, texte, s), plan, bobine, noir(k), choix(), fin(), brule }. */
    ouvre({ stable = false, depuis = 'ouverture', t = 0, ...o } = {}) { Object.assign(cb, o); S.on = true; S.stable = stable; S.reel = 0; S.L = {}; S.L0 = null; S.lx = S.ly = 0; ctx.post.film = film; C.near = .04; C.updateProjectionMatrix(); entre(depuis, t); camera(1); },
    ferme() { if (!S.on) return; S.on = false; ctx.post.film = null; C.near = .06; C.updateProjectionMatrix(); ctx.post.clear(); },
    va(id, t = 0) { entre(id, t); camera(1); },
    /** Joueur : regard libre dans un cône, pendant le choix. x, y en radians. */
    regarde(x, y) { S.lx = clamp(S.lx + x, -.62, .62); S.ly = clamp(S.ly + y, -.30, .34); },
    /** Dernière image tenue derrière le panneau de fin : le temps du jeu s'arrête, l'air et la caméra continuent. */
    fige(on) { S.fige = on; },
    /** 0..1 : la pression sur « poser ». Il a déjà fini le geste quand tu le commences. */
    pose(k) { S.hold = k; },
    update(dt) {
      if (!S.on) return; const N = S.b; dt = Math.min(dt, .06); S.reel += dt; if (!S.fige) S.t = retient(N, S.t, dt); const t = S.t;
      while (S.dit + 1 < N.dits.length && N.dits[S.dit + 1][0] <= S.t) { const d = N.dits[++S.dit]; cb.dit?.(d[1], d[2], d[3]); }
      etat(N, t); const J = lui.part; if (N.choix) { // miroir en avance : il tourne la tête avec toi, et ses mains s'ouvrent avant les tiennes
        S.vlx += ((S.lx - (S.px ?? S.lx)) / Math.max(dt, .001) - S.vlx) * .2; S.px = S.lx; S.av = mix(S.av ?? 0, (S.lx + S.vlx * .28) * .55, 1 - Math.exp(-dt * 7)); (S.tete ??= J.tete[0][1])[0] = -S.av; J.tete = [[0, S.tete]]; const h = Math.min(1, S.hold * 2.2); S.hv = mix(S.hv ?? 0, h, 1 - Math.exp(-dt * 9)); J.mains = N.lui.mains; if (S.hv > .02) J.buste = [[0, [mix(.18, .30, S.hv), 0, 0]]]; }
      lui.update(dt, t); if (!N.toi.absent) toi.update(dt, t); if (passant?.root.visible) passant.update(dt, t); reperes(); lumiere(N, t); D.eclaire(S.L, dt); masques(N, t); camera(dt); ombres(); S.noir = S.fige ? 0 : N.noir ? piste(N.noir, t) : 0; cb.noir?.(S.noir); D.scene.updateMatrixWorld();
      if (t >= N.duree && !S.fige) cb.suite?.(S.id);
    },
    dispose() { api.ferme(); O.dispose(); D.dispose(); tenue.dispose(); Q7.dispose(); for (const x of [homme, neuf, toi, casque, casque2, arme, jumelle, passant, ...traces]) x?.dispose(); },
  };
  return api;
}
