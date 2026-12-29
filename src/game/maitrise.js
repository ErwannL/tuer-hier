// Maîtrise d'une boucle : quatre sceaux, gardés pour toujours, à prendre dans n'importe quel ordre et en autant de courses qu'on veut. Tout est pur.
export const STYLE = 1000;
/** ok(run) : résumé de course (medals.js), déjà réussie. sans : missions où ce sceau n'a pas de sens (tout s'y fait à la lame, ou la cible est hors de portée d'un bras). */
export const SCEAUX = [
  { id: 'temps', nom: 'Temps', text: 'Rang S', ok: r => r.rank === 'S', sans: [] },
  { id: 'style', nom: 'Style', text: '1 000 points de style', ok: r => r.style >= STYLE, sans: [] },
  { id: 'precis', nom: 'Précision', text: 'Aucun tir manqué', ok: r => r.accuracy === 1, sans: ['lame', 'souffle', 'relais', 'courant'] },
  { id: 'lame', nom: 'Lame', text: 'La cible à la lame', ok: r => r.weapon === 'lame', sans: ['perchoir', 'souffle', 'camion', 'poursuite', 'front'] },
];
/** Sceaux possibles pour un type de mission ; les finales n'en ont pas. */
export const sceauxDe = type => type === 'finale' ? [] : SCEAUX.filter(s => !s.sans.includes(type));
export const gagnes = (run, type) => run.won ? sceauxDe(type).reduce((b, s) => b | (s.ok(run) ? 1 << SCEAUX.indexOf(s) : 0), 0) : 0;
export const a = (bits, s) => !!((bits ?? 0) >> SCEAUX.indexOf(s) & 1);
/** Sauvegardes d'avant : un rang S déjà obtenu vaut son sceau de temps. */
export const cleanSceaux = (x, rank) => (Number.isInteger(x) && x >= 0 && x < 1 << SCEAUX.length ? x : 0) | (rank === 'S' ? 1 : 0);
