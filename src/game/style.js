// Score de style : les actions s'enchaînent en série, la série multiplie. Style est pur (testé), bindStyle l'attache au jeu.
import { F } from './recorder.js';

/** Étiquettes et points. L'ordre est celui de l'affichage : le plus parlant d'abord. */
export const ACTES = {
  cible: ['Cible Zéro', 300], exploit: ['Exploit', 100], triple: ['Triple', 250], double: ['Double', 150], lame: ['À la lame', 150], tete: ['Tête', 100], mur: ['Sur le mur', 180], air: ['En l’air', 120], glisse: ['En glissade', 120], dash: ['Dans l’élan', 80], loin: ['De loin', 100], trace: ['Trace abattue', 100], paradoxe: ['Paradoxe', 120], elim: ['Abattu', 50], frole: ['Frôlé', 40],
};
/** Exploits nommés : deux gestes dans la même mort. Le premier qui convient donne son nom à la ligne, à la place des deux étiquettes. */
export const EXPLOITS = [
  [['mur', 'lame'], 'Araignée'], [['air', 'lame'], 'Faucon'], [['glisse', 'lame'], 'Faux'], [['dash', 'lame'], 'Éclair'], [['mur', 'tete'], 'Funambule'], [['glisse', 'tete'], 'Rasoir'], [['air', 'tete'], 'Plongeon'], [['air', 'loin'], 'Oiseau de nuit'], [['tete', 'loin'], 'Fil du temps'], [['dash', 'tete'], 'Coup de vent'],
];
/** Une série tient WINDOW secondes ; un geste (saut, élan, glissade, mur) la prolonge un peu. */
export const WINDOW = 5, KEEP = 2.2, DOUBLE = 1.7, LONG = 40, MAX_MULT = 4;
export const mult = n => Math.min(MAX_MULT, 1 + Math.max(0, n - 1) * .25);

export class Style {
  constructor() { this.reset(); }
  reset() { this.n = 0; this.chain = 0; this.until = -1; this.total = 0; this.bestN = 0; this.kills = 0; this.lastKill = -9; this.burst = 0; this.tags = {}; this.noms = []; }
  /** Une action à l'instant t, avec toutes ses étiquettes. Rend l'évènement combo. */
  act(kinds, t, dist = 0) {
    if (this.n && t > this.until) this.close(); const ex = EXPLOITS.find(e => e[0].every(k => kinds.includes(k))); if (ex) { kinds = [...kinds, 'exploit']; if (!this.noms.includes(ex[1])) this.noms.push(ex[1]); }
    kinds = Object.keys(ACTES).filter(k => kinds.includes(k)); let pts = 0; for (const k of kinds) { pts += ACTES[k][1]; this.tags[k] = (this.tags[k] ?? 0) + 1; }
    this.n++; this.bestN = Math.max(this.bestN, this.n); this.until = t + WINDOW; pts = Math.round(pts * mult(this.n) / 10) * 10; this.chain += pts;
    const shown = ex ? kinds.filter(k => k === 'cible' || k === 'exploit' || k === 'double' || k === 'triple').sort((a, b) => (b === 'exploit') - (a === 'exploit')) : kinds.length > 1 ? kinds.filter(k => k !== 'elim') : kinds, label = shown.slice(0, 2).map(k => k === 'exploit' ? ex[1] : k === 'loin' ? `${Math.round(dist)} m` : ACTES[k][0]).join(', ');
    return { n: this.n, points: pts, total: this.chain, label, exploit: ex?.[1] ?? null, kind: kinds[0], mult: mult(this.n) };
  }
  /** Mort donnée par le joueur : ajoute double et triple. */
  kill(kinds, t, dist) { this.burst = t - this.lastKill <= DOUBLE ? this.burst + 1 : 1; this.lastKill = t; this.kills++; return this.act([...kinds, ...(this.burst > 2 ? ['triple'] : this.burst > 1 ? ['double'] : []), ...(dist >= LONG ? ['loin'] : [])], t, dist); }
  keep(t) { if (this.n && t <= this.until) this.until = Math.max(this.until, t + KEEP); }
  /** Rend le total de la série quand elle vient de finir, sinon 0. */
  update(t) { return this.n && t > this.until ? this.close() : 0; }
  close() { const c = this.chain; this.total += c; this.n = 0; this.chain = 0; this.until = -1; return c; }
  left(t) { return this.n ? Math.max(0, Math.min(1, (this.until - t) / WINDOW)) : 0; }
}

/** Écoute le jeu. on() dit si une course est en cours. hurt : coups reçus dans la course. */
export function bindStyle(ctx, on) {
  const ev = ctx.events, S = new Style(), st = { S, hurt: 0, others: 0 }; let dashAt = -9, near = 0, nearCool = 0;
  const p = () => ctx.player, now = () => ctx.clock.t, send = e => ev.emit('combo', e);
  st.reset = () => { S.reset(); st.hurt = st.others = 0; dashAt = -9; near = nearCool = 0; };
  st.end = () => { const c = S.n ? S.close() : 0; if (c) ev.emit('comboEnd', { total: c }); return S.total; };
  ev.on('kill', e => {
    if (e.by !== 'player' || !on()) return; const P = p(), a = e.actor, k = [a.kind === 'target' ? 'cible' : a.kind === 'ghost' ? 'trace' : 'elim'], t = now(); if (a.kind !== 'target') st.others++;
    if (e.weapon === 'lame') k.push('lame'); else if (e.part === 'head') k.push('tete');
    if (P.state === 'wall') k.push('mur'); else if (P.sliding) k.push('glisse'); else if (!(P.flags & F.ground) && P.state !== 'mantle') k.push('air'); if (t - dashAt < .7) k.push('dash');
    send(S.kill(k, t, e.weapon === 'lame' ? 0 : a.pos.distanceTo(P.pos)));
  });
  ev.on('enemyShot', e => { // balle passée à moins de 80 cm de la tête, sans mur entre les deux
    if (!on() || !p().alive || nearCool > 0) return; const E = p().eye, x = E.x - e.pos.x, y = E.y - e.pos.y, z = E.z - e.pos.z, k = x * e.dir.x + y * e.dir.y + z * e.dir.z; if (k < 3) return;
    if (Math.hypot(x - e.dir.x * k, y - e.dir.y * k, z - e.dir.z * k) < .8 && ctx.physics.los(e.pos, E)) near = 1;
  });
  ev.on('paradoxe', e => { if (on() && e.n % 2) send(S.act(['paradoxe'], now())); });
  ev.on('playerHurt', () => { near = 0; if (on()) st.hurt++; });
  ev.on('dash', () => { dashAt = now(); S.keep(now()); }); for (const n of ['jump', 'mantle']) ev.on(n, () => S.keep(now())); for (const n of ['slide', 'wallrun']) ev.on(n, e => { if (e.on) S.keep(now()); });
  st.update = dt => { if (nearCool > 0) nearCool -= dt; if (near && on()) { near = 0; nearCool = 1.2; send(S.act(['frole'], now())); } const c = S.update(now()); if (c) ev.emit('comboEnd', { total: c }); };
  return st;
}
