// Règles des missions : branche la situation d'une boucle sur la scène déjà montée par game.js, la fait vivre, puis range tout.
// Les traces n'en tiennent aucun compte : elles rejouent un passé où l'objectif était déjà rempli, et tuent donc la cible à leur heure (voir data.js).
import * as THREE from 'three';
import { FOG } from '../../world/shared.js';
import { missionOf, departs, decale, reste, LEURRES, RENCONTRE } from './data.js'; import { createRegles2 } from './regles2.js';
import { ETAPES } from './etapes.js'; import { createMarques } from './marques.js';
import { Relais, Fil, objet, empreintes } from './objets.js';
export { missionOf, departs, decale };

const UP = new THREE.Vector3(0, 1, 0), ICE = [.5, .88, 1], v = new THREE.Vector3(), s1 = x => Math.max(0, x).toFixed(1).replace('.', ',');
const BLOQUE = new Set(['relais', 'courant', 'garde', 'badge', 'perchoir']); // la cible est couverte tant que l'objectif n'est pas rempli

export function createMissions(ctx) {
  const { events: ev, clock, player, actors, vfx } = ctx, marques = createMarques(ctx), points = [];
  let m = null, E = null, T = null, objets = [], relais = [], fils = [], escorte = [], leurres = [], ecran = null, brume = null, arsenal = null, dernierRefus = -9;
  const emet = (phase, label) => ev.emit('objective', { id: m.type, phase, label }), toast = (t, ms) => ctx.ui.hud.toast(t, ms), son = (n, o) => ctx.audio?.play?.(n, o);
  ev.on('era', () => { brume = null; }); // l'époque vient de poser son propre brouillard
  ev.on('phase', ({ phase }) => { if (!m) return; if (phase === 'run' && !E.lance) { E.lance = true; emet('start', m.but); } if (['won', 'lost', 'dead', 'menu'].includes(phase)) { marques.clear(); for (const f of fils) f.cache(); } });
  ev.on('kill', e => { if (!m || e.by !== 'player') return; const a = e.actor; F2?.kill?.(m, E, a);
    if (m.type === 'garde' && a === escorte[0]) fait('Le bouclier est tombé');
    if (m.type === 'balle' && a.kind !== 'target' && a.kind !== 'ghost' && e.weapon === 'lame') { const w = player.weapons.find?.(x => x.id === 'rail'); if (w && w.ammo < 3) { w.ammo++; toast(`Une balle de plus : ${w.ammo}`); son('charg_entre'); emet('progress', 'Balle'); } } });

  /** Situations de l'acte II : une fiche de règles par type (regles2.js). */
  const o2 = { ctx, emet, toast, son, note, copie, fait: t => fait(t), get m() { return m; }, get E() { return E; }, get T() { return T; } }, regles = createRegles2(o2); let F2 = null;
  ev.on('shot', e => { if (m && F2?.tir && (!e.by || e.by === 'player') && ctx.game?.state.phase === 'run') F2.tir(m, E, T, e); });
  ev.on('ghostKilled', e => { if (m) F2?.ghost?.(m, E, e.ghost); });
  /** Postes de garde ajoutés ou retirés par la mission, avant leur apparition. */
  function postes(def, L) {
    if (!def) return L; const f2 = regles.de(def.type); if (f2?.postes) return f2.postes(def, L); const P = (id, o) => ({ id, type: 'garde', yaw: 0, route: [[0, 26, 0]], ...o });
    if (def.type === 'tourelles') return [...L, ...def.tourelles.map(([x, y, z, yaw], i) => P('m-tourelle-' + i, { type: 'tourelle', route: [[x, y, z]], yaw }))];
    if (def.type === 'garde') { const [x, y, z] = [0, 20, 34]; return [...L, P('m-escorte-0', { variant: 'lourd', route: [[x + 1.5, y + .05, z + 1]] })]; }
    if (def.type === 'convoi') { const o = {}; def.chemin(0, o); return [...L.filter(p => !/^esplanade/.test(p.id)), ...[['lourd', 1.6, 2.4], ['garde', -1.6, 2.2], ['garde', 1.5, -2.2]].map(([variant, a, b], i) => P('m-escorte-' + i, { variant, route: [place(o, a, b, [0, 0, 0])], yaw: o.yaw }))]; }
    if (def.type === 'lame') return L.filter(p => p.type !== 'tourelle'); // à la lame, on doit pouvoir tout atteindre
    return L;
  }
  /** Place d'un homme d'escorte : a mètres à droite, b mètres devant la cible. */
  function place(o, a, b, out) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); out[0] = o.x + c * a - s * b; out[1] = o.y; out[2] = o.z - s * a - c * b; return out; }

  /** Range la mission précédente et pose la nouvelle. gardes : [{ poste, actor }]. */
  function debut(def, gardes = []) {
    fin(); if (!def) return; m = def; T = actors.target; E = { tA: null, faits: 0, ok: false, vu: false, connu: actors.squad.known, i: -1 }; dernierRefus = -9;
    F2 = regles.de(m.type); if (guidee()) return;
    if (m.chemin) T.chemin = (t, o) => m.chemin(t, o, E); // lu par la cible à la place de sa ronde
    const garde = T.guardHit.bind(T); T.guardHit = (n, i) => i.by !== 'player' || !couvert(i) ? garde(n, i) : (refus(i, n), 0);
    T.bulle = BLOQUE.has(m.type) || !!F2?.bloque;
    escorte = gardes.filter(g => /^m-escorte/.test(g.poste.id)).map(g => g.actor); E.tourelles = gardes.filter(g => /^m-tourelle/.test(g.poste.id)).map(g => g.actor);
    if (m.arsenal) { arsenal = player.weaponSystem.list.map(w => w.id); player.setLoadout(m.arsenal); if (m.type === 'balle') { const w = player.weapons.find(x => x.id === 'rail'); w.ammo = 1; w.mag = 0; w.magSize = 3; } } // chargeur nul : rien à recharger
    if (['relais', 'courant', 'effondrement', 'tourelles'].includes(m.type)) relais = m.points.map(p => new Relais(ctx, p, coupe));
    if (m.type === 'relais' || m.type === 'courant') fils = relais.map(() => new Fil(ctx)); if (m.type === 'garde') fils = [new Fil(ctx)];
    if (m.type === 'badge') objets = m.points.map(p => { const g = objet(ctx, 'badge'); const y = ctx.physics.ground(p[0], p[2], p[1] + 1.5) ?? p[1]; g.position.set(p[0], y + 1.1, p[2]); g.scale.setScalar(1.6); return g; });
    if (m.type === 'dos') { ecran = objet(ctx, 'ecran'); }
    if (m.type === 'piste') { const g = empreintes(ctx, m.pas); objets = [{ position: g.position, removeFromParent: g.jette }]; }
    if (m.type === 'leurres') leurres = LEURRES.map(f => copie(f));
    if (m.type === 'brouillard') { const F = ctx.scene.fog; brume ??= { d: F.density, a: { ...FOG.a } }; F.density = .045; FOG.a.x = .02; }
    F2?.debut?.(m, E, T, gardes); vue(0);
  }
  function fin() {
    regles.fin(); F2 = null;
    marques.clear(); for (const f of fils) f.dispose(); for (const o of objets) o.removeFromParent(); ecran?.removeFromParent(); for (const r of relais) r.ote(); objets = []; fils = []; relais = []; escorte = []; leurres = []; ecran = null;
    if (brume) { ctx.scene.fog.density = brume.d; Object.assign(FOG.a, brume.a); brume = null; } if (arsenal) { player.setLoadout(arsenal); arsenal = null; } m = E = T = null;
  }

  // ---------- la cible est-elle couverte ? ----------
  function couvert(i) {
    if (F2?.couvert) return F2.couvert(m, E, i, T);
    if (m.type === 'perchoir') return !(i.weapon === 'rail' && T.pos.distanceTo(player.pos) >= m.dist);
    if (m.type === 'dos') return !!i.dir && -Math.sin(T.yaw) * i.dir.x - Math.cos(T.yaw) * i.dir.z < -.42; // de face : 65 degrés de chaque côté
    return !!T.bulle;
  }
  function refus(i, n = 0) { F2?.refus?.(m, E, T, n); T.shield = Math.max(T.shield, .3); if (i.point) vfx.sparks?.(i.point, UP, { n: 16, speed: 4, spread: 1, life: .35, rgb: ICE, size: .007 }); const t = clock.real; if (t - dernierRefus > 2.2) { dernierRefus = t; toast(m.refus, 2400); } }
  /** Objectif rempli : la cible redevient une cible. */
  function fait(texte) { if (E.ok) return; E.ok = true; if (T && m.type !== 'effondrement') T.bulle = false; toast(texte, 2800); emet('done', texte); if (T?.alive && (BLOQUE.has(m.type) || F2?.bloque)) vfx.shockwave?.(T.chestPos.clone(), { radius: 4, strength: .7 }); }
  function coupe(r) {
    E.faits++; if (m.type === 'effondrement') { toast(`+${m.gain} s`); emet('progress', 'Vanne ouverte'); return; }
    if (m.type === 'tourelles') { for (const t of E.tourelles) t.freeze(9999); for (const x of relais) if (x !== r) x.actif(false); return fait('Tourelles coupées'); }
    if (m.type === 'courant') r.retour = clock.t + m.delai; if (relais.filter(x => !x.on).length >= m.n) { for (const x of relais) if (x.on) x.actif(false); return fait('Bouclier coupé : tue-le'); }
    const l = `${m.nom} ${E.faits} sur ${m.n}`; toast(l); emet('progress', l);
  }
  /** Copie de la cible, sur sa propre ronde. Elle éclate en lumière quand on la touche. */
  function copie(f) {
    const vraie = actors.target; actors.target = null; const c = actors.spawnTarget(ctx.era); actors.target = vraie; c.kind = 'leurre'; c.label = 'Copie'; c.hp = 20; c.chemin = f; c.eclat = 1 + Math.random() * 1.5;
    c.guardHit = n => n; c.onDie = i => { const p = c.chestPos.clone(); vfx.sparks?.(p, UP, { n: 90, speed: 6, spread: 1.2, life: 1, rgb: ICE, size: .01 }); vfx.shockwave?.(p, { radius: 3, strength: .5 }); c.body.root.visible = false; if (i.by === 'player') { E.faits++; toast('Une copie. Il a entendu le coup.'); emet('progress', 'Copie abattue'); son('fantome_mort', { pos: p }); } };
    return c;
  }

  // ---------- à chaque image de course ----------
  /** Rend la raison d'une défaite, ou rien. */
  function update(dt) {
    if (!m || !T) return null; const t = clock.t; if (guidee()) { guide(t); return null; } let perdu = null;
    if (F2) perdu = F2.update?.(m, E, T, t, dt) ?? null;
    else if (m.type === 'alarme' || m.type === 'silence') { if (E.tA == null && (actors.squad.known > E.connu || T.cool > 0)) { E.tA = t; toast(m.alerte, 3200); emet('fail', m.alerte); son('alerte', { pos: T.pos }); } }
    else if (m.type === 'courant') { if (!E.ok) for (const r of relais) if (!r.on && t > r.retour) { r.actif(true); toast('Le disjoncteur s’est réarmé'); emet('fail', 'Réarmé'); } }
    else if (m.type === 'effondrement') {
      const R = reste(m, t, E.faits); if (R <= 0) { emet('fail', 'Effondrement'); perdu = 'temps'; }
      E.secousse = (E.secousse ?? 5) - dt; if (E.secousse <= 0) { const k = Math.max(0, Math.min(1, 1 - R / m.delai)); E.secousse = 5 - 3.8 * k; player.addShake(.12 + .3 * k); son('grince', { vol: 2 + 3 * k }); v.set((Math.random() - .5) * 26, 36 + Math.random() * 8, (Math.random() - .5) * 26); vfx.smoke?.(v, { n: 8, size: 1.6, life: 2.4, speed: 2.4, spread: 1.2, alpha: .4, rise: -2.4 }); }
    }
    else if (m.type === 'convoi') { if (t >= m.fin) { emet('fail', 'Il est sorti'); perdu = 'temps'; } for (let i = 0; i < escorte.length; i++) suit(escorte[i], [1.6, -1.6, 1.5][i], [2.4, 2.2, -2.2][i]); }
    else if (m.type === 'garde') { const g = escorte[0]; if (g?.alive) { const d = Math.atan2(-(player.pos.x - T.pos.x), -(player.pos.z - T.pos.z)) - T.yaw; suit(g, -Math.sin(d) * 1.8, Math.cos(d) * 1.8); } } // toujours entre le tireur et lui
    else if (m.type === 'badge') { if (!E.ok) for (const g of objets) { g.rotation.y = t * 1.6; if (Math.hypot(g.position.x - player.pos.x, g.position.z - player.pos.z) < 1.8 && Math.abs(g.position.y - 1 - player.pos.y) < 2) { g.visible = false; for (const o of objets) o.visible = false; son('ramasse'); fait('Badge 0417 : son bouclier est ouvert'); break; } } }
    else if (m.type === 'piste') { const p = m.points[E.i < 0 ? E.i = 0 : E.i]; if (p && Math.hypot(p[0] - player.pos.x, p[2] - player.pos.z) < 7) { E.i++; if (E.i < m.points.length) { toast(`${m.nom} ${E.i} sur ${m.points.length}`); emet('progress', m.nom); } } if (!E.ok && (E.i >= m.points.length || T.pos.distanceTo(player.pos) < 26)) fait('La piste s’arrête là. C’est lui.'); }
    else if (m.type === 'phases') { const i = m.chemin(t, v2).i; if (i !== E.i) { if (E.i >= 0) { vfx.spawnIn?.(T.pos.clone()); T.body.anim.reset(); v.fromArray(m.stations[i]); vfx.spawnIn?.(v.clone()); son('insertion', { pos: v.clone(), vol: .5 }); } E.i = i; } }
    else if (m.type === 'leurres') { for (const c of leurres) if (c.alive && (c.eclat -= dt) <= 0) { c.eclat = 1.1 + Math.random() * 1.1; c.flash = 1; if (c.pos.distanceTo(player.pos) < 60) vfx.sparks?.(c.chestPos, UP, { n: 9, speed: 2.2, spread: 1, life: .5, rgb: ICE, size: .008 }); } }
    if (ecran) { ecran.position.copy(T.pos); ecran.rotation.y = T.yaw; ecran.visible = T.alive; }
    vue(t); return perdu;
  }
  const v2 = {}, ici = {}, q = [0, 0, 0];
  function suit(g, a, b) { if (!g?.alive || g.state !== 'patrol') return; ici.x = T.pos.x; ici.y = T.pos.y; ici.z = T.pos.z; ici.yaw = T.yaw; place(ici, a, b, q); g.route.length = 1; g.route[0].fromArray(q); g.homeYaw = T.yaw; }

  // ---------- ce que le joueur voit ----------
  const pool = Array.from({ length: 8 }, () => ({ pos: null, nom: '', haut: 1.9, cache: true }));
  function note(pos, nom, haut, aide = '', k, vue = 40) { const o = pool[points.length]; o.pos = pos; o.nom = nom; o.haut = haut; o.cache = false; o.aide = aide; o.k = k; o.vue = vue; points.push(o); }
  /** Les étapes, en haut à gauche : la même fiche sert à toute la mission. */
  function guide(t) { const f = m.fiche ?? ETAPES[m.type]; if (!f || !T?.alive) return marques.etapes(null); c2.m = m; c2.E = E; c2.T = T; c2.t = t; c2.relais = F2 ? c2.vide : relais; c2.leurres = leurres; c2.fin = actors.finaleState; c2.D = Math.hypot(player.pos.x - T.pos.x, player.pos.z - T.pos.z); marques.etapes(f, f.i(c2), f.k?.(c2)); }
  /** Aucune règle à faire vivre : seulement les étapes à montrer. */
  const guidee = () => m.type === 'simple' || m.type === 'libre' || RENCONTRE.has(m.type);
  const c2 = { player, vide: [] };
  function vue(t) {
    points.length = 0; let suivi = '', urgent = false, cible = true; const y = m.type;
    if (F2) { const r = F2.vue?.(m, E, T, t); if (r) { suivi = r.suivi ?? ''; urgent = !!r.urgent; cible = r.cible !== false; } }
    else if (y === 'relais' || y === 'courant') { if (!E.ok) { relais.forEach((r, i) => { if (r.on) { note(r.pos, m.nom, 2.3, 'Tire dessus'); fils[i].tend(r.pos, 1.86, T.pos, 1.2); } else fils[i].cache(); }); const n = relais.filter(r => !r.on).length, w = y === 'courant' && relais.find(r => !r.on); suivi = w ? `Réarmement dans ${Math.ceil(w.retour - t)} s` : `Tire sur les ${m.nom.toLowerCase().replace(/([^s])$/, '$1s')} : ${n} sur ${m.n}`; urgent = !!w && w.retour - t < 7; } else for (const f of fils) f.cache(); }
    else if (y === 'garde') { const g = escorte[0]; if (!E.ok && g?.alive) { note(g.pos, m.nom, 2.4, 'Abats-le d’abord : il porte le bouclier'); fils[0].tend(g.pos, 1.3, T.pos, 1.2); } else fils[0].cache(); }
    else if (y === 'effondrement') { const R = reste(m, t, E.faits); suivi = `Effondrement dans ${R < 10 ? s1(R) : Math.ceil(R)} s`; urgent = R < 10; for (const r of relais) if (r.on) note(r.pos, `${m.nom}, +${m.gain} s,`, 2.3, 'Tire dessus : +12 secondes'); }
    else if (y === 'tourelles') { if (!E.ok) for (const r of relais) if (r.on) note(r.pos, m.nom, 2.3, 'Tire dessus : les tourelles s’arrêtent'); }
    else if (y === 'badge') { if (!E.ok) for (const o of objets) note(o.position, m.nom, .8, 'Passe dessus pour le prendre', undefined, 25); }
    else if (y === 'perchoir') { const d = Math.hypot(player.pos.x - T.pos.x, player.pos.z - T.pos.z); for (const p of m.points) if (Math.hypot(p[0] - player.pos.x, p[2] - player.pos.z) > 9) note(p, m.nom, 1.6, 'Monte ici, puis vise de loin', undefined, 20); suivi = d < m.dist ? `Trop près : ${Math.round(d)} m` : `${Math.round(d)} m`; urgent = d < m.dist; }
    else if (y === 'convoi') { const R = m.fin - t; suivi = R > 0 ? `Il sort dans ${Math.ceil(R)} s` : ''; urgent = R < 15; }
    else if (y === 'phases') { const i = (Math.floor(t / m.T) + 1) % m.stations.length, R = m.T - t % m.T; note(m.stations[i], 'Ensuite', 2.2); suivi = `Il change dans ${Math.ceil(R)} s`; urgent = R < 2.5; }
    else if (y === 'alarme' || y === 'silence') { if (E.tA != null) suivi = 'Alarme : il court'; urgent = E.tA != null; }
    else if (y === 'leurres') { cible = !leurres.some(c => c.alive); if (!cible) { note(T.pos, '?', 2.35); for (const c of leurres) if (c.alive) note(c.pos, '?', 2.35); } }
    else if (y === 'brouillard') { const u = t % 3.6; cible = u < 1.1; if (cible && !E.vu && t > .2) son('coeur', { pos: T.pos, vol: 2.2 }); if (cible && !E.vu) son('cible_approche', { pos: T.pos, vol: 2 }); E.vu = cible; }
    else if (y === 'piste') { cible = E.ok; if (!E.ok) { const p = m.points[Math.max(0, E.i)]; if (p) note(p, m.nom, 1.2, 'Passe ici, la piste continue', undefined, 18); } }
    marques.update(points); marques.suivi(suivi, urgent); marques.cible(cible); guide(t);
  }
  return { postes, debut, fin, update, /** Pendant le compte à rebours : les repères sont déjà là. */ attente() { if (m && T) guidee() ? guide(0) : vue(0); }, /** Consigne affichée au départ. */ get but() { return m?.but ?? ''; }, /** Secondes données d'avance sur les traces ; écrit par game.stage(). */ avance: 0, /** Pour les essais : l'état lui-même. */ get brut() { return E; }, get regle() { return F2; }, get etat() { return E && { ...E, type: m.type, relais, escorte, leurres, objets, couvre: !!T?.bulle }; } };
}
