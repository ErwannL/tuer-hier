// Progression de l'agent : médailles, niveaux, finitions d'arme, statistiques. Tout est pur : le jeu passe un résumé de course.
import { cleanAptes, cleanRevu, REVU } from './epreuves/data.js';
import { avance, cleanContrats, emptyContrats, lu } from './contrats.js';
/**
 * run : { won, mode, time, rank, delta, part, weapon, dist, finAir, hurt, others, ghosts, ghostKills, tags, kills, combo, style, head, chapter, loop, tour, consigne }
 * s : statistiques cumulées, run compris.   sigle : ce que porte la médaille.
 */
const all = (p, c) => [0, 1, 2, 3].every(l => p.chapters?.[c]?.loops?.[l]);
const combien = (p, k) => (p.seen ?? []).filter(x => x.startsWith(k)).length, secrets = p => combien(p, 'sec-'), dehors = p => combien(p, 'sec2-'), bandes = p => combien(p, 'lore-'), fins = p => p.fins?.length ?? (p.ending ? 1 : 0);
export const MEDALS = [
  { id: 'premier', sigle: '1', label: 'Premier contrat', text: 'Abats Cible Zéro', ok: r => r.won },
  { id: 'chapitre', sigle: 'I', label: 'Un mois plus tôt', text: 'Termine le chapitre 1', ok: (r, s, p) => all(p, 0) },
  { id: 'fin', sigle: '0', label: 'Le jour d’avant', text: 'Atteins une fin de l’histoire', ok: (r, s, p) => !!p.ending },
  { id: 'rangS', sigle: 'S', label: 'Sans hésiter', text: 'Obtiens un rang S', ok: r => r.won && r.rank === 'S' },
  { id: 'cinqS', sigle: '5S', label: 'Habitude', text: 'Obtiens cinq rangs S', ok: (r, s) => s.rankS >= 5, of: s => [s.rankS, 5] },
  { id: 'avance', sigle: '−5', label: 'Loin devant', text: 'Bats ta trace de 5 secondes', ok: r => r.won && r.delta != null && r.delta <= -5 },
  { id: 'cheveu', sigle: '0,3', label: 'D’un cheveu', text: 'Bats ta trace de moins de 0,3 s', ok: r => r.won && r.delta != null && r.delta > -.3 },
  { id: 'yeux', sigle: 'T', label: 'Entre les yeux', text: 'Finis la cible à la tête', ok: r => r.won && r.part === 'head' && r.weapon !== 'lame' },
  { id: 'lame', sigle: 'L', label: 'De tout près', text: 'Finis la cible à la lame', ok: r => r.won && r.weapon === 'lame' },
  { id: 'loin', sigle: '60', label: 'De très loin', text: 'Finis la cible à plus de 60 m', ok: r => r.won && r.dist >= 60 },
  { id: 'air', sigle: 'A', label: 'Sans les pieds', text: 'Abats quelqu’un en plein saut', ok: r => r.tags.air > 0 },
  { id: 'mur', sigle: 'M', label: 'Le mur a des yeux', text: 'Abats quelqu’un en course murale', ok: r => r.tags.mur > 0 },
  { id: 'glisse', sigle: 'G', label: 'À ras du sol', text: 'Abats quelqu’un en glissade', ok: r => r.tags.glisse > 0 },
  { id: 'double', sigle: '×2', label: 'Du même souffle', text: 'Abats deux personnes à la suite', ok: r => r.tags.double > 0 },
  { id: 'serie', sigle: '×6', label: 'Sans reprendre l’air', text: 'Atteins une série de 6', ok: r => r.combo >= 6 },
  { id: 'style', sigle: '2K', label: 'La manière', text: 'Fais 2 000 points de style en une course', ok: r => r.won && r.style >= 2000 },
  { id: 'frole', sigle: '10', label: 'Courant d’air', text: 'Laisse 10 balles te frôler', ok: (r, s) => s.near >= 10, of: s => [s.near, 10] },
  { id: 'seul', sigle: '=1', label: 'Rien que lui', text: 'Réussis sans abattre personne d’autre', ok: r => r.won && !r.others },
  { id: 'intact', sigle: '100', label: 'Pas une marque', text: 'Réussis sans te faire toucher', ok: r => r.won && !r.hurt },
  { id: 'fossoyeur', sigle: '−10', label: 'Ménage de printemps', text: 'Abats dix de tes traces', ok: (r, s) => s.ghosts >= 10, of: s => [s.ghosts, 10] },
  { id: 'papillon', sigle: '×3', label: 'Effet papillon', text: 'Déclenche un paradoxe de trois maillons', ok: r => r.paradoxe >= 3 },
  { id: 'stable', sigle: '3', label: 'En bonne compagnie', text: 'Bats trois traces sans en toucher une', ok: r => r.won && r.ghosts >= 3 && !r.ghostKills },
  { id: 'infini', sigle: '5T', label: 'Cinq fois le même soir', text: 'Fais 5 tours de boucle infinie', ok: r => r.won && r.mode === 'endless' && r.tour >= 5 },
  { id: 'jour', sigle: 'J', label: 'Aujourd’hui', text: 'Réussis un défi du jour', ok: r => r.consigne === true },
  { id: 'cinqJ', sigle: '5J', label: 'Emploi du temps', text: 'Réussis cinq défis du jour', ok: (r, s, p) => p.daily?.done >= 5, of: (s, p) => [p.daily?.done ?? 0, 5] },
  { id: 'fouille', sigle: '7?', label: 'Porte entrouverte', text: 'Trouve sept secrets', ok: (r, s, p) => secrets(p) >= 7, of: (s, p) => [secrets(p), 7] },
  { id: 'archives', sigle: '15?', label: 'Tout ce qu’il a laissé', text: 'Trouve les quinze secrets de l’Institut', ok: (r, s, p) => secrets(p) >= 15, of: (s, p) => [secrets(p), 15] },
  // ---------- acte II
  { id: 'ville', sigle: 'VI', label: 'Dernier service', text: 'Termine les deux chapitres de la ville', ok: (r, s, p) => all(p, 5) && all(p, 6) },
  { id: 'sables', sigle: 'VIII', label: 'Treize heures quarante et une', text: 'Termine le chapitre du premier essai', ok: (r, s, p) => all(p, 7) },
  { id: 'veille', sigle: 'II', label: 'La première fois', text: 'Atteins une fin de l’acte II', ok: (r, s, p) => !!p.ending2 },
  { id: 'fins', sigle: '6/6', label: 'Toutes les portes', text: 'Vois les six fins', ok: (r, s, p) => fins(p) >= 6, of: (s, p) => [fins(p), 6] },
  { id: 'ombre', sigle: '0?', label: 'Personne derrière lui', text: 'Réussis la filature sans être vu une seule fois', ok: r => r.won && r.type === 'filature' && r.vus === 0 },
  { id: 'route', sigle: 'V', label: 'Refus de priorité', text: 'Abats la cible en détruisant son véhicule, ou avec le tien', ok: r => r.won && /^v[eé]hic/.test(r.weapon ?? '') },
  { id: 'dehors', sigle: '12?', label: 'Objets trouvés', text: 'Trouve les douze objets de la ville et du désert', ok: (r, s, p) => dehors(p) >= 12, of: (s, p) => [dehors(p), 12] },
  { id: 'bandes', sigle: '18', label: 'Bonne nuit, le Site 12', text: 'Trouve les dix-huit enregistrements', ok: (r, s, p) => bandes(p) >= 18, of: (s, p) => [bandes(p), 18] },
  { id: 'trenteS', sigle: '30S', label: 'De mémoire', text: 'Obtiens trente rangs S', ok: (r, s) => s.rankS >= 30, of: s => [s.rankS, 30] },
];
/** Finitions d'arme : mêmes ids que src/player/skins.js. */
export const SKINS = [{ id: 'origine', name: 'Origine', level: 1 }, { id: 'sable', name: 'Sable', level: 2 }, { id: 'givre', name: 'Givre', level: 4 }, { id: 'braise', name: 'Braise', level: 7 }, { id: 'minuit', name: 'Minuit', level: 10 }, { id: 'or', name: 'Or', level: 15 },
  { id: 'averse', name: 'Averse', level: 20 }, { id: 'mirage', name: 'Mirage', level: 26 }, { id: 'zero', name: 'Zéro', level: 33 }];
/** Sillage des balles, couleur et dessin (src/game/sillage.js). Jamais l'orange de la cible, le bleu et le violet des fantômes, le rouge des ennemis ni le vert des images rémanentes. */
export const SILLAGES = [{ id: 'origine', name: 'Origine', level: 1 }, { id: 'craie', name: 'Craie', level: 3 }, { id: 'laiton', name: 'Laiton', level: 6 }, { id: 'encre', name: 'Encre', level: 9 }, { id: 'morse', name: 'Morse', level: 13 }, { id: 'poudre', name: 'Poudre', level: 18 }, { id: 'jumelles', name: 'Jumelles', level: 29 }];
/** Réticules gagnés, en plus de ceux des réglages, tous libres. */
export const RETICULES = [{ id: 'losange', name: 'Losange', level: 5 }, { id: 'crochets', name: 'Crochets', level: 8 }, { id: 'chevron', name: 'Chevron', level: 12 }, { id: 'orbite', name: 'Orbite', level: 17 }, { id: 'aiguilles', name: 'Aiguilles', level: 23 }];
const GENRES = [['finition', SKINS], ['sillage', SILLAGES], ['reticule', RETICULES]];
/** Tout ce que les niveaux ouvrent, dans l'ordre : [{ id, name, level, genre }]. */
export const PALIERS = GENRES.flatMap(([genre, L]) => L.filter(x => x.level > 1).map(x => ({ ...x, genre }))).sort((a, b) => a.level - b.level);
/** Le prochain, et les points qui manquent. null quand tout est ouvert. */
export function prochain(xp) { const n = levelOf(xp).n, p = PALIERS.find(p => p.level > n); return p ? { ...p, left: xpFor(p.level) - xp, k: Math.max(0, Math.min(1, 1 - (xpFor(p.level) - xp) / (xpFor(p.level) - xpFor(PALIERS.findLast(q => q.level <= n)?.level ?? 1)))) } : null; }
export const ouvert = (L, id, xp) => L.some(x => x.id === id && x.level <= levelOf(xp).n);
export const sillageOf = a => ouvert(SILLAGES, a.sillage, a.xp) ? a.sillage : 'origine';
/** Tenues (gants et manches) : elles se gagnent dans l'histoire, pas au niveau. Couleurs dans src/player/skins.js. quand : ce qu'il faut avoir fait. */
export const TENUES = [
  { id: 'service', name: 'Service', ok: () => true }, { id: 'conducteur', name: 'Conducteur', quand: 'Finis la ville', ok: a => a.medals.includes('ville') },
  { id: 'essai', name: 'Essai', quand: 'Finis le premier essai', ok: a => a.medals.includes('sables') }, { id: 'chauffeur', name: 'Camion 0417', quand: 'Finis l’acte II', ok: a => a.medals.includes('veille') },
];
export const tenueOf = a => TENUES.find(t => t.id === a.tenue && t.ok(a))?.id ?? 'service';
/** Ce que l'Institut écrit à côté du niveau. */
const GRADES = [[1, 'Volontaire'], [5, 'Agent'], [10, 'Agent confirmé'], [15, 'Ancien'], [20, 'Contrôleur'], [26, 'Archiviste'], [33, 'Témoin'], [45, 'Homme de la veille'], [60, 'Volontaire zéro']];
export const gradeOf = n => GRADES.findLast(g => n >= g[0])[1];
const STATS = ['runs', 'wins', 'kills', 'heads', 'near', 'ghosts', 'rankS', 'bestCombo', 'bestStyle', 'seconds'];
export const emptyAgent = () => ({ xp: 0, medals: [], skin: 'origine', tenue: 'service', sillage: 'origine', coach: [], aptes: {}, revu: { ...REVU }, contrats: emptyContrats(), stats: Object.fromEntries(STATS.map(k => [k, 0])) });

/** Expérience totale pour atteindre le niveau n : 200 pour le 2, puis 40 de plus à chaque marche. */
export const xpFor = n => (n - 1) * 200 + (n - 1) * (n - 2) * 20;
export function levelOf(xp) { let n = 1; while (n < 99 && xp >= xpFor(n + 1)) n++; const a = xpFor(n), b = xpFor(n + 1); return { n, k: Math.max(0, Math.min(1, (xp - a) / (b - a))), left: Math.max(0, b - xp) }; }
export const unlocked = xp => { const n = levelOf(xp).n; return SKINS.filter(s => s.level <= n).map(s => s.id); };
export const skinOf = a => unlocked(a.xp).includes(a.skin) ? a.skin : 'origine';

export function cleanAgent(x) {
  const o = emptyAgent(); if (!x || typeof x !== 'object') return o; const n = (v, m = 1e7) => Number.isFinite(v) ? Math.max(0, Math.min(m, Math.floor(v))) : 0, L = v => Array.isArray(v) ? v : [];
  o.xp = n(x.xp); for (const k of STATS) o.stats[k] = n(x.stats?.[k]); o.medals = MEDALS.map(m => m.id).filter(id => L(x.medals).includes(id)); o.coach = [...new Set(L(x.coach).filter(c => typeof c === 'string' && c.length < 16))].slice(0, 20);
  if (typeof x.skin === 'string') { o.skin = x.skin; o.skin = skinOf(o); } if (typeof x.tenue === 'string') { o.tenue = x.tenue; o.tenue = tenueOf(o); } if (typeof x.sillage === 'string') { o.sillage = x.sillage; o.sillage = sillageOf(o); } o.contrats = cleanContrats(x.contrats); o.aptes = cleanAptes(x.aptes); o.revu = cleanRevu(x.revu, o.aptes); for (const id in o.revu) if (o.revu[id] === 0) delete o.aptes[id]; return o;
}
const RANK = { S: 60, A: 40, B: 20, C: 0 };
/** Fin de course : compte tout et rend ce qui vient d'être gagné. save : { agent, chapters, ending, daily }. hasard : pour les essais. */
export function settle(save, run, hasard) {
  const a = save.agent, s = a.stats, before = a.xp; s.runs++; s.seconds += Math.round(run.time || 0); s.kills += run.kills; s.heads += run.tags.tete ?? 0; s.near += run.tags.frole ?? 0; s.ghosts += run.ghostKills ?? 0; s.bestCombo = Math.max(s.bestCombo, run.combo);
  if (run.won) { s.wins++; if (run.rank === 'S') s.rankS++; s.bestStyle = Math.max(s.bestStyle, run.style); }
  const medals = MEDALS.filter(m => !a.medals.includes(m.id) && m.ok(run, s, save)); for (const m of medals) a.medals.push(m.id);
  const contrats = avance(a.contrats ??= emptyContrats(), run, levelOf(a.xp).n, hasard);
  a.xp += contrats.reduce((n, c) => n + (c.fait ? c.gain : 0), 0) + (run.sceaux ?? 0) * 40 + (run.won ? 100 + (RANK[run.rank] ?? 0) : 25) + Math.min(60, Math.round(run.style / 50)) + medals.length * 50 + (run.consigne ? 60 : 0);
  const nv = levelOf(before).n, nn = levelOf(a.xp).n, tenues = TENUES.filter(t => t.id !== 'service' && medals.length && t.ok(a) && !t.ok({ ...a, medals: a.medals.slice(0, -medals.length) })).map(t => ({ id: t.id, name: t.name, tenue: true })); return { medals, contrats, before, after: a.xp, unlocks: [...PALIERS.filter(k => k.level > nv && k.level <= nn), ...tenues] };
}

/** Seuils de rang, en multiples du temps de référence du départ. */
export const RANKS = [['S', 1.2], ['A', 1.6], ['B', 2.4]];
export const rankFor = (k, touched) => { const r = RANKS.find(x => k < x[1])?.[0] ?? 'C'; return r === 'S' && touched ? 'A' : r; };
const s1 = x => (Math.ceil(x * 10) / 10).toFixed(1).replace('.', ',');
const cap = t => t.charAt(0).toLowerCase() + t.slice(1), MOTS = { finition: 'la finition', sillage: 'le sillage', reticule: 'le réticule' }, pts = n => `${n} point${n > 1 ? 's' : ''}`;
/** Le but le plus proche, dit en une phrase : on compare tout ce qui est à portée, le plus avancé gagne. ideal : meilleur temps possible avec ses propres tronçons. */
export function nextGoal(save, run, par, { ideal = null } = {}) {
  const a = save.agent, L = [];
  if (run.won && par) { const k = run.time / par, i = RANKS.findIndex(x => k < x[1]); if (i !== 0) { const [r, m] = RANKS[i < 0 ? 2 : i - 1], d = run.time - par * m; L.push([Math.max(.4, 1.12 - d / par), `Plus que ${s1(d + .01)} s pour le rang ${r}`]); } else if (run.ghostKills) L.push([.95, 'Épargne tes traces : ce temps vaut un rang S']); }
  for (const c of a.contrats?.actifs ?? []) { const l = lu(c), k = l.n / l.sur, r = l.sur - l.n; if (k > 0) L.push([Math.min(.93, .3 + k * .65), l.unite ? `${l.text} : ${l.n} ${l.unite} pour l’instant` : l.une ? `${l.text} : ${l.n} pour l’instant` : `Encore ${r} pour finir un contrat : ${cap(l.text)}`]); }
  const p = prochain(a.xp); if (p) L.push([p.k > .6 ? .45 + p.k * .5 : .2, `Encore ${pts(p.left)} pour ${MOTS[p.genre]} ${p.name}`]);
  for (const m of MEDALS) if (m.of && !a.medals.includes(m.id)) { const [x, n] = m.of(a.stats, save), k = x / n; if (k > .39 && k < 1) L.push([.2 + k * .6, `${m.text} : ${x} sur ${n}`]); }
  if (ideal != null && run.won && run.time - ideal > .3) L.push([.42, `Tes meilleurs tronçons bout à bout font ${s1(ideal)} s`]);
  const m = MEDALS.find(m => !m.of && !a.medals.includes(m.id) && !['chapitre', 'fin'].includes(m.id)); if (m) L.push([.3, `À tenter : ${cap(m.text)}`]);
  return L.sort((x, y) => y[0] - x[0])[0]?.[1] ?? '';
}
