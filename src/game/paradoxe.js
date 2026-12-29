// Paradoxes : les traces refont leurs explosions, leurs meurtres, leurs bris ; toucher à l'une d'elles réécrit le reste, et le monde le montre.
// Le calcul est dans causalite.js (pur). Ici : ce qui arrive vraiment, à l'heure dite, et la réaction en chaîne quand l'avenir change.
import * as THREE from 'three';
import { derouler, difference, poids, aval } from './causalite.js'; import { fantomeDe } from './rejeu.js'; import { missionOf } from './missions/index.js'; import { VEHICULES } from '../world/layout.js'; import { ENNEMI, FANTOME, VIOLET } from '../world/couleurs.js';

const ATTENTE = .36, PAS = .17, GLACE = new THREE.Color(FANTOME).multiplyScalar(4.6), DANGER = new THREE.Color(ENNEMI).multiplyScalar(5.5), OS = new THREE.Color(4.4, 4, 3.3), VIO = new THREE.Color(VIOLET).multiplyScalar(5), // bleu : l'acte d'une trace ; rouge : ça va te sauter au nez ; blanc os : une vie qui se perd (le rouge ferait croire à un ennemi)
  PREAVIS = 4;
const v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), engin = k => /^(vehicule|roule):/.test(k), ENGINS = { berline: ['La berline', 'intacte'], '4x4': ['Le tout-terrain', 'intact'], moto: ['La moto', 'intacte'], camion: ['Le camion', 'intact'], motoneige: ['La motoneige', 'intacte'] };
const nomProp = k => engin(k) ? ENGINS[VEHICULES.find(v => v.id === k.split(':')[1])?.type] ?? ['L’engin', 'intact'] : k.startsWith('bonbonne') ? ['La bonbonne', 'intacte'] : ['Le fût', 'intact'];
const NOMS = { drone: 'Le drone', turret: 'La tourelle' };

export function createParadoxe(ctx, game) {
  const { events: ev, clock, player, vfx, post, scene } = ctx, S = game.state, hud = ctx.ui.hud, vivant = () => ctx.level.vivant, objet = k => engin(k) ? ctx.vehicles.objet(k) : vivant().objet(k), sauter = (x, n, par) => x.corps ? ctx.vehicles.sauter(x, par, n) : vivant().sauter(x, n, par);
  let plan = derouler([]), casse = new Map(), morts = new Map(), gardes = new Map(), postes = new Map(), bris = new Set(), vus = new Set(), rec = () => null, base = null, origine = null, due = 0, cause = null, dernierFut = null, chaine = [], pas = 0, tic = 0, n = 0, fissure = 0, secousse = 0, gel = 0, gelMax = 1, manques = new Set(), ondes = [], ditA = -9; const lies = new Map();
  const solo = () => S.mode && S.mode !== 'multi', monde = { get casse() { return casse; }, get morts() { return morts; }, get manques() { return manques; }, existe: (a, k) => a === 'x' ? k.startsWith('roule:') || !!objet(k) : gardes.has(k) };
  S.paradoxe = { total: 0, max: 0 };

  // ---------- repères dans le monde : anneaux d'heure et fils de causalité ----------
  const groupe = new THREE.Group(); groupe.name = 'paradoxes'; scene.add(groupe);
  const matiere = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const gA = new THREE.RingGeometry(.93, 1, 48), gF = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, .5, 0);
  const pool = (k, g) => Array.from({ length: k }, () => { const m = new THREE.Mesh(g, matiere(GLACE)); m.visible = false; m.renderOrder = 8; m.frustumCulled = false; groupe.add(m); return m; }), anneaux = pool(6, gA), fils = pool(8, gF);
  function fil(a, b, c) { const m = fils.reduce((x, y) => (y.t0 ?? -9) < (x.t0 ?? -9) ? y : x); m.t0 = clock.real; m.visible = true; m.position.copy(a); v.subVectors(b, a); m.l = v.length(); m.quaternion.setFromUnitVectors(UP, v.divideScalar(m.l || 1)); m.material.color.copy(c); }

  /** Où se trouve la chose qui change. */
  function lieu(x) { if (x.sorte === 'prop') return objet(x.id)?.c.clone() ?? null; const a = x.sorte === 'garde' ? gardes.get(x.id) : x.id.actor; return a ? a.pos.clone().setY((a.fallPos ?? a.pos).y + 1) : null; }
  function dit(x) {
    if (x.sorte === 'prop') { const [a, etat] = nomProp(x.id), nom = x.c ? a + (etat === 'intact' ? ' voisin' : ' voisine') : a; return x.sauve ? [`${nom} saute`, `${nom} reste ${etat}`] : [`${nom} reste ${etat}`, `${nom} va sauter`]; }
    if (x.sorte === 'garde') { const a = gardes.get(x.id), nom = NOMS[a?.kind] ?? 'Le garde', mort = a?.kind === 'turret' ? 'détruite' : a?.kind === 'drone' ? 'détruit' : 'mort'; return x.sauve ? [`${nom} est ${mort}`, a?.kind === 'guard' ? `${nom} est vivant` : `${nom} marche encore`] : [a?.kind === 'guard' ? `${nom} est vivant` : `${nom} marche encore`, `${nom} va tomber`]; }
    if (x.sorte === 'course') return x.id.time > clock.t && !x.id.doomed ? [`${x.id.label} tue la cible`, 'La cible est encore à toi'] : [`${x.id.label} a couru`, `${x.id.label} n’a jamais couru`]; const l = x.id.label; return x.sauve ? [`${l} meurt`, `${l} survit`] : [`${l} survit`, x.garde ? `${l} : le garde va l’abattre` : `${l} va mourir`];
  }

  // ---------- calcul ----------
  function calcule() {
    if (!solo()) return new Map(); plan = derouler(S.ghosts, monde); for (const g of S.ghosts) g.poids = g.alive ? poids(S.ghosts, monde, g, plan) : 0; for (const g of S.ghosts) g.actor.poids = g.poids;
    const d = new Map(); for (const [g, f] of plan.traces) if (g.alive) d.set(g, f); return d;
  }
  /** Le joueur vient de changer quelque chose : on garde l'avenir d'avant, on compare un instant plus tard. */
  function choc(p) { if (!solo() || S.phase !== 'run') return; if (!base) { base = plan; origine = p?.clone() ?? player.pos.clone(); due = clock.real + ATTENTE; } }
  function compare() {
    const g = morte, L = difference(base, derouler(S.ghosts, monde)); base = null; morte = null; if (g) L.unshift({ sorte: 'course', id: g, sauve: true, t: clock.t }); if (!L.length) return; if (!chaine.length && clock.real - tic > 1.2) { n = reel = 0; hud.paradoxe(0); pas = clock.real; }
    let de = origine; for (const x of L) { const p = lieu(x); chaine.push({ x, de, p }); if (p) de = p; }
  }
  // ---------- course effacée : une trace abattue emporte tout le reste de son parcours ----------
  const SOUFFLE = .1, NOEUDS = 11, DISCRET = new Set(['alarme', 'silence', 'ombre', 'filature', 'temoin', 'epargne', 'cloche', 'signal']), courses = []; let morte = null, reel = 0;
  /** Points de passage de la trace, de l'endroit où elle tombe jusqu'au bout de sa course ; s'il n'en reste presque rien, ceux qu'elle vient de faire, à rebours. */
  function parcours(A) {
    if (!A?.play || A.traj) return []; const o = {}, dep = A.pos.clone(), suivre = (de, a) => { const L = [], s = Math.sign(a - de) * .2; let x = null, long = 0; if (!s) return L; for (let q = de; s > 0 ? q < a : q > a; q += s) { A.play.at(q, o); const p = new THREE.Vector3(o.x, o.y + .9, o.z); if (x && p.distanceTo(x) < .8) continue; if (x) long += p.distanceTo(x); L.push({ p, long }); x = p; } return L; };
    const t = Math.max(0, clock.t - (A.lag ?? 0)), T = Math.min(A.time, 600); let L = suivre(t, T); if ((L.at(-1)?.long ?? 0) < 12) { const R = suivre(Math.min(t, T), 0); if ((R.at(-1)?.long ?? 0) > (L.at(-1)?.long ?? 0)) L = R; } const tout = L.at(-1)?.long ?? 0, pas = Math.max(4.5, tout / NOEUDS), P = []; let vu = 0;
    for (const e of L) if (e.long >= vu + pas || e === L.at(-1) && P.length && e.p.distanceTo(P.at(-1)) > 2) { P.push(e.p); vu = e.long; } if (!P.length) P.push(dep.setY(dep.y + 1)); return P;
  }
  /** par : 'player' quand c'est le joueur qui l'a abattue ; rejouée, la course saute aussi, sans rien toucher de plus. */
  function efface(g, par) {
    const A = g.actor, P = parcours(A); if (!P.length) return; const de = A.pos.clone(); de.y += 1; courses.push({ P, i: 0, at: clock.real + .3, de, moi: par === 'player', violet: !!A.violet }); if (courses.length > 3) courses.shift(); if (par === 'player') morte = g;
  }
  /** Un fût sur le passage part pour de vrai, sauf s'il toucherait le joueur, la cible ou une autre trace, ou si la mission demande le silence. */
  function amorce(p) {
    if (!solo() || S.finale || DISCRET.has(S.mode === 'career' && missionOf(S.chapter, S.loop)?.type)) return false; for (const x of vivant()?.objets ?? []) { if (x.type !== 'fut' && x.type !== 'bonbonne' || x.etat?.mort || x.arrache || casse.has(x.id) || x.c.distanceTo(p) > 7.5 || x.c.distanceTo(player.pos) < 10) continue; if (ctx.actors.list.some(a => a.alive && a.kind !== 'guard' && a.kind !== 'drone' && a.kind !== 'turret' && a.pos.distanceTo(x.c) < 9)) continue; fil(p, x.c, DANGER); sauter(x, 0); return true; } return false;
  }
  function deroule(now) {
    for (let j = courses.length - 1; j >= 0; j--) { const C = courses[j]; if (now < C.at) continue; const p = C.P[C.i], fin = C.i === C.P.length - 1, k = C.i / C.P.length, c = C.violet ? VIO : GLACE, rgb = C.violet ? [.75, .4, 1] : [.5, .9, 1], d = p.distanceTo(player.pos); C.at = now + SOUFFLE;
      fil(C.de, p, c); vfx.shockwave?.(p, { radius: fin ? 7 : 2.6 + k * 2, strength: fin ? 1 : .55 }); vfx.sparks?.(p, UP, { n: fin ? 90 : 34, speed: fin ? 11 : 7, spread: 1.4, life: 1, rgb, size: .011, grav: 5 }); post.pulse?.('glitch', Math.max(.15, .5 - d * .008), 160);
      if (C.moi && amorce(p)) { /* le fût fait le bruit et le feu */ } else if (fin || C.i % 2 === 0) vfx.explosion?.(p, fin ? 4.6 : 2.2 + k); ev.emit('courseSaute', { point: p.clone(), radius: fin ? 5 : 3, fin, n: C.i });
      player.addShake?.(Math.max(0, (fin ? .55 : .22) * (1 - d / 60))); if (fin && C.moi) { post.impactFrame?.({ strength: .8, point: p, style: 'invert' }); post.fracture?.(d < 40 ? p : player.pos, { radius: 12, strength: .9, ms: 1900 }); vfx.anomalies?.eclair?.(S.ghostKills * 5 + S.loop); }
      C.de = p; if (++C.i >= C.P.length) courses.splice(j, 1); }
  }
  /** Un maillon de la chaîne : son fil, son choc, sa ligne à l'écran. */
  function maillon({ x, de, p }) {
    n++; tic = clock.real; if (x.sorte !== 'course') { reel++; S.paradoxe.total++; S.paradoxe.max = Math.max(S.paradoxe.max, reel); } fissure = Math.min(1, fissure + .11); hud.paradoxe(n, dit(x)); ev.emit('paradoxe', { n, sorte: x.sorte, sauve: x.sauve, point: p });
    post.pulse?.('glitch', Math.min(1, .45 + n * .13), 260 + n * 70); if (p) { fil(de, p, x.sauve ? GLACE : OS); if (x.sorte === 'trace') x.id.actor.secoue(3); post.shock?.(p, { radius: 3 + n * .8, strength: .5 + n * .1, ms: 480 }); vfx.shockwave?.(p, { radius: 2 + n * .4, strength: .5 }); vfx.sparks?.(p, UP, { n: 30, speed: 5, spread: 1.2, life: .8, rgb: x.sauve ? [.5, .9, 1] : [1, .92, .78], size: .009, grav: x.sauve ? -6 : 9 }); }
    if (n === 1) suspend(.8); else suspend(.45); player.addShake?.(.12 + n * .05);
    if (n === 3) { post.impactFrame?.({ strength: .7, point: p ?? undefined, style: 'invert' }); post.fracture?.(p ?? player.pos, { radius: 9, strength: .8, ms: 1600 }); }
    if (n === 5) { post.impactFrame?.({ strength: 1, point: p ?? undefined, style: 'invert' }); post.fracture?.(player.pos, { radius: 22, strength: 1, ms: 2600 }); }
    if (n >= 3) vfx.anomalies?.eclair?.(n * 7 + S.loop);
  }
  /** Le chrono s'arrête : cible, traces et gardes restent en l'air, le joueur bouge. C'est la récompense d'une chaîne. */
  function suspend(s) { const h = Math.min(3, (clock.hold || 0) + s), d = h - (clock.hold || 0); clock.hold = h; gel = h; gelMax = Math.max(gelMax, h); if (d > 0) for (const a of ctx.actors.list) if (a.alive && (a.kind === 'guard' || a.kind === 'drone' || a.kind === 'turret')) a.freeze(h); }

  // ---------- écarts : une trace touchée sort de sa course (violet), ceux dont l'histoire tient à elle vacillent avec elle, puis tout se remet en place ----------
  const poitrine = g => g.actor.pos.clone().setY(g.actor.pos.y + 1), nomme = g => multi() ? fantomeDe(g.label) : g.label, dire = (t, ms = 2600) => { if (clock.real - ditA < .5) return; ditA = clock.real; hud.toast(t, ms); };
  /** En salon, les meurtres à venir sont ceux du réseau : on remonte de tueur en victime. */
  function avalSalon(g) { const D = ctx.net.destins(), L = []; suite(g); function suite(q) { for (const x of S.ghosts) { const m = D.get(x.id)?.mort; if (m && !m.live && m.by === q.id && x.alive && !L.includes(x) && m.t > clock.t) { L.push(x); suite(x); } } } return L; }
  function entraine(g) { return multi() ? avalSalon(g) : aval(S.ghosts, monde, g, plan); }
  ev.on('ghostDerange', ({ ghost }) => {
    const g = S.ghosts.find(x => x.actor === ghost); if (!g || !enCourse()) return; const L = entraine(g), l = { L, on: new Set() }; lies.set(g, l); L.forEach((x, i) => ondes.push({ at: clock.real + PAS * (i + 1), de: i ? L[i - 1] : g, g: x, l, arrive: true })); if (multi()) ctx.net.ghostDerange?.(g.id);
    dire(L.length > 1 ? `${nomme(g)} dévie, ${L.length} autres vacillent` : L.length ? `${nomme(g)} dévie, ${nomme(L[0])} vacille` : `${nomme(g)} dévie`);
  });
  ev.on('ghostCalme', ({ ghost }) => { const g = S.ghosts.find(x => x.actor === ghost), l = g && lies.get(g); if (!l) return; lies.delete(g); if (!enCourse() || !g.alive) return; const L = [...l.L].reverse(); L.forEach((x, i) => ondes.push({ at: clock.real + PAS * i, de: x, g: L[i + 1] ?? g, x, l, arrive: false })); l.fin = true; l.reste = L.length; if (L.length) partants.push(l); dire(`${nomme(g)} reprend sa course`, 2000); });
  const partants = [];
  /** L'onde passe d'une trace à l'autre, à l'aller comme au retour. */
  function ondule(now) {
    for (let i = 0; i < ondes.length; i++) { const o = ondes[i]; if (now < o.at) continue; ondes.splice(i--, 1); if (!o.de.actor || !o.g.actor || o.arrive && (o.l.fin || !o.g.alive)) continue; fil(poitrine(o.de), poitrine(o.g), o.arrive ? VIO : GLACE); if (o.arrive) o.l.on.add(o.g); else { o.l.on.delete(o.x); if (!o.l.on.size) partants.splice(partants.indexOf(o.l) >>> 0, 1); } }
    for (const [g, l] of lies) { if (!g.alive) { lies.delete(g); continue; } for (const x of l.on) x.actor.secoue(.25); } for (const l of partants) for (const x of l.on) x.actor.secoue(.25);
  }
  function tendus(now) { const cam = ctx.camera; for (const m of fils) { if (!m.visible) continue; const k = (now - m.t0) / 1.5; if (k >= 1) { m.visible = false; continue; } const L = Math.min(1, k * 7), w = .012 + v.copy(cam.position).distanceTo(m.position) * .0011; m.scale.set(w * (1 - k * .6), m.l * L, w * (1 - k * .6)); m.material.opacity = (1 - k) ** 1.5 * (.75 + .25 * Math.sin(now * 70)); } }

  // ---------- ce qui arrive ----------
  const note = (a, k, c) => rec()?.act(a, k, clock.t, c), enCourse = () => S.mode && S.phase === 'run', multi = () => S.mode === 'multi';
  ev.on('explosion', e => {
    if (e.kind !== 'fut' && e.kind !== 'vehicule' || !enCourse()) return; dernierFut = e.id; if (casse.has(e.id)) return;
    if (e.by === 'player') { choc(e.point); note('x', e.id, e.cause); if (multi()) ctx.net?.boum?.(e.id); } casse.set(e.id, e.trace ?? 'player'); if (e.by === 'player') api.change();
  });
  ev.on('bris', e => { if (enCourse() && e.by === 'player' && !e.cause) note('b', [e.point.x, e.point.y, e.point.z].map(q => q.toFixed(1)).join(',')); });
  ev.on('kill', e => {
    if (!enCourse()) return; cause = e.weapon === 'fut' ? dernierFut : null; const id = postes.get(e.actor); if (!id || morts.has(id)) return;
    if (e.by === 'player') { choc(e.actor.pos); if (!id.startsWith('m-')) note('g', id, cause); } morts.set(id, e.by === 'player' ? 'player' : 'trace'); e.actor.mortA = clock.t; api.change();
  });

  /** Les actes des traces, à leur heure. Une trace retardée (stase, colère) les fait en retard. */
  function rejoue(t) {
    for (const e of plan.file) {
      const g = e.row, A = g.actor, dû = t - (A.lag ?? 0) >= e.t; if (!g.alive) continue;
      if (e.a === 'b') { if (dû && !bris.has(e)) { bris.add(e); v.fromArray(e.k.split(',').map(Number)); if (Number.isFinite(v.x + v.y + v.z)) vivant().casser(v.clone()); } }
      else if (e.a === 'x') { if (!dû || casse.has(e.k)) continue; const x = objet(e.k), sien = e.k.startsWith('roule:'); casse.set(e.k, g); if (!x || x.etat.mort) continue; if (!e.c && !sien) A.refait(x.c.clone()); sauter(x, e.c ? 1 : 0, { by: 'ghost', trace: g, de: e.c ?? null }); if (!e.c && !sien) { const [nom] = nomProp(e.k); hud.killfeed(`${g.label} refait sauter ${nom[0].toLowerCase()}${nom.slice(1)}`); } return api.change(); }
      else if (e.a === 'g') { if (!dû || morts.has(e.k)) continue; const a = gardes.get(e.k); morts.set(e.k, g); if (!a?.alive) continue; const p = a.pos.clone().setY(a.pos.y + 1.1); const roue = !!A.engin && A.engin.pos.distanceTo(a.pos) < 7; if (!e.c && !roue) A.refait(p); a.mortA = t; a.die({ by: 'ghost', killer: A, part: 'body', point: p, dir: p.clone().sub(e.c ? objet(e.c)?.c ?? A.pos : A.pos).normalize(), weapon: e.c ? 'fut' : roue ? 'vehicule' : 'carabine' }); return api.change(); }
      else if (e.a === 'k') { const x = e.v; if (x.alive && A.perdu && !e.c && t >= e.t) { choc(poitrine(x)); manques.add(g.key + '>' + x.key); x.actor.secoue(3); hud.killfeed(`${g.label} rate ${x.label}`); ev.emit('traceRatee', { par: g, victim: x }); return api.change(); } /* sortie de sa course, elle n'est pas là pour tirer : la condamnée vit, et reste à battre */ if (!x.alive || !(dû || t - (x.actor.lag ?? 0) >= x.time - .1)) continue; x.alive = false; A.strike(x.actor, e.c); hud.killfeed({ killer: g.label, victim: x.label }); return api.change(); } // tueur retardé : la condamnée tombe quand même avant de tirer
      else if (e.a === 'p') { if (!dû) continue; const a = gardes.get(e.k); if (!a?.alive) continue; g.alive = false; a.abat?.(A) ?? A.die({ by: 'garde', part: 'body' }); hud.killfeed({ killer: NOMS[a.kind] ?? 'Le garde', victim: g.label }); return api.change(); }
    }
  }
  /**
   * En salon : les destins (morts, violets) viennent du réseau ; ici, chaque fantôme encore bleu refait seulement ses explosions, ses bris et ses gardes abattus, à l'heure dite.
   * Un acte en chaîne n'a lieu que si sa cause a eu lieu de la main du même fantôme.
   */
  function rejoueSalon(t) {
    for (const g of S.ghosts) {
      const A = g.actor; if (!g.alive || g.traj || A.violet) continue;
      for (const e of g.acts) {
        if (e.a === 'p' || t < e.t || (g.faits ??= new Set()).has(e)) continue; g.faits.add(e); if (t > e.t + 3) continue; // arrivé en cours de manche : le passé ne se rejoue pas d'un bloc
        if (e.c && casse.get(e.c) !== g) continue;
        if (e.a === 'b') { v.fromArray(e.k.split(',').map(Number)); if (Number.isFinite(v.x + v.y + v.z)) vivant().casser(v.clone()); continue; }
        if (e.a === 'x') { if (casse.has(e.k) || e.k.startsWith('roule:')) continue; const x = objet(e.k); if (!x || x.etat.mort) continue; casse.set(e.k, g); if (!e.c) A.refait(x.c.clone()); sauter(x, e.c ? 1 : 0, { by: 'ghost', trace: g, de: e.c ?? null }); if (!e.c) { const [nom] = nomProp(e.k); hud.killfeed(`${g.label} refait sauter ${nom[0].toLowerCase()}${nom.slice(1)}`); } continue; }
        const a = gardes.get(e.k); if (!a?.alive) continue; const p = a.pos.clone().setY(a.pos.y + 1.1); morts.set(e.k, g); if (!e.c) A.refait(p); a.die({ by: 'ghost', killer: A, part: 'body', point: p, dir: p.clone().sub(A.pos).normalize(), weapon: e.c ? 'fut' : 'carabine' });
      }
    }
  }
  /** Le joueur passe devant un garde qu'une trace avait tué : sans elle, il n'aurait pas pu. */
  function passages(t) {
    if ((tour = (tour + 1) % 8)) return; for (const [id, a] of gardes) { if (a.alive || a.killedBy === 'player' || a.kind !== 'guard' || vus.has(id) || id.startsWith('m-') || t - (a.mortA ?? t) < .8) continue; const p = a.fallPos ?? a.pos; if (p.distanceTo(player.pos) > 13) continue; v.copy(p); v.y += 1.5; if (!ctx.physics.los(v, player.eye)) continue; vus.add(id); note('p', id); }
  }
  let tour = 0;

  const api = {
    /** Appelé par le jeu quand une vie ou un objet a changé : il refait son temps à battre. */
    change() {}, efface, choc, calcule, cause: () => cause,
    /** Salon : un ami vient de faire sauter cet objet. */
    boum(k) { if (!enCourse() || casse.has(k)) return; const x = objet(k); if (!x || x.etat.mort) return; casse.set(k, 'ami'); sauter(x, 0, { by: 'ghost', trace: null, de: null }); },
    debut(gardesPosees, lire) {
      rec = lire; casse = new Map(); morts = new Map(); bris = new Set(); vus = new Set(); postes = new Map(gardesPosees.map(g => [g.actor, g.poste.id])); gardes = new Map(gardesPosees.map(g => [g.poste.id, g.actor])); base = origine = cause = dernierFut = null; chaine = []; n = fissure = gel = 0; gelMax = 1; tic = -9; S.paradoxe = { total: 0, max: 0 }; hud.paradoxe(0); cache(); manques = new Set(); oublie();
    },
    fin() { cache(); oublie(); base = null; chaine = []; n = fissure = gel = 0; gelMax = 1; post.state.rewind = 0; hud.paradoxe(0); },
    update(t) {
      if (multi() && S.phase === 'run') { rejoueSalon(t); ondule(clock.real); deroule(clock.real); return tendus(clock.real); } if (!solo()) return; const now = clock.real; if (clock.flows) { rejoue(t); if (player.alive) passages(t); } ondule(now); if (enCourse()) deroule(now);
      if (base && now >= due) compare(); if (chaine.length && now >= pas) { pas = now + PAS; maillon(chaine.shift()); } if (n && !chaine.length && now - tic > 3.2) { n = 0; hud.paradoxe(0); }
      // le temps suspendu, puis le monde qui garde ses fissures jusqu'à la fin de la course
      if (gel > 0) { gel = clock.hold; post.state.rewind = gel > 0 ? .25 + .35 * Math.min(1, gel / gelMax) : 0; if (gel <= 0) { gelMax = 1; ev.emit('paradoxe', { fin: true }); } }
      else if (fissure > 0 && (secousse -= clock.realDt) <= 0) { secousse = 1.6 + (1 - fissure) * 7 * (.5 + Math.random()); post.pulse?.('glitch', .18 + .45 * fissure, 110 + 160 * fissure); if (fissure > .4 && Math.random() < fissure) vfx.anomalies?.eclair?.(Math.random() * 99 | 0); }
      // anneaux : ce qui va sauter ou tomber bientôt, à l'heure de la trace
      let i = 0; const cam = ctx.camera; for (const e of plan.file) { if (i >= anneaux.length) break; if (e.a !== 'x' || e.c || casse.has(e.k) || !e.row.alive) continue; const l = e.t + (e.row.actor.lag ?? 0) - t; if (l > PREAVIS || l < 0) continue; const x = objet(e.k); if (!x) continue; const d = x.c.distanceTo(cam.position); if (d > 60) continue; const m = anneaux[i++]; m.visible = true; m.position.copy(x.c); m.quaternion.copy(cam.quaternion); m.scale.setScalar(.75 + l * .55 + d * .012); m.material.color.copy(l < 1.2 ? DANGER : GLACE); m.material.opacity = Math.min(1, (PREAVIS - l) * 2) * (l < 1.2 ? .55 + .45 * Math.sin(l * 26) : .7); }
      for (; i < anneaux.length; i++) anneaux[i].visible = false;
      tendus(now);
    },
  };
  ev.on('phase', e => { if (e.phase === 'dead') api.fin(); }); // mourir en pleine réaction : le jeu n'appelle plus update(), rien ne doit rester figé à l'écran
  function oublie() { courses.length = 0; morte = null; ondes.length = partants.length = 0; lies.clear(); }
  function cache() { for (const m of [...anneaux, ...fils]) m.visible = false; if (clock.hold) clock.hold = 0; }
  return api;
}
