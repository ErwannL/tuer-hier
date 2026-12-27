// Indices en jeu : d'époque en époque, la cible ressemble de plus en plus au joueur. Rien ne déplace la cible (sa ronde ne dépend que du chrono,
// les traces en ont besoin) : tout passe par ses gestes, son souffle et son regard.
// En ville, il ne s'est pas encore brûlé : il ne se frotte pas la paume, il tient son gobelet à deux mains. Aux sables, ce n'est pas lui sous le masque : rien ne te ressemble. La veille, c'est toi.
import * as THREE from 'three';
import { B } from '../../actors/rig.js'; import { GESTES, boite } from './acteurs.js'; import { INDICES } from '../../story/story.js'; import { objet } from '../missions/objets.js';
const K = 'tuer-hier.histoire', sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lire = () => { try { const s = JSON.parse(localStorage.getItem(K)) ?? {}; return { cote: Math.sign(s.cote) || 0, vus: Array.isArray(s.vus) ? s.vus.filter(x => typeof x === 'string').slice(0, 60) : [] }; } catch { return { cote: 0, vus: [] }; } };
export function createIndices(ctx, game) {
  const { events: ev, clock, player, actors } = ctx, m = lire(), to = new THREE.Vector3(); let T = null, attente = 0, geste = 'paume', gk = 0, pas = 0, esquive = 0, penche = 0, vu = false, muetJusque = 0, t = 0, gobelet = null;
  const garder = () => { try { localStorage.setItem(K, JSON.stringify(m)); } catch { /* refusé */ } };
  const S = game.state, autre = () => S.chapter === 7, enJeu = () => S.phase === 'run' && S.mode === 'career' && actors.target?.alive && !S.finale && !actors.target.engin;
  ev.on('radio', e => { muetJusque = clock.real + (e.ms ?? 2500) / 1000 + .6; });
  /** Une réplique par indice et par partie, seulement quand la radio est libre. */
  function dire(k) { const id = k + (S.chapter + 1), l = INDICES[id]; if (!l || m.vus.includes(id) || clock.real < muetJusque || clock.t < 5) return; m.vus.push(id); garder(); const text = l.text.replace('{c}', penche > 0 ? 'droite' : 'gauche').replace('{b}', m.cote > 0 ? 'droite' : 'gauche'), ms = 1600 + text.length * 62; ctx.ui.hud.subtitle(l.who, text, ms); ev.emit('radio', { ms, who: l.who }); }
  function brancher(x) { // geste rejoué par-dessus la pose de repos
    T = x; attente = gk = penche = 0; vu = false; const an = x.body.anim; an.pose = (sd, p, f, n, pole) => { if (gk > .01) GESTES[geste](sd, p, f, n, pole, gk, t); };
    if ([3, 4, 8].includes(S.chapter)) { const v = x.lookT, set = v.set.bind(v); v.set = (a, b, c) => vu ? v.copy(player.eye).sub(x.headPos) : set(a, b, c); } // il te suit des yeux
  }
  ev.on('hit', e => {
    if (e.actor?.kind !== 'target' || e.weapon === undefined || S.mode !== 'career') return; const b = e.bone ?? e.actor.boneAt?.(e.point, e.part) ?? -1; let c = (b >= B.clavR && b <= B.thumbR) || (b >= B.thighR && b <= B.toeR) ? 1 : (b >= B.clavL && b <= B.thumbL) || (b >= B.thighL && b <= B.toeL) ? -1 : 0;
    if (!c && e.point) { to.copy(e.point).sub(e.actor.pos); const d = to.x * Math.cos(e.actor.yaw) - to.z * Math.sin(e.actor.yaw); if (Math.abs(d) > .03) c = Math.sign(d); } if (c && c !== m.cote) { m.cote = c; garder(); }
    if (!e.lethal && S.chapter >= 1) { ctx.audio.play('blessure', { pos: e.point ?? e.actor.pos, rate: autre() ? 1.3 : .97, vol: .9 }); dire('voix'); if (autre()) dire('droit'); } // il a mal avec ta voix ; aux sables, avec une autre
  });
  ev.on('shot', e => { if (!enJeu() || S.chapter < 1 || e.weapon === 'lame' || !e.dir || (e.by && e.by !== 'player') || autre()) return; to.copy(actors.target.chestPos).sub(player.eye); const L = to.length(); if (L > 90 || to.dot(e.dir) / L < .985 || penche) return; penche = esquive >= 0 ? 1 : -1; actors.target.fuite = .9; });
  return {
    memoire: m,
    update(dt) {
      if (!enJeu()) { if (gobelet) gobelet.visible = false; if (S.finale) reflet(dt); return; } const x = actors.target, c = S.chapter, an = x.body.anim; if (x !== T) brancher(x); t += dt;
      // de quel côté le joueur part d'habitude
      const lat = player.vel.x * Math.cos(player.yaw) - player.vel.z * Math.sin(player.yaw); if (Math.abs(lat) > 3) esquive = Math.max(-6, Math.min(6, esquive + Math.sign(lat) * dt));
      const d = x.pos.distanceTo(player.pos); if ((pas -= dt) < 0) { pas = .25; vu = d < 60 && (ctx.physics.los?.(player.eye, x.headPos) ?? true); }
      attente = x.o.wait ? attente + dt : 0;
      if (c === 3 && vu && d < 45 && d > 6) { if (gk < .02 && attente > .6) { geste = 'salut'; } } else if (gk < .02) geste = c > 4 ? 'tenir' : 'paume';
      const on = attente > .7 && attente < (c > 4 ? 4 : 2.5) && !autre() && c !== 8; gk += ((on ? 1 : 0) - gk) * (1 - Math.exp(-6 * dt)); if (gk > .8 && vu && d < 50) dire(geste);
      const tasse = (c === 5 || c === 6) && gk > .05; if (tasse || gobelet?.visible) { gobelet ??= objet(ctx, 'gobelet', false); gobelet.visible = tasse; if (tasse) { const L = an.p[B.handL], R = an.p[B.handR]; gobelet.position.set((L.x + R.x) / 2 - Math.sin(x.yaw) * .05, (L.y + R.y) / 2 - .02, (L.z + R.z) / 2 - Math.cos(x.yaw) * .05); } }
      if (penche) { x.fuite -= dt; an.lean = penche * sm(0, .3, x.fuite) * 1.5; if (x.fuite <= 0) { dire('esquive'); penche = 0; an.lean = 0; } } // penché du même côté que toi
      if (c === 7 && vu && d < 40 && m.cote && !x.o.wait) dire('droit'); if (c === 8 && vu && d < 45) dire('regard');
      if (c >= 2 && !autre() && m.cote && !x.o.wait) { boite(an, m.cote, dt); if (vu && d < 45) dire('boite'); }
      if (c === 4 || c === 8) x.st.crouch = vu && !!player.crouched; // il se baisse quand tu te baisses
    },
  };
  /** Dernière rencontre : il fait ce que tu fais, un temps après toi. */
  function reflet(dt) { const x = actors.target; if (!x?.alive || actors.finaleState === 'attente') { if (x && T !== x) { T = x; penche = 0; } return; } const lat = player.vel.x * Math.cos(player.yaw) - player.vel.z * Math.sin(player.yaw); penche += (Math.max(-1, Math.min(1, lat / 5)) - penche) * (1 - Math.exp(-5 * dt)); x.body.anim.lean = -penche * .9; x.st.crouch = !!player.crouched; x.st.pitch = Math.max(-.35, Math.min(.35, player.pitch)) * .8; }
}
