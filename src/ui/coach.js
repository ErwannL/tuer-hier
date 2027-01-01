// Prise en main : une bulle à la fois, au bon moment, qui part dès que le geste est fait. Jamais deux fois.
import { h } from './dom.js';
import { keyName, onLayout, padName } from './keys.js';
import { nomTactile } from './tactile.js'; import { DEFAULT_KEYS, DEFAULT_PAD } from '../player/input.js';

const near = (ctx, r) => { const T = ctx.actors?.target; return T?.alive && T.pos.distanceTo(ctx.player.pos) < r; };
/** Une image rémanente vient d'apparaître, devant le joueur et pas trop loin. */
const image = { t: -9, p: null }, imageVue = c => { if (!image.p || c.clock.real - image.t > 1.6) return false; const e = c.camera.matrixWorld.elements, x = image.p.x - e[12], y = image.p.y + 1 - e[13], z = image.p.z - e[14], d = Math.hypot(x, y, z); return d < 32 && -(x * e[8] + y * e[9] + z * e[10]) > d * .75; };
/** when(ctx) : la bulle a un sens maintenant. Les quatre premières s'enchaînent dès la première course. */
const STEPS = [
  { id: 'bouger', keys: ['forward', 'left', 'back', 'right'], pad: 'Stick gauche', text: 'pour courir. La souris tourne la tête.', tactText: 'pour courir. Glisse le pouce droit pour tourner la tête.', padText: 'pour courir. Le stick droit tourne la tête.', moved: 4 },
  { id: 'tirer', keys: ['fire'], pad: 'RT', text: 'pour tirer. Essaie, personne n’écoute.', ev: 'shot' },
  { id: 'sauter', keys: ['jump'], pad: 'A', text: 'pour sauter. Encore une fois en l’air : double saut.', ev: 'jump' },
  { id: 'glisser', keys: ['sprint', 'crouch'], plus: true, pad: 'Stick gauche, puis B', text: 'pour sprinter puis glisser.', ev: 'slide' },
  { id: 'elan', keys: ['dash'], pad: 'LB', text: 'pour un élan. Deux charges, elles reviennent.', ev: 'dash', wait: 6 },
  { id: 'viser', keys: ['aim'], pad: 'LT', text: 'pour viser, et encore une fois pour arrêter. La tête, c’est plus court.', tenuText: 'pour viser. La tête, c’est plus court.', when: c => near(c, 60), done: c => c.player.aiming },
  { id: 'focus', keys: ['focus'], pad: 'Stick droit', text: 'pour ralentir le monde autour de toi.', when: c => c.game.state.loop > 0 && near(c, 45), done: c => c.player.focusActive > .3 },
  { id: 'grappin', keys: ['grapple'], pad: 'Croix à droite', text: 'le grappin est dans ta main : vise un toit et tire, il t’y monte. Saute pour lâcher.', when: c => c.player.grapple?.can, ev: 'grapple' },
  { id: 'paradoxe', keys: [], pad: '', text: 'Un × au-dessus d’une trace : la tuer change la suite, et arrête le chrono un instant.', when: c => c.game.state.ghosts.some(g => g.alive && g.poids > 1 && g.dist < 60), ev: 'paradoxe' },
  { id: 'volant', keys: ['jump'], pad: 'A', text: 'pour le frein à main. L’arrière glisse, garde le volant tourné.', when: c => c.player.vehicle && c.player.vehicle.speed > 11, done: c => c.player.vehicle?.corps.cmd.main },
  { id: 'vue', keys: ['view'], pad: 'Croix à droite', text: 'pour voir l’engin de derrière.', when: c => c.player.vehicle && c.player.vehicle.speed > 6, done: c => c.player.vehicle?.modele.dedans === false },
  { id: 'sauteur', keys: ['vehicle'], pad: 'Y', text: 'pour sauter en marche. Tu gardes l’élan.', when: c => c.player.vehicle && c.player.vehicle.speed > 14, ev: 'vehicleExit' },
  { id: 'lame', keys: ['melee'], pad: 'RB', text: 'pour la lame. À portée de bras.', when: c => near(c, 9), ev: 'slash' },
  { id: 'remanence', keys: [], pad: '', text: 'Une silhouette verte, en tranches : une image du passé. Elle ne te voit pas, elle ne te fait rien.', when: c => imageVue(c) },
];
/** Une trace vient de sortir de son passé : l'explication passe devant toute autre bulle, qui reviendra après. */
const ECART = { id: 'ecart', keys: [], pad: '', long: 11, text: 'Tu as dérangé cette trace sans la tuer : elle dévie, donc elle devient violette. Elle riposte, puis reprend sa course en bleu. Ce qu’elle devait faire entre-temps est raté.' };
export function createCoach(ctx, root) {
  const el = h('div.bulle', { role: 'status' }); root.append(el); let cur = null, shown = false, t = 0, rest = 0, urgent = false, runT = 0, x = 0, z = 0, dist = 0;
  const mode = () => { const I = ctx.player?.input; return I?.usingPad ? 1 : I?.tactile ? 2 : 0; }, done = id => ctx.game?.save?.agent?.coach.includes(id);
  function finish(s) { ctx.game.coachDone(s.id); if (cur === s) { cur = null; rest = .5; el.className = 'bulle fait'; } }
  for (const s of STEPS) if (s.ev) ctx.events.on(s.ev, e => { if (ctx.game?.state.phase !== 'run' || done(s.id) || e?.on === false || (s.ev === 'shot' && e.by !== 'player')) return; finish(s); });
  ctx.events.on('anomaly', e => { if (e.kind === 'echo') { image.t = ctx.clock.real; image.p = e.pos; } });
  ctx.events.on('ghostDerange', () => { urgent = true; });
  function show(s) {
    cur = s; t = 0; shown = mode(); const K = ctx.settings?.keys ?? {}, pad = shown === 1, doigt = shown === 2, PM = ctx.player.input?.padMap ?? DEFAULT_PAD, last = PM[s.keys.at(-1)], b = last == null ? s.pad : (s.plus ? 'Stick gauche, puis ' : '') + padName(last), names = doigt ? [...new Set(s.keys.map(a => nomTactile(a, ctx.player.input.volant)))] : s.keys.map(a => keyName(K[a] ?? DEFAULT_KEYS[a]));
    el.replaceChildren(...(pad ? b ? [h('kbd', b)] : [] : names.flatMap((n, i) => [s.plus && i ? ' puis ' : null, h('kbd', n)]).filter(Boolean)), h('span', pad ? s.padText ?? s.tenuText ?? s.text : doigt ? s.tactText ?? s.tenuText ?? s.text : s.tenuText && !ctx.settings?.aimLock ? s.tenuText : s.text)); el.className = s === ECART ? 'bulle violette la' : 'bulle la';
  }
  onLayout(() => { if (cur) { const k = t; show(cur); t = k; } });
  return { update() {
    const g = ctx.game, on = g?.state.phase === 'run' && g.state.mode !== 'multi' && g.state.mode !== 'epreuve' && ctx.player.alive && !ctx.player.guide; /* mené par une scène : plus de conseils */ if (!on) { if (cur || el.className !== 'bulle') { cur = null; el.className = 'bulle'; } urgent = false; runT = 0; dist = 0; x = ctx.player?.pos.x ?? 0; z = ctx.player?.pos.z ?? 0; return; }
    const dt = ctx.clock.realDt, P = ctx.player.pos; runT += dt; dist += Math.min(1, Math.hypot(P.x - x, P.z - z)); x = P.x; z = P.z;
    if (urgent) { urgent = false; if (cur !== ECART && !done('ecart')) { rest = 0; show(ECART); } }
    if (cur) { if (shown !== mode()) { const k = t; show(cur); t = k; } t += dt; if (cur.moved ? dist > cur.moved : cur.done?.(ctx)) finish(cur); else if (cur !== ECART && ['volant', 'vue', 'sauteur'].includes(cur.id) !== !!ctx.player.vehicle && t > .4) { cur = null; rest = .4; el.className = 'bulle'; } else if (t > (cur.long ?? (STEPS.indexOf(cur) < 4 ? 14 : 7))) { ctx.game.coachDone(cur.id); cur = null; rest = 4; el.className = 'bulle'; } return; }
    if ((rest -= dt) > 0) return; const roule = !!ctx.player.vehicle; for (const s of STEPS) if (!done(s.id) && ['volant', 'vue', 'sauteur'].includes(s.id) === roule && runT > (s.wait ?? 0) && (!s.when || s.when(ctx))) { show(s); return; }
  } };
}
