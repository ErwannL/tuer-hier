// Causalité entre fantômes en salon : pur, même calcul chez l'autorité (serveur ou hôte) et chez chaque joueur.
// Le fantôme issu du parcours de X en manche n refait à la même heure les meurtres que X a commis pendant cette manche. Dès qu'un joueur casse cette histoire, ceux qui devaient mourir n'ont plus de passé à suivre : ils deviennent VIOLETS et improvisent (src/nav).
import { Playback } from '../game/recorder.js';
import { decoud } from '../vehicles/trace.js';

/** Une victime condamnée tombe toujours avant d'avoir tiré sur la cible (même marge qu'en solo, voir src/game/recorder.js). */
export const EARLY = 0.8;
/** Un fantôme touché sans être tué sort de sa course ce temps-là (riposte, puis retard rattrapé) : le meurtre prévu dans l'intervalle est raté. */
export const ECART = 3.6;
const perdu = (g, t) => (g?.der ?? []).some(a => t >= a && t <= a + ECART);
const JOUEUR = 0, TRACE = 1, FIN = 2; // à égalité d'heure : le tir d'un joueur, puis le meurtre enregistré (le tueur le plus récent d'abord), puis la fin d'un enregistrement
const ordre = (a, b) => a.t - b.t || a.q - b.q || b.n - a.n || (a.by < b.by ? -1 : +(a.by > b.by));
export const roundOf = gid => +gid.split('.')[1] || 0;
const inacheve = g => g.fini === 0;

/** Déroule la manche dans l'ordre des heures. plan absent : ce qui se passerait si aucun joueur n'intervenait. Rend { mort: Map(id -> { t, by, live }), viol: Map(id -> t0) }. */
function deroule(ghosts, plan) {
  const at = new Map(ghosts.map(g => [g.id, g])), ev = [], mort = new Map(), viol = new Map();
  for (const g of ghosts) {
    if (plan && g.dead) ev.push({ q: JOUEUR, v: g.id, by: g.dead, t: g.deadAt, n: 0 });
    if (inacheve(g)) ev.push({ q: FIN, v: g.id, by: '', t: g.time, n: 0 });
    const n = roundOf(g.id); for (const k of g.kills ?? []) { const v = at.get(k.g); if (v && roundOf(v.id) < n) ev.push({ q: TRACE, v: v.id, by: g.id, t: inacheve(v) ? k.t : Math.min(k.t, Math.max(0, v.time - EARLY)), n }); } // un parcours n'abat qu'un fantôme plus ancien
  }
  for (const e of ev.sort(ordre)) {
    if (mort.has(e.v)) continue;
    if (e.q === JOUEUR) { mort.set(e.v, { t: e.t, by: e.by, live: true }); continue; }
    if (viol.has(e.v)) continue; // un violet n'est plus où l'histoire le croit : aucun meurtre enregistré ne le touche
    if (e.q === FIN) viol.set(e.v, e.t);
    else if (!mort.has(e.by) && !viol.has(e.by) && !(plan && perdu(at.get(e.by), e.t))) mort.set(e.v, { t: e.t, by: e.by, live: false });
    else if (plan && (viol.has(e.by) || perdu(at.get(e.by), e.t) || plan.get(e.v)?.by === e.by)) viol.set(e.v, e.t); // le tueur manque au rendez-vous, ou dévie : sa victime dévie à l'heure dite
  }
  return { mort, viol };
}

/**
 * Destin de chaque fantôme de la manche. ghosts : [{ id, time, fini, kills: [{ g, t }], dead: joueur ou '', deadAt, bout, der: heures où un joueur l'a touché }].
 * lieu(gid, t) -> [x, y, z] ou null ; violet : voir src/nav/index.js. Sans eux, morts et heures de bascule restent justes, traj et tir des violets valent null.
 * Rend Map(id -> { mort: { t, by, live } | null, violet: t0 | null, traj | null, tir: heure du tir sur la cible ou null }).
 */
export function destins(ghosts, { era, lieu, violet } = {}) {
  const { mort, viol } = deroule(ghosts, deroule(ghosts, null).mort), out = new Map();
  for (const g of ghosts) {
    const m = mort.get(g.id) ?? null, t0 = viol.get(g.id) ?? null; let traj = null, tir = inacheve(g) ? null : g.time;
    if (t0 !== null) { const p = (inacheve(g) && t0 === g.time ? g.bout : null) ?? lieu?.(g.id, t0) ?? g.bout; traj = (p && violet?.({ gid: g.id, era, t0, p })) || null; tir = traj?.T ?? null; }
    out.set(g.id, { mort: m, violet: t0, traj, tir: tir !== null && m && m.t <= tir ? null : tir });
  }
  return out;
}

/** Meurtres commis en vrai par le joueur id pendant la manche, jusqu'à la fin de son parcours : ce que son nouveau fantôme refera. Abattre un violet ne laisse rien : à la manche suivante la victime est revenue à son histoire. */
export function killsOf(ghosts, id, time, fate = destins(ghosts)) {
  const a = []; for (const g of ghosts) { const { mort: m, violet: v } = fate.get(g.id); if (m?.live && m.by === id && m.t <= time && !(v !== null && v <= m.t)) a.push({ g: g.id, t: m.t }); } return a;
}

const HZ = 15, L = 16, dix = v => Math.round(v * 10) / 10 + 0; // une position : 12 octets, soit 16 caractères ; + 0 : jamais de -0, que JSON perd
const pose = (d, t) => { const n = Math.floor(d.length / L); if (!n) return null; const i = Math.max(0, Math.min(n - 1, Math.floor(t * HZ))), o = new Playback({ data: d.slice(i * L, (i + 2) * L), time: 0 }).at(t - i / HZ); return [dix(o.x), dix(o.y), dix(o.z)]; };
/** Position dans un enregistrement, sans le déplier en entier. lire(gid) -> texte réseau ou données seules. À 0,1 m près : la même chez tous. */
export const lieuDe = lire => (gid, t) => { const s = lire(gid); return s ? pose(decoud(s).data, t) : null; };
/** Fin réelle d'un enregistrement : la seconde de sa dernière position, et cette position. */
export const finDe = texte => Math.round(Math.max(0, Math.floor(decoud(texte).data.length / L) - 1) / HZ * 1000) / 1000;
export const boutDe = texte => pose(decoud(texte).data, 1e6);
