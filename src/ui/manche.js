// Entre deux manches de multijoueur : classement qui se remplit, points gagnés, compte à rebours de la suivante.
import { h, color, time } from './dom.js';
import { TIMING } from '../net/match.js';
export function createManche(ctx, root) {
  const el = h('div.manche'); root.append(el); let end = 0, n = -1, compte = null;
  ctx.events.on('phase', e => {
    if (e.phase !== 'won' || ctx.game?.state.mode !== 'multi') { if (end) { end = 0; el.className = 'manche'; } return; }
    const net = ctx.net, L = net.ranking(true).filter(p => !p.spectator).slice(0, 8), last = net.round >= net.rounds, total = net.ranking(); compte = h('p.bientot'); n = -1; end = performance.now() + TIMING.result;
    el.replaceChildren(h('header', h('h2', `Manche ${net.round} sur ${net.rounds}`), compte), h('ol', L.map((p, i) => h('li', { class: p.me ? 'moi' : '', style: { '--c': color(p.color, '#e9e4da'), '--i': i } }, h('b', String(p.place || '·')), h('span', String(p.name ?? '').slice(0, 16)), h('i', p.time ? time(p.time) + ' s' : 'pas arrivé'), h('em', p.gain ? `+${p.gain}` : ''), h('strong', `${p.score} pts`), h('small', `${total.findIndex(q => q.id === p.id) + 1}${total.findIndex(q => q.id === p.id) ? 'e' : 'er'} au total`))))); el.className = 'manche la'; el.dataset.fin = last ? '1' : '';
  });
  return { update() { if (!end) return; const k = Math.max(0, Math.ceil((end - performance.now()) / 1000)); if (k !== n) { n = k; compte.textContent = el.dataset.fin ? 'Le podium arrive' : k ? `Manche suivante dans ${k}` : 'C’est reparti'; } } };
}
