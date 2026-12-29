// Contrats : trois petits objectifs à la fois, de familles différentes, remplacés dès qu'ils sont remplis. Rien n'expire, rien ne se perd, on peut en changer quand on veut. Tout est pur.
/**
 * f(run) lit le résumé de course (voir medals.js). une : il faut y arriver en une seule course, on garde le meilleur essai ; sinon les courses s'additionnent, ratées comprises.
 * n : le nombre demandé, selon le niveau de l'agent (débutant, confirmé, ancien).
 */
const T = k => r => r.tags?.[k] ?? 0, gagne = f => r => r.won && f(r) ? 1 : 0, s = n => n > 1 ? 's' : '', fr = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
export const CONTRATS = [
  { id: 'tete', famille: 'tir', n: [3, 6, 10], text: n => `Abats ${n} ennemis à la tête`, f: T('tete') },
  { id: 'loin', famille: 'tir', n: [1, 3, 5], text: n => n > 1 ? `Abats ${n} ennemis à plus de 40 m` : 'Abats un ennemi à plus de 40 m', f: T('loin') },
  { id: 'precis', famille: 'tir', une: true, n: [40, 55, 70], unite: '%', text: n => `Réussis avec ${n} % de précision`, f: r => r.won && r.accuracy != null ? Math.floor(r.accuracy * 100) : 0 },
  { id: 'air', famille: 'geste', n: [2, 4, 7], text: n => `Abats ${n} ennemis en plein saut`, f: T('air') },
  { id: 'glisse', famille: 'geste', n: [2, 4, 7], text: n => `Abats ${n} ennemis en glissade`, f: T('glisse') },
  { id: 'mur', famille: 'geste', n: [1, 2, 4], text: n => n > 1 ? `Abats ${n} ennemis en course murale` : 'Abats un ennemi en course murale', f: T('mur') },
  { id: 'dash', famille: 'geste', n: [2, 4, 8], text: n => `Abats ${n} ennemis dans l’élan`, f: T('dash') },
  { id: 'lame', famille: 'arme', n: [2, 4, 8], text: n => `Abats ${n} ennemis à la lame`, f: T('lame') },
  { id: 'finlame', famille: 'arme', une: true, n: [1, 1, 1], text: () => 'Finis la cible à la lame', f: gagne(r => r.weapon === 'lame') },
  { id: 'finpistolet', famille: 'arme', une: true, n: [1, 1, 1], text: () => 'Finis la cible au pistolet Écho', f: gagne(r => r.weapon === 'pistolet') },
  { id: 'finrail', famille: 'arme', une: true, n: [1, 1, 1], text: () => 'Finis la cible au fusil à rail', f: gagne(r => r.weapon === 'rail') },
  { id: 'intact', famille: 'propre', une: true, n: [1, 1, 1], text: () => 'Réussis sans te faire toucher', f: gagne(r => !r.hurt) },
  { id: 'seul', famille: 'propre', une: true, n: [1, 1, 1], text: () => 'Réussis sans abattre personne d’autre', f: gagne(r => !r.others) },
  { id: 'epargne', famille: 'propre', n: [1, 2, 4], text: n => n > 1 ? `Bats tes traces ${n} fois sans en toucher une` : 'Bats tes traces sans en toucher une', f: gagne(r => r.ghosts > 0 && !r.ghostKills) },
  { id: 'rang', famille: 'temps', une: true, n: [1, 1, 1], text: () => 'Obtiens un rang A ou S', f: gagne(r => r.rank === 'S' || r.rank === 'A') },
  { id: 'record', famille: 'temps', une: true, n: [1, 1, 1], text: () => 'Bats un de tes records', f: gagne(r => r.record) },
  { id: 'troncon', famille: 'temps', n: [2, 4, 6], text: n => `Bats ${n} records de tronçon`, f: r => r.troncons ?? 0 },
  { id: 'reussites', famille: 'temps', n: [2, 3, 5], text: n => `Réussis ${n} courses`, f: r => r.won ? 1 : 0 },
  { id: 'serie', famille: 'style', une: true, n: [3, 4, 6], text: n => `Atteins une série de ${n}`, f: r => r.combo ?? 0 },
  { id: 'style', famille: 'style', une: true, n: [600, 1200, 2000], text: n => `Fais ${fr(n)} points de style en une course`, f: r => r.won ? r.style ?? 0 : 0 },
  { id: 'double', famille: 'style', n: [1, 3, 5], text: n => `Fais ${n} doublé${s(n)}`, f: T('double') },
  { id: 'exploit', famille: 'style', n: [1, 3, 6], text: n => n > 1 ? `Réussis ${n} exploits nommés` : 'Réussis un exploit nommé', f: T('exploit') },
  { id: 'frole', famille: 'style', n: [3, 6, 10], text: n => `Laisse ${n} balles te frôler`, f: T('frole') },
];
export const GAIN = [60, 90, 130], ACTIFS = 3, MEMOIRE = 8;
const de = id => CONTRATS.find(c => c.id === id), borne = (v, a, b) => Math.max(a, Math.min(b, v));
export const palier = niveau => niveau < 5 ? 0 : niveau < 13 ? 1 : 2;
export const emptyContrats = () => ({ actifs: [], recents: [], faits: 0 });
export function cleanContrats(x) {
  const o = emptyContrats(); if (!x || typeof x !== 'object') return o; const vus = new Set();
  for (const a of Array.isArray(x.actifs) ? x.actifs : []) { const c = de(a?.id); if (!c || vus.has(c.famille) || o.actifs.length >= ACTIFS) continue; vus.add(c.famille); const p = borne(a.p | 0, 0, 2); o.actifs.push({ id: c.id, p, n: borne(Number.isFinite(a.n) ? Math.floor(a.n) : 0, 0, c.n[p] - 1) }); }
  o.recents = (Array.isArray(x.recents) ? x.recents : []).filter(id => de(id)).slice(-MEMOIRE); o.faits = Number.isFinite(x.faits) ? borne(Math.floor(x.faits), 0, 1e6) : 0; return o;
}
/** Un contrat neuf : jamais la famille d'un contrat en cours, jamais un des derniers vus tant qu'il reste autre chose. */
function neuf(etat, niveau, hasard, evite) {
  const prises = new Set(etat.actifs.filter(Boolean).map(a => de(a.id).famille)), libres = CONTRATS.filter(c => !prises.has(c.famille) && c.id !== evite), frais = libres.filter(c => !etat.recents.includes(c.id)), L = frais.length ? frais : libres, familles = [...new Set(L.map(c => c.famille))], F = familles[Math.floor(hasard() * familles.length)], M = L.filter(c => c.famille === F), c = M[Math.floor(hasard() * M.length)];
  etat.recents.push(c.id); while (etat.recents.length > MEMOIRE) etat.recents.shift(); return { id: c.id, p: palier(niveau), n: 0 };
}
export function complete(etat, niveau, hasard = Math.random) { while (etat.actifs.length < ACTIFS) etat.actifs.push(neuf(etat, niveau, hasard)); return etat; }
/** Change le contrat i pour un autre, sans rien coûter. */
export function change(etat, i, niveau, hasard = Math.random) { const a = etat.actifs[i]; if (!a) return null; etat.actifs[i] = null; return etat.actifs[i] = neuf(etat, niveau, hasard, a.id); }
export const lu = a => { const c = de(a.id), n = c.n[a.p]; return { id: a.id, famille: c.famille, text: c.text(n), n: a.n, sur: n, une: !!c.une, unite: c.unite ?? '', gain: GAIN[a.p] }; };
const mesure = (a, run) => { const c = de(a.id), v = Math.max(0, Math.floor(c.f(run) || 0)); return c.une ? Math.max(a.n, v) : a.n + v; };
/** Contrats qui seraient remplis si la course s'arrêtait là : sert à l'annoncer sur le moment. */
export const remplis = (etat, run) => etat.actifs.filter(a => mesure(a, run) >= lu(a).sur).map(a => a.id);
/** Fin de course : fait avancer, retire ce qui est rempli, en propose d'autres. Rend [{ text, n, sur, avant, fait, gain }] dans l'ordre d'avant. */
export function avance(etat, run, niveau, hasard = Math.random) {
  const bilan = etat.actifs.map(a => { const l = lu(a), n = Math.min(l.sur, mesure(a, run)); const r = { ...l, avant: a.n, n, fait: n >= l.sur }; a.n = n; return r; });
  bilan.forEach((b, i) => { if (b.fait) { etat.faits++; etat.actifs[i] = null; } }); bilan.forEach((b, i) => { if (b.fait) etat.actifs[i] = neuf(etat, niveau, hasard, b.id); }); return bilan;
}
