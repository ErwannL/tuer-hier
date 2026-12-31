// Réalisateur : joue les plans de plans.js dans le décor vivant. Une seule scène à la fois ; tout s'arrête net quand on passe.
import * as THREE from 'three';
import { PLANS } from './plans.js'; import { Plateau } from './acteurs.js'; import { createIndices } from './indices.js';
const V3 = THREE.Vector3, lisse = k => k * k * (3 - 2 * k);
export function createScenes(ctx, game) {
  const P = new Plateau(ctx), eye = new V3(), aim = new V3(), A = new V3(), B = new V3(), œil = ctx.camera.position; let cur = null, todo = [], coeur = null;
  const indices = createIndices(ctx, game);
  const s = { // ce qu'un plan peut demander
    œil, get cote() { return indices.memoire.cote || -1; }, v: (x, y, z) => new V3(x, y, z), q: key => P.cast.get(key),
    joue: (k, id, o) => P.joue(k, id, o), objet: (...a) => P.objet(...a), masque: (...a) => P.masque(...a),
    son(name, p, delay = 0) { later(delay, () => ctx.audio.play(name, p ? { pos: new V3(p.x, p.y, p.z) } : {})); },
    eclair: t => later(t, () => { if (ctx.settings.flashes !== false) ctx.env.lightning(); }),
    /** La carabine tombe sur le béton. */
    lache(x, z) { const g = P.arme(x, 27.1, z, [0, 1.1, .3]); let y = 27.1, v = 0, r = .3, t = 0, bruit = false; todo.push({ step(dt) { t += dt; if (t < .5) return; const sol = g.sy + .045; v -= 9.8 * dt; y += v * dt; r = Math.min(Math.PI / 2, r + dt * 3.4); if (y < sol) { y = sol; if (!bruit) { bruit = true; ctx.audio.play('charg_entre', { pos: new V3(x, y, z), vol: 1.6, rate: .7 }); ctx.audio.play('imp_metal', { pos: new V3(x, y, z), vol: 1.3, rate: .6 }); } v = v < -1 ? -v * .22 : 0; } g.put(x, y, z, [0, 1.1, r]); } }); },
    tir(t) { later(t, () => { const a = P.cast.get('agenttoi'), z = P.cast.get('ciblez'); a?.body.anim.fire(); ctx.audio.play('carabine'); ctx.audio.play('carabine_coup'); if (z) ctx.post.impactFrame({ strength: .9, point: z.head, style: 'red', subject: z.body.root }); }); },
    /** Le cœur du Noyau s'éteint, sans explosion. */
    arret(t) { const l = ctx.level.lights[0]; coeur ??= { l, i: l.intensity }; const m = ctx.level.materials.core?.uniforms?.uGain; coeur.m = m; coeur.g ??= m?.value; later(t, () => { ctx.audio.play('machine_mort', { rate: .5, vol: 1.2 }); ctx.post.shock(new V3(0, 64, 0), { radius: 40, strength: .9, ms: 2200 }); ctx.post.pulse('hush', 1, 3000); let k = 1; todo.push({ step(dt) { k = Math.max(0, k - dt * .7); l.intensity = coeur.i * k; if (m) m.value = coeur.g * k; } }); }); },
  };
  function later(t, f) { todo.push({ t, f }); }
  /** Un plan qui parle attend le joueur : c'est lui qui passe à la suite (réglage « Dialogues »). Les plans muets et la phrase coupée net avancent seuls. */
  const tient = c => ctx.settings.dialogues !== 'auto' && c.p.dit !== undefined && !c.p.coupe && !!c.lignes[c.p.dit];
  function poser(i) {
    const c = cur, p = c.plans[i]; c.i = i; c.p = p; c.t = 0; todo = []; P.live.clear(); placer(p, 0); p.acte?.(s); P.coupe(); const txt = p.dit === undefined ? null : c.lignes[p.dit]; c.dur = Math.max(p.t, txt && !p.coupe ? 1 + txt.text.length * .054 : 0) / (c.vite ?? 1);
    ctx.post.clear?.(); ctx.post.state.rewind = p.rewind ?? 0; if (i) raccord(p.entre); c.on?.({ i, n: c.plans.length, ligne: txt, plan: p, dur: c.dur, tient: tient(c), entre: p.entre });
  }
  function raccord(e) {
    const { post, audio } = ctx; post.hold?.(.3);
    if (e === 'impact') { audio.play('cam_aspire', { offset: 1.05, vol: .7 }); post.impactFrame({ strength: .5, style: 'ink' }); post.pulse('speed', .5, 300); }
    else if (e === 'rembobine') { audio.play('rembobinage', { vol: .8 }); post.pulse('glitch', 1, 700); }
  }
  function placer(p, k) {
    const e = lisse(k), q = x => typeof x === 'function' ? x() : x; A.fromArray(q(p.cam[0])); B.fromArray(q(p.cam[1])); eye.lerpVectors(A, B, e); A.fromArray(q(p.vise[0])); B.fromArray(q(p.vise[1])); aim.lerpVectors(A, B, e);
    const C = ctx.camera, t = cur.t, m = (p.main ?? 1) * (ctx.settings.shake ?? 1) * .006 * eye.distanceTo(aim) ** .5; C.position.copy(eye); aim.x += (Math.sin(t * 1.13) + Math.sin(t * 2.7) * .4) * m; aim.y += (Math.sin(t * .91 + 2) + Math.sin(t * 2.3) * .35) * m; C.lookAt(aim);
    const f = p.fov[0] + (p.fov[1] - p.fov[0]) * e; if (Math.abs(C.fov - f) > .005) { C.fov = f; C.updateProjectionMatrix(); } C.updateMatrixWorld();
  }
  function fermer(comment) { const c = cur; if (!c) return; cur = null; todo = []; P.close(); if (coeur) { coeur.l.intensity = coeur.i; if (coeur.m) coeur.m.value = coeur.g; coeur = null; } ctx.post.state.rewind = 0; ctx.post.clear?.(); c.fin(comment); }
  const api = {
    get active() { return !!cur; }, get plan() { return cur?.i ?? -1; }, plateau: P, get duree() { return cur?.dur ?? 0; }, get temps() { return cur?.t ?? 0; }, indices, has: id => !!PLANS[id], plans: PLANS,
    /** Joue la scène. on(plan) prévient l'interface à chaque plan. tenir : garde le dernier plan à l'image. Promesse tenue à la fin ou quand on passe. */
    play(id, lignes, { on, tenir = false, depuis = 0 } = {}) {
      fermer('coupe'); if (!PLANS[id] || !ctx.acteurs3d) return Promise.resolve('absente');
      return new Promise(r => { let dit = false; cur = { id, plans: PLANS[id], lignes, on, tenir, t: 0, i: 0, fin: x => { if (!dit) { dit = true; r(x); } } }; P.open(); ctx.player.viewmodel.visible = false; const st = ctx.post.state; st.speed = st.scope = st.focus = st.danger = 0; st.health = 1; poser(depuis < 0 ? PLANS[id].length - 1 : depuis); });
    },
    /** Plan suivant. */
    next() { if (!cur || cur.repos) return; if (cur.i + 1 < cur.plans.length) return poser(cur.i + 1); if (cur.tenir) { cur.repos = true; cur.fin('fin'); } else fermer('fin'); },
    /** Passe tout. Avec `tenir`, saute au dernier plan. */
    skip() { if (!cur || cur.repos) return; if (!cur.tenir) return fermer('passe'); if (cur.i < cur.plans.length - 1) poser(cur.plans.length - 1); cur.repos = true; cur.fin('passe'); },
    stop() { fermer('coupe'); },
    /** Une fois par image, après le joueur. Rend vrai si la scène tient la caméra. */
    update(dt) {
      if (!cur) { indices.update(dt); return false; } const c = cur; c.t += dt; ctx.player.viewmodel.visible = false;
      for (let i = 0; i < todo.length; i++) { const x = todo[i]; if (x.step) x.step(dt); else if (c.t >= x.t) { todo.splice(i--, 1); x.f(); } }
      placer(c.p, Math.min(1, c.t / c.dur)); P.update(dt); // la caméra d'abord : les regards et le reflet la suivent
      if (c.t > .35 && c.p.rewind) ctx.post.state.rewind = Math.max(0, c.p.rewind * (1 - (c.t - .35) / .8));
      if (c.t >= c.dur && !c.repos && !tient(c)) api.next(); return true;
    },
  };
  return api;
}
