// Multijoueur côté jeu : relie le réseau (src/net) à la scène. L'heure de course vient du salon.
import { SPAWNS, erasPretes } from '../world/layout.js';
import { Recorder } from './recorder.js'; import { gestes, fantomeDe } from './rejeu.js'; import { ECART } from '../net/causality.js'; import { chargeNav } from '../nav/index.js';

export function createMulti(ctx, game, k) {
  const ERAS = erasPretes(), { events: ev, clock, player, actors, ui, post } = ctx, net = ctx.net, S = game.state, hud = ui.hud; const remotes = new Map(); let count = -1, done = false, parti = false, stun = 0, era = 0, loading = false, suite = Promise.resolve(), tour = 0, pourquoi = '';
  /** Un fantôme neuf pour cette ligne, sur son enregistrement. */
  function naitre(g) { actors.remove(g.actor); g.actor = actors.addGhost(g.rec, { color: g.color, label: g.label, owner: g.owner }); g.actor.netId = g.id; g.alive = true; g.struck = false; g.traj = null; }
  /**
   * Destin de chaque fantôme, calculé comme l'autorité (src/net/causality.js) : meurtres refaits, déraillements, et retour en arrière quand le tir d'un ami arrive en retard.
   * Temps à battre : le plus proche tir à venir sur la cible.
   */
  function replay(t) {
    const D = net.destins(); let best = null;
    for (const g of S.ghosts) {
      const f = D.get(g.id); if (!f) continue; if (g.alive && !g.traj && net.ghosts?.find?.(x => x.id === g.id)?.der?.some(a => t >= a && t < a + ECART)) g.actor.secoue(.3); // un ami l'a touché : violet chez tous
      for (const x of gestes(g, f, t)) {
        if (x === 'revient') naitre(g);
        else if (x === 'rejoint') { g.traj = null; g.actor.rejoint(); }
        else if (x === 'devie') { const muet = !!g.dit || t - f.violet > 3; g.dit = true; g.traj = f.traj; g.actor.devie(f.traj, { muet }); if (!muet) hud.toast(g.owner === net.id ? 'Ton fantôme déraille' : `${fantomeDe(g.label)} déraille`, 3200); } // un seul éclat par manche, et rien pour qui arrive après
        else if (f.mort.live) { g.alive = false; if (g.actor.alive) g.actor.die({ by: 'remote', part: 'body' }); }
        else { const by = k.ghostRow(f.mort.by); g.alive = false; g.struck = true; if (by?.actor.alive) by.actor.strike(g.actor); else g.actor.die({ by: 'ghost', part: 'body' }); hud.killfeed({ killer: by?.label ?? 'Un fantôme', victim: g.label }); }
      }
      g.time = f.tir ?? g.actor.time; g.doomed = f.tir == null; if (g.alive && f.tir != null && f.tir >= t && (best === null || f.tir < best)) best = f.tir;
    }
    S.timeToBeat = best;
  }
  const active = () => S.mode === 'multi';
  function enter() { S.mode = 'multi'; S.finale = false; S.ghosts = []; actors.reset(); S.players = net.players; }
  /** Le joueur a pu quitter l'écran pendant que le salon répondait : on raccroche au lieu de lui prendre son menu ou sa course. */
  async function ouvrir(f) { const la = ui.current, r = await f(); if (!r.ok) return r; if (ui.current !== la || S.mode && !active()) { net.leave(); return { ok: false, why: 'Annulé.' }; } enter(); return r; }
  const api = {
    create: name => ouvrir(() => net.create({ name })),
    join: (code, name) => ouvrir(() => net.join({ code, name })),
    ready: b => net.setReady(b),
    start() { return net.startMatch({ era: ERAS[era++ % ERAS.length], rounds: 5 }); },
    leave() { if (!active()) return; net.leave(); out(); },
    /** Peut-on bouger ? Ni après avoir fini, ni mort, ni désynchronisé, même en sortant de la pause. */
    free: () => S.phase === 'run' && !done && stun <= 0 && player.alive,
    ghostKilled: id => net.ghostKilled(id),
    died() { const s = SPAWNS[S.spawn]; hud.toast('Tu repars du point d’insertion'); game.later(1500, () => { if (active() && S.phase === 'run' && !done) { player.spawn({ pos: s.pos, yaw: s.yaw }); player.enabled = !ui.current; } }); },
    pre() {
      const t = net.raceTime(); if (net.phase === 'run' || net.phase === 'count') clock.t = Math.max(0, t);
      if (net.phase === 'count' && t < 0) { const n = Math.ceil(-t); if (n !== count && n <= 3) ev.emit('countdown', { n }); count = n; }
      if (stun > 0) { stun -= clock.realDt; post.state.glitch = Math.max(0, stun / 2); if (stun <= 0 && S.phase === 'run' && player.alive && !done) player.enabled = !ui.current; }
    },
    post() {
      S.players = net.players; S.round = net.round; S.rounds = net.rounds;
      if (S.phase === 'run' && net.phase === 'run' && S.ghosts.length) replay(clock.t);
      if (net.phase === 'run' || net.phase === 'count') net.sendState({ pos: player.pos, yaw: player.yaw, pitch: player.pitch, flags: player.flags, health: player.health, veh: ctx.vehicles.current });
    },
  };
  function out() { remotes.clear(); stun = 0; post.state.glitch = 0; S.players = []; tour++; }
  /** La manche est finie, l'écran passe à autre chose : ni engin, ni trace, ni consigne derrière. */
  function vide() { stun = 0; post.state.glitch = 0; clock.running = false; player.enabled = false; game.paradoxe.fin(); ctx.vehicles.reset(); actors.reset(); remotes.clear(); S.ghosts = []; hud.objective(null); hud.subtitle(null, ''); hud.show(false); }
  function ami(p) { if (p.me || p.spectator || !p.online || remotes.has(p.id)) return; const r = actors.addRemote(p.id, { name: p.name, color: p.color }); r.netId = p.id; remotes.set(p.id, r); }
  net.on('load', async ({ era: e, spawn, ghosts }) => {
    if (!active()) return; k.bump(); done = parti = false; count = -1; remotes.clear(); hud.show(false); loading = true; const n = ++tour;
    // deux manches lancées coup sur coup : l'une charge après l'autre, et seule la dernière est montée
    const mien = suite = suite.catch(() => {}).then(() => n === tour ? Promise.all([game.loadEra(e), chargeNav(e).catch(x => console.warn('[salon] trajets violets absents :', x))]) : null); try { await mien; } finally { if (n === tour) loading = false; }
    if (!active()) { loading = false; if (!S.mode && !ui.current) ui.show('multi', { why: pourquoi }); return; } if (n !== tour) { if (net.phase === 'lobby' && !ui.current) ui.show('lobby'); return; } // salon perdu pendant le chargement : l'écran de chargement s'est refermé, on rend un menu
    game.stage({ era: e, spawn, guards: .25, ghosts: ghosts.map(g => ({ rec: g.rec, label: g.label, color: g.color, owner: g.ownerId, id: g.id })) });
    for (const [i, g] of S.ghosts.entries()) { g.rec = ghosts[i].rec; g.owner = ghosts[i].ownerId; }
    for (const p of net.players) ami(p);
    ui.hide(); k.setCam(null); player.lock(); player.lookEnabled = true; hud.show(true); hud.objective(SPAWNS[spawn].name, `Manche ${net.round} sur ${net.rounds}`); game.setPhase('countdown'); net.loaded(); if (net.phase === 'run') go(); // chargement plus long que le compte à rebours : le départ a déjà sonné
  });
  function go() { if (!active() || loading || net.me?.spectator) return; ev.emit('countdown', { n: 0 }); parti = true; k.newRecorder(new Recorder({ name: net.name, spawn: net.spawn, era: net.era })); clock.running = true; player.enabled = !ui.current; game.setPhase('run'); }
  net.on('go', go);
  net.on('state', ({ id, s }) => { const r = remotes.get(id); if (r) r.push(s); });
  net.on('back', ({ player: p }) => { if (active() && !loading && /countdown|run/.test(S.phase)) ami(p); }); // absent au départ, revenu en pleine manche
  net.on('left', ({ player: { id } }) => { const r = remotes.get(id); if (r) { actors.remove(r); remotes.delete(id); } });
  net.on('ghostDead', ({ ghost }) => { const g = k.ghostRow(ghost?.id ?? ghost); if (g?.alive && g.actor.alive) g.actor.die({ by: 'remote', part: 'body' }); });
  net.on('desync', ({ me, ms }) => { if (!me) return; stun = ms / 1000; player.enabled = false; hud.toast('Désynchronisé'); });
  net.on('boum', ({ k: cle }) => { if (active() && S.phase === 'run') game.paradoxe.boum(cle); });
  net.on('finish', e => { const p = e.player; if (active() && p && !p.me) hud.killfeed(`${p.name} a tué la cible`); });
  net.on('rendre', () => { const r = parti && active() ? k.getRecorder() : null; if (r?.last) net.sendRecording(r.finish(r.last.t), false); }); // manche finie sans avoir tué la cible : le parcours fait quand même un fantôme
  net.on('rejected', ({ why }) => { console.warn('[salon] parcours refusé :', why); if (active()) hud.toast('Ton parcours n’a pas pu être validé', 4000); });
  net.on('deadline', () => { if (!done) hud.toast('Le premier est arrivé : 20 s pour finir', 4000); });
  net.on('result', ({ ranking, last }) => { if (!active()) return; k.endRun(); game.setPhase('won'); const me = net.me; if (me?.gain) hud.toast(`${me.place}e, +${me.gain} pts`, 4000); (ranking ?? []).slice(0, 4).forEach((p, i) => hud.killfeed(`${i + 1}. ${p.name}, ${p.score} pts`)); if (last) hud.toast('Dernière manche terminée', 3000); });
  net.on('podium', ({ ranking }) => { if (!active()) return; k.bump(); vide(); player.unlock(); game.orbit(); game.setPhase('menu'); ui.show('podium', { ranking }); });
  net.on('phase', () => { if (active() && net.phase === 'lobby' && ui.current !== 'lobby') { k.bump(); vide(); player.unlock(); game.orbit(); game.setPhase('menu'); ui.show('lobby'); } });
  net.on('error', ({ why }) => { if (!active()) return; pourquoi = why; const charge = loading; game.quit(); if (!charge) ui.show('multi', { why }); }); // même rangement que « Quitter »
  ev.on('remoteHit', ({ actor, point }) => { if (active()) net.hitPlayer(actor.netId, point); });
  ev.on('targetKilled', e => { if (!active() || S.phase !== 'run' || done || e.by !== 'player') return; done = true; const t = net.raceTime(); net.sendRecording(k.getRecorder().finish(t)); hud.toast('Cible abattue. On attend les autres.', 5000); player.enabled = false; });
  return api;
}
