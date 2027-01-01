// Enrôlement, côté jeu : monte une épreuve (data.js), la fait vivre, rend « apte » ou « inapte ». Ni garde, ni trace, ni classement ; rien ne touche à la carrière.
import * as THREE from 'three';
import { SPAWNS } from '../../world/layout.js'; import { storeSave } from '../save.js';
import { createMarques } from '../missions/marques.js'; import { objet, solide, zone } from '../missions/objets.js'; import { Mannequin } from './mannequin.js'; import './agres.js'; import { arepasser, epreuve, ou, REVU } from './data.js';
export const ERE = 'zenith'; const AVEC = { carabine: 'à la carabine', pistolet: 'au pistolet', rail: 'au fusil à rail', lame: 'à la lame' }, ETIQ = { carabine: 'Carabine', pistolet: 'Pistolet', rail: 'Rail', lame: 'Lame' }, PRIX = 100, V3 = THREE.Vector3;
export function createEpreuves(ctx, game, k) {
  const { events: ev, clock, player, actors, ui } = ctx, S = game.state, hud = ui.hud, marques = createMarques(ctx); let e = null, E = null, ancien = null;
  const son = (n, o) => ctx.audio?.play?.(n, o), enCours = () => S.mode === 'epreuve' && S.phase === 'run' && !!E && !E.fini, dire = (t, ms = 2000) => { if (clock.real - E.dit < 1.4) return; E.dit = clock.real; hud.toast(t, ms); };
  /** Une zone au sol : ronde, avec son trait de lumière. */
  function cercle([x, z, y], r) { const g = zone(ctx, new V3(x, ctx.physics.ground(x, z, y ? y + 8 : 20) ?? y ?? 12, z), r, 9); g.r = r; E.zones.push(g); return g; }
  /** Agrès plein : il se voit, il arrête, on monte dessus. */
  function agres(nom, x, z) { const p = new V3(x, ctx.physics.ground(x, z, 13.5) ?? 12, z), o = objet(ctx, nom), ote = solide(ctx, nom, p); o.position.copy(p); E.agres.push(() => { ote(); o.removeFromParent(); }); }
  const dedans = g => g && Math.hypot(player.pos.x - g.position.x, player.pos.z - g.position.z) < g.r && Math.abs(player.pos.y - g.position.y) < 3;
  const ote = g => { g.jette(); E.zones.splice(E.zones.indexOf(g), 1); };
  function juge(i, moi) { const s = E.e; if (s.tete && i.part !== 'head') return dire(s.tete), true; if (s.fige && !(moi.frozen > 0)) return dire(s.fige), true; if (s.focus && !(player.focusActive > .25)) return dire(s.focus), true; if (moi.lame && i.weapon !== 'lame') return dire('Celle-ci, à la lame'), true; if (moi.c?.arme && i.weapon !== moi.c.arme) return dire(`Celle-ci, ${AVEC[moi.c.arme]}`), true; if (s.ligne && E.cibles.filter(c => c.alive).length > 1) { const n = player.weaponSystem.shotCount; if (E.balle?.n !== n) { E.balle = { n, m: moi }; return true; } if (E.balle.m !== moi) { const a = E.balle.m; a.chute = i; return false; } return true; } return false; }
  function tombe() { E.n++; son('ramasse', { vol: .5 }); }
  function cible(c, y) { const [x, z] = ou(c, 0), m = new Mannequin(ctx, [x, y ?? ctx.physics.ground(x, z, 20) ?? 12, z], Math.atan2(player.pos.x - x, player.pos.z - z), juge, tombe); m.c = c; E.cibles.push(m); return m; }
  function range() { if (!E) return; for (const g of E.zones) g.jette(); for (const f of E.agres) f(); marques.clear(); if (E.engin) ctx.vehicles.retire(E.engin.id); E = null; }
  /** Le lieu est chargé : tout est remis à neuf et l'épreuve est posée. */
  function monte() {
    range(); k.vide(); S.mode = 'epreuve'; S.finale = false; S.loop = S.loops = 0; S.ghosts = []; S.timeToBeat = null; S.ghostKills = 0; S.stability = 1; S.spawn = 'hangar'; S.era = ERE; S.epreuve = e.id; game.mission.fin(); ctx.vehicles.reset(); actors.reset(); game.paradoxe.debut([], () => null); k.newRecorder(null);
    for (const l of ctx.level.lore) { l.off = true; ev.emit('loreHide', { id: l.id }); } const d = e.depart; player.spawn({ pos: d.pos, yaw: d.yaw }); player.enabled = player.lookEnabled = false; player.focusEnabled = true;
    ancien ??= player.weaponSystem.list.map(w => w.id); player.setLoadout(e.armes); if (!e.armes.includes('grenade')) player.grenades = null; /* pas « plus de stase » : il n'y en a pas ici */
    E = { e, i: 0, n: 0, dit: -9, zones: [], cibles: [], fait: new Set(), porte: 0, fini: false, engin: null, balle: null, agres: [], passe: 0, mur: 0 }; for (const [x, z] of e.barres ?? []) agres('portique', x, z); for (const [x, h] of e.blocs ?? []) agres('bloc' + h, x, d.pos[2]); if (e.cibles) for (const c of e.cibles) cible(c); if (e.but) E.but = cercle(e.but, e.id === 'grappin' ? 3 : 2.4);
    if (e.engin) E.engin = ctx.vehicles.essai(e.engin[0], new V3(...e.engin[1]), e.engin[2]); if (e.portes) E.but = cercle(e.portes[0], 4.2);
  }
  const libere = () => { range(); if (ancien) { player.setLoadout([...ancien, 'grenade']); ancien = null; } };
  /** Trois temps, puis c'est parti. Comme une course : la touche « sauter » abrège. */
  function depart() { const id = k.bump(); ui.hide(); player.lock(); k.setCam(null); hud.show(true); player.lookEnabled = true; hud.objective(e.nom, ''); game.setPhase('countdown'); for (let n = 3; n > 0; n--) game.later((3 - n) * 480, () => { if (k.run() === id) ev.emit('countdown', { n }); }); game.later(1440, () => { if (k.run() === id) { ev.emit('countdown', { n: 0 }); clock.t = 0; clock.running = true; player.enabled = true; game.setPhase('run'); } }); }
  function finir(ok, pourquoi = '') {
    if (!E || E.fini) return; E.fini = true; const t = clock.t, A = game.save.agent, avant = A.aptes[e.id]; k.endRun(); marques.clear(); let gain = 0; const id = k.run();
    if (ok) { if (!avant && !arepasser(A, e.id)) { A.xp += gain = PRIX; } if (e.id in REVU) A.revu[e.id] = REVU[e.id]; /* repassée avec le nouvel outil : pas payée deux fois */ if (!avant || t < avant) A.aptes[e.id] = Math.round(t * 100) / 100; storeSave(game.save); if (!avant || t < avant) ev.emit('record', {}); }
    const d = { id: e.id, ok, pourquoi, temps: t, avant, gain }; game.setPhase(ok ? 'won' : 'lost'); game.later(ok ? 900 : 600, () => { if (k.run() !== id) return; hud.show(false); player.unlock(); player.lookEnabled = false; ui.show('epreuve', d); });
  }
  ev.on('jump', x => { if (enCours() && x.double) E.fait.add('double'); }); ev.on('slide', x => { if (enCours() && x.on) E.fait.add('glisse'); }); ev.on('dash', () => { if (enCours()) E.fait.add('elan'); }); ev.on('jump', x => { if (enCours() && x.wall) E.fait.add('mur'); });
  const REGLES = {
    corps(E) { if (E.i === 0) { if (dedans(E.but)) { ote(E.but); E.but = null; E.fait.clear(); E.i = 1; } } else if (E.fait.has(['', 'double', 'elan', 'bas'][E.i]) || E.i === 3 && player.state === 'crouch') { E.fait.clear(); if (++E.i > 3) return true; son('ramasse', { vol: .5 }); } return false; },
    glisse(E) { const B = E.e.barres, b = B[E.passe]; if (b) { const q = player.pos.x - b[0]; if (Math.abs(player.pos.z - b[1]) < 2.2) { if (Math.abs(q) < .5 && player.state === 'slide') E.sous = true; else if (q > .6 && E.sous) { E.sous = false; E.passe++; son('ramasse', { vol: .6 }); } } if (b === B[E.passe] && q > 1.5 && q < 4) dire('Par-dessous, en glissant'); E.i = E.passe ? E.passe < B.length ? 1 : 2 : 0; return false; } E.i = 2; return dedans(E.but); },
    grimpe(E) { const h = player.pos.y - E.e.depart.pos[1]; if (player.body.grounded) E.i = h > 5.5 ? 2 : h > 1.7 ? 1 : 0; return dedans(E.but) && h > 5.5 && player.body.grounded; },
    mur(E) { const p = player.pos; if (player.state === 'wall') { E.mur += E.x === undefined ? 0 : Math.hypot(p.x - E.x, p.z - E.z); E.x = p.x; E.z = p.z; } else if (!E.fait.has('mur')) { if (player.body.grounded && E.i < 2) E.mur = 0; E.x = undefined; } if (E.i < 2 && E.mur >= 8) { E.i = 2; /* le saut de cette même image compte */ son('ramasse', { vol: .6 }); } if (E.i < 2) { E.i = p.z < 143 && player.speed > 5 || E.mur > 0 ? 1 : 0; E.fait.delete('mur'); } return E.i === 2 && E.fait.has('mur'); },
    grappin(E) { const g = player.grapple; E.i = player.pos.y > 20 ? 2 : g.busy || player.weaponSystem.id === 'grappin' ? 1 : 0; return dedans(E.but) && player.body.grounded; },
    volant(E) { if (E.i === 0) { if (player.vehicle) E.i = 1; } else if (E.i === 1) { if (player.vehicle && dedans(E.but)) { ote(E.but); son('ramasse', { vol: .6 }); const p = E.e.portes[++E.porte]; E.but = p ? cercle(p, 4.2) : null; if (!p) E.i = 2; } } else if (!player.vehicle) return true; return false; },
    moto(E) { return REGLES.volant(E); },
    examen(E) { const reste = E.cibles.filter(c => c.alive && !c.lame).length; if (reste) { E.i = 0; return false; } if (!E.last) { const [x, z, y] = E.e.toit; E.last = cible([x, z], ctx.physics.ground(x, z, 40) ?? y); E.last.lame = true; } E.i = player.pos.y > 20 ? 2 : 1; return !E.last.alive; },
  };
  const api = {
    get id() { return e?.id ?? null; }, get etat() { return E; },
    /** Lance une épreuve ; le lieu ne se charge qu'une fois. */
    async lance(id) { const x = epreuve(id); if (!x) return; e = x; k.bump(); game.setPhase('menu'); await game.loadEra(ERE); if (e !== x) return; monte(); depart(); },
    relance() { if (!e) return; monte(); depart(); }, quitte() { libere(); e = null; }, mort() { finir(false, 'Tu es tombé'); }, finir,
    update(dt) {
      if (!E) return; const run = enCours(), t = clock.t; for (const m of E.cibles) if (!Array.isArray(m.c) && m.alive && !(m.frozen > 0)) { m.age = (m.age ?? 0) + dt; const [x, z] = ou(m.c, m.age); m.pos.x = x; m.pos.z = z; }
      if (S.phase !== 'run' && S.phase !== 'countdown') return; const s = E.e; if (run) {
        if (s.id === 'stase' && player.grenades < 1 && (E.rend = (E.rend ?? 0) + dt) > 3) { E.rend = 0; player.grenades = 2; hud.toast('Deux stases de plus', 1500); } if (s.id === 'focus' && player.focusActive < .05) player.addFocus?.(dt * .5);
        const fini = REGLES[s.id] ? REGLES[s.id](E) : E.cibles.every(c => !c.alive); if (fini) return finir(true); if (t > s.limite) return finir(false, 'Temps écoulé'); if (s.engin && E.engin && !E.engin.alive) return finir(false, s.id === 'moto' ? 'La moto est détruite' : 'Le 4x4 est détruit');
      }
      const pts = []; for (const m of E.cibles) if (m.alive) pts.push({ pos: m.pos, nom: m.c?.arme ? ETIQ[m.c.arme] : 'Cible', haut: 2.5, vue: 30 }); if (E.but) pts.push({ pos: E.but.position, nom: s.portes ? `Porte ${E.porte + 1}` : 'Cercle', haut: 2.4 }); if (s.engin && E.i === 0 && E.engin) pts.push({ pos: E.engin.corps.pos, nom: s.id === 'moto' ? 'Moto' : '4x4', haut: 1.6 }); { const b = s.barres?.[E.passe]; if (b) pts.unshift({ pos: E.vu ??= new V3(), nom: `Barrière ${E.passe + 1}`, haut: 1.4 }), E.vu.set(b[0], s.depart.pos[1], b[1]); }
      marques.update(pts); const N = E.cibles.length, tot = N && !REGLES[s.id]; marques.etapes(s, tot ? Math.min(s.L.length - 1, s.id === 'carabine' && player.weapons[0]?.ammo === 0 ? 2 : E.n || player.aiming || s.id === 'stase' && E.cibles.some(c => c.frozen > 0) || s.id === 'focus' && player.focusActive > .1 ? 1 : 0) : E.i, tot ? E.n / N : 0); const R = Math.max(0, s.limite - t); marques.suivi(`${tot ? `${E.n} sur ${N}, ` : ''}il reste ${Math.ceil(R)} s`, R < 8);
    },
  };
  return api;
}
