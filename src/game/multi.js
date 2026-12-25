// Multijoueur côté jeu : relie le réseau (src/net) à la scène. L'heure de course vient du salon.
import { SPAWNS } from '../world/layout.js';
import { Recorder } from './recorder.js';
const ERAS = ['nuit', 'crepuscule', 'zenith', 'neige', 'aube'];

export function createMulti(ctx, game, k) {
  const { events: ev, clock, player, actors, ui, post } = ctx, net = ctx.net, S = game.state, hud = ui.hud; const remotes = new Map(); let count = -1, done = false, stun = 0, era = 0;
  const active = () => S.mode === 'multi';
  function enter() { S.mode = 'multi'; S.finale = false; S.ghosts = []; actors.reset(); S.players = net.players; }
  const api = {
    async create(name) { const r = await net.create({ name }); if (r.ok) enter(); return r; },
    async join(code, name) { const r = await net.join({ code, name }); if (r.ok) enter(); return r; },
    ready: b => net.setReady(b),
    start() { return net.startMatch({ era: ERAS[era++ % ERAS.length], rounds: 5 }); },
    leave() { if (!active()) return; net.leave(); out(); },
    ghostKilled: id => net.ghostKilled(id),
    died() { const s = SPAWNS[S.spawn]; hud.toast('Tu repars du point d’insertion'); game.later(1500, () => { if (active() && S.phase === 'run' && !done) { player.spawn({ pos: s.pos, yaw: s.yaw }); player.enabled = !ui.current; } }); },
    pre() {
      const t = net.raceTime(); if (net.phase === 'run' || net.phase === 'count') clock.t = Math.max(0, t);
      if (net.phase === 'count' && t < 0) { const n = Math.ceil(-t); if (n !== count && n <= 3) ev.emit('countdown', { n }); count = n; }
      if (stun > 0) { stun -= clock.realDt; post.state.glitch = Math.max(0, stun / 2); if (stun <= 0 && S.phase === 'run' && player.alive && !done) player.enabled = !ui.current; }
    },
    post() {
      S.players = net.players; S.round = net.round; S.rounds = net.rounds;
      if (net.phase === 'run' || net.phase === 'count') net.sendState({ pos: player.pos, yaw: player.yaw, pitch: player.pitch, flags: player.flags, health: player.health });
    },
  };
  function out() { remotes.clear(); stun = 0; S.players = []; }
  net.on('load', async ({ era: e, spawn, ghosts }) => {
    if (!active()) return; k.bump(); done = false; count = -1; remotes.clear(); hud.show(false); await game.loadEra(e); if (!active()) return;
    game.stage({ era: e, spawn, guards: .25, ghosts: ghosts.map(g => ({ rec: g.rec, label: g.label, color: g.color, owner: g.ownerId, id: g.id })) });
    for (const p of net.players) if (!p.me && !p.spectator && p.online) { const r = actors.addRemote(p.id, { name: p.name, color: p.color }); r.netId = p.id; remotes.set(p.id, r); }
    ui.hide(); k.setCam(null); player.lock(); player.lookEnabled = true; hud.show(true); hud.objective(SPAWNS[spawn].name, `Manche ${net.round} sur ${net.rounds}`); game.setPhase('countdown'); net.loaded();
  });
  net.on('go', () => { if (!active() || net.me?.spectator) return; ev.emit('countdown', { n: 0 }); k.newRecorder(new Recorder({ name: net.name, spawn: net.spawn, era: net.era })); clock.running = true; player.enabled = !ui.current; game.setPhase('run'); });
  net.on('state', ({ id, s }) => { const r = remotes.get(id); if (r) r.push(s); });
  net.on('left', ({ player: { id } }) => { const r = remotes.get(id); if (r) { actors.remove(r); remotes.delete(id); } });
  net.on('ghostDead', ({ ghost }) => { const g = k.ghostRow(ghost?.id ?? ghost); if (g?.alive && g.actor.alive) g.actor.die({ by: 'remote', part: 'body' }); });
  net.on('desync', ({ me, ms }) => { if (!me) return; stun = ms / 1000; player.enabled = false; hud.toast('Désynchronisé'); });
  net.on('finish', ({ player: p }) => { if (active() && !p.me) hud.killfeed(`${p.name} a tué la cible`); });
  net.on('rejected', ({ why }) => { console.warn('[salon] parcours refusé :', why); if (active()) hud.toast('Ton parcours n’a pas pu être validé', 4000); });
  net.on('deadline', () => { if (!done) hud.toast('Le premier est arrivé : 20 s pour finir', 4000); });
  net.on('result', ({ ranking, last }) => { if (!active()) return; k.endRun(); game.setPhase('won'); const me = net.me; if (me?.gain) hud.toast(`${me.place}e, +${me.gain} pts`, 4000); (ranking ?? []).slice(0, 4).forEach((p, i) => hud.killfeed(`${i + 1}. ${p.name}, ${p.score} pts`)); if (last) hud.toast('Dernière manche terminée', 3000); });
  net.on('podium', ({ ranking }) => { if (!active()) return; hud.show(false); player.unlock(); actors.reset(); game.orbit(); game.setPhase('menu'); ui.show('podium', { ranking }); });
  net.on('phase', () => { if (active() && net.phase === 'lobby' && ui.current !== 'lobby') { game.orbit(); ui.show('lobby'); } });
  net.on('error', ({ why }) => { if (!active()) return; out(); S.mode = null; k.bump(); player.enabled = false; player.unlock(); hud.show(false); actors.reset(); game.orbit(); game.setPhase('menu'); ui.show('multi', { why }); });
  ev.on('remoteHit', ({ actor, point }) => { if (active()) net.hitPlayer(actor.netId, point); });
  ev.on('targetKilled', e => { if (!active() || S.phase !== 'run' || done || e.by !== 'player') return; done = true; const t = net.raceTime(); net.sendRecording(k.getRecorder().finish(t)); hud.toast('Cible abattue. On attend les autres.', 5000); player.enabled = false; });
  return api;
}
