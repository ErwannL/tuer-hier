// Causalité d'une boucle : ce que chaque trace a fait, à quelle heure, et ce que cela entraîne. Tout est pur ; paradoxe.js l'attache au jeu.
/**
 * Un acte : { a, k, t, c? }.  a = 'x' objet qui explose (k : son id), 'g' garde ou machine abattus (k : id du poste),
 * 'p' passage à découvert devant un garde déjà mort (s'il vit encore, il abat la trace), 'b' verre ou lampe cassés (k : 'x,y,z').
 * c : id de l'explosion qui en est la cause. Un meurtre de trace : { k: clé, t, c? } dans rec.kills.
 */
const MAX_ACTES = 160, RANG = { x: 0, b: 1, g: 2, p: 3, k: 4 };
export const cleanActs = a => Array.isArray(a) ? a.filter(x => x && RANG[x.a] < 4 && typeof x.k === 'string' && x.k.length <= 40 && Number.isFinite(x.t) && x.t >= 0).slice(0, MAX_ACTES).map(x => ({ a: x.a, k: x.k, t: x.t, ...(typeof x.c === 'string' && x.c.length <= 40 ? { c: x.c } : null) })) : [];
/** Marge avant le tir d'une trace sur la cible : une victime condamnée tombe toujours avant d'avoir tiré. */
export const EARLY = .8;

/**
 * Déroule le futur. rows : [{ key, time, alive, kills, acts }].
 * monde : { casse: Map(id -> auteur), morts: Map(poste -> auteur), existe(a, k) } : ce qui est déjà arrivé dans cette boucle, et ce qui s'y trouve.
 * manques : Set('tueur>victime') des meurtres de traces ratés dans cette boucle (le tueur était sorti de sa course).
 * Rend { props, gardes, traces : Map(id ou row -> { t, by, garde?, c? }), file : évènements qui auront lieu, dans l'ordre }.
 */
export function derouler(rows, { casse = new Map(), morts = new Map(), existe = () => true, manques = null } = {}) {
  const ev = [], at = new Map(rows.map(r => [r.key, r])), props = new Map(), gardes = new Map(), traces = new Map(), faits = new Map(rows.map(r => [r, new Set()])), file = [];
  for (const [k, by] of casse) props.set(k, { t: -1, by }); for (const [k, by] of morts) gardes.set(k, { t: -1, by });
  for (const r of rows) {
    if (!r.alive) { traces.set(r, { t: -1, by: null }); continue; }
    for (const e of r.acts ?? []) if (e.t < r.time && (e.a === 'b' || existe(e.a, e.k))) ev.push({ ...e, row: r });
    for (const e of r.kills ?? []) { if (manques?.has(r.key + '>' + e.k)) continue; const v = at.get(e.k); if (v && v !== r) ev.push({ a: 'k', k: e.k, v, c: e.c, row: r, t: Math.min(e.t, Math.max(0, v.time - EARLY)) }); }
  }
  ev.forEach((e, i) => { e.i = i; }); ev.sort((p, q) => p.t - q.t || RANG[p.a] - RANG[q.a] || p.i - q.i);
  for (const e of ev) {
    if (traces.has(e.row) || e.c && !faits.get(e.row).has(e.c)) continue; // l'auteur est mort avant, ou la cause n'a pas eu lieu
    const o = { t: e.t, by: e.row, ...(e.c ? { c: e.c } : null) };
    if (e.a === 'x') { const d = props.get(e.k); if (d && d.by !== e.row) continue; faits.get(e.row).add(e.k); if (!d) { props.set(e.k, o); file.push(e); } }
    else if (e.a === 'g') { if (!gardes.has(e.k)) { gardes.set(e.k, o); file.push(e); } }
    else if (e.a === 'p') { if (!gardes.has(e.k)) { traces.set(e.row, { t: e.t, by: null, garde: e.k }); file.push(e); } }
    else if (e.a === 'k') { if (!traces.has(e.v)) { traces.set(e.v, o); file.push(e); } }
    else file.push(e);
  }
  return { props, gardes, traces, file };
}

/**
 * Ce qui change entre deux futurs, dans l'ordre du temps : [{ sorte: 'prop' | 'garde' | 'trace', id, sauve, t }].
 * sauve : la chose devait arriver et n'arrive plus. Ce qui vient d'arriver pour de bon (t < 0) n'est pas un changement : c'est la cause.
 */
export function difference(avant, apres) {
  const L = []; for (const [sorte, m] of [['prop', 'props'], ['garde', 'gardes'], ['trace', 'traces']]) {
    for (const [id, x] of avant[m]) if (x.t >= 0 && !apres[m].has(id)) L.push({ sorte, id, sauve: true, t: x.t, by: x.by, c: x.c });
    for (const [id, x] of apres[m]) if (x.t >= 0 && !avant[m].has(id)) L.push({ sorte, id, sauve: false, t: x.t, by: x.by, c: x.c, garde: x.garde });
  }
  return L.sort((p, q) => p.t - q.t);
}
/** Traces dont l'avenir dépend de celle-ci, dans l'ordre du temps : ce que sa disparition changerait pour elles. */
export const aval = (rows, monde, row, plan = derouler(rows, monde)) => difference(plan, derouler(rows.map(r => r === row ? { ...r, alive: false } : r), monde)).filter(x => x.sorte === 'trace' && x.id !== row && x.id.alive).map(x => x.id);
/** Longueur de la réaction en chaîne si cette trace tombait maintenant. */
export function poids(rows, monde, row, plan = derouler(rows, monde)) { return difference(plan, derouler(rows.map(r => r === row ? { ...r, alive: false } : r), monde)).filter(x => x.id !== row).length; }
