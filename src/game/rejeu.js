// Ce que net.destins() change pour un fantôme du salon, image par image. Pur : multi.js l'exécute.
/** Marge : le chrono du salon se recale de quelques millisecondes, jamais assez pour défaire un évènement. */
const MOU = .5;
export const memeTraj = (a, b) => a === b || !!a && !!b && a.T === b.T && a.pts[0] === b.pts[0] && a.pts[1] === b.pts[1] && a.pts[3] === b.pts[3];
/**
 * g : { alive, struck (tombé sous un tir rejoué), traj (trajet violet suivi, ou null) } ; f : son destin ; t : chrono.
 * Rend les gestes à faire, dans l'ordre : 'revient' (il n'aurait pas dû tomber), 'rejoint' (il n'aurait pas dû dérailler), 'tombe', 'devie'.
 */
export function gestes(g, f, t) {
  const L = [], m = f?.mort; let vif = g.alive, traj = g.traj ?? null;
  if (g.struck && !(m && t >= m.t - MOU)) { L.push('revient'); vif = true; traj = null; }
  if (!vif) return L; const du = f?.violet != null && f.traj && t >= f.violet - (traj ? MOU : 0) ? f.traj : null;
  if (m && t >= m.t) { if (traj && !m.live) L.push('rejoint'); L.push('tombe'); }
  else if (du && !memeTraj(du, traj)) L.push('devie'); else if (!du && traj) L.push('rejoint');
  return L;
}
/** « Le fantôme de Léa », « Le fantôme d’Éric ». */
export const fantomeDe = nom => /^[aeiouhàâäéèêëîïôöùûü]/i.test(nom) ? `Le fantôme d’${nom}` : `Le fantôme de ${nom}`;
