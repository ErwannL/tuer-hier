// Les trente-six boucles : une situation chacune (l'acte II est dans acte2.js). Que des données et des fonctions pures, testées par dev/jeu/missions.test.mjs.
// par : temps de référence (s) du départ au tir, détour de l'objectif compris (dev/jeu/missions-par.mjs le recalcule).
// avance : le joueur part tant de secondes avant ses traces quand la situation demande un détour. Elles rejouent ensuite leur passé tel quel.
// Une trace abat la cible à son heure quoi qu'il arrive ici : dans SON hier, le bouclier était déjà tombé. Elle rejoue ce qui a eu lieu.
import { TARGET_ROUTES } from '../../world/layout.js';
import { unpack, pack } from '../recorder.js';
import { ACTE2 } from './acte2.js';
import { arc, allerRetour, ronde, phases, fuite, pol } from './trajets.js';

const P = (r, a, y = 20.02) => pol(r, a, y), base = era => ronde(TARGET_ROUTES[era], 1.3);
/** Terrasse : quatre stations du saut de phase, une par façade. */
const STATIONS = [P(17, 270, 26), P(17, 45, 26), P(17, 180, 26), P(17, 325, 26)];

/**
 * type : règle appliquée par index.js. mot : ce qui se lit en grand, but : la consigne, refus : quand la balle ne passe pas.
 * chemin(t, out, etat) : position de la cible (absent : sa ronde habituelle).
 */
export const MISSIONS = [
  [ // J+0, nuit d'orage
    { type: 'simple', par: 24.8 },
    { type: 'alarme', but: 'Si l’alarme sonne, il s’enfuit. Abats le garde avant qu’il appelle.', alerte: 'L’alarme sonne : il court', par: 24, chemin: ((b) => (t, o, e) => fuite(b, t, e.tA, o))(base('nuit')) },
    { type: 'effondrement', but: 'Le Noyau s’effondre. Tire sur une vanne : elle te rend 12 secondes.', nom: 'Vanne', delai: 34, gain: 12, par: 26, points: [[-10, 41.5, -127], [-36, 15.6, -86], [-12, 19.2, -60]] },
    { type: 'relais', but: 'Bouclier actif. Tire sur 2 relais sur 3 pour le couper.', refus: 'Bouclier : coupe d’abord les relais', nom: 'Relais', n: 2, par: 28, points: [P(38, 205), P(38, 156), P(20.5, 100, 26)] },
  ],
  [ // J−30, crépuscule
    { type: 'brouillard', but: 'La cendre cache tout. Écoute : chaque battement montre où il est.', par: 31 },
    { type: 'leurres', but: 'Quatre silhouettes, un seul homme. Les copies scintillent.', refus: '', nom: '?', par: 27 },
    { type: 'dos', but: 'Un écran le couvre de face. Tire dans son dos, ou de côté.', refus: 'L’écran arrête tout de face : passe derrière lui', par: 27.5 },
    { type: 'phases', but: 'Il change de place toutes les 9 secondes. Va où il sera.', T: 9, par: 28, chemin: phases(STATIONS, 9), stations: STATIONS },
  ],
  [ // J−180, zénith
    { type: 'convoi', but: 'Il traverse la dalle sous escorte et sort au nord. Intercepte-le.', fin: 78, par: 24.8, chemin: ronde(arc(34, 20, 200, 20), 1.35, false) },
    { type: 'garde', but: 'Son garde du corps porte le bouclier. Abats le garde d’abord.', refus: 'Le garde du corps porte son bouclier', nom: 'Garde du corps', par: 27.5 },
    { type: 'passerelle', but: 'Il court sur la passerelle haute. Monte par le toit à l’ouest, ou vise d’en bas.', par: 34, chemin: ronde(allerRetour(arc(13.7, 34, 60, 300)), 3.1) },
    { type: 'balle', but: 'Une seule balle. Chaque garde abattu à la lame t’en rend une.', arsenal: ['rail', 'lame'], par: 25 },
  ],
  [ // J−300, neige
    { type: 'piste', but: 'Sa trace est dans la neige. Suis les pas, ils mènent à lui.', nom: 'Piste', par: 31, points: [[49, 51.3, -130], [-25, 24.8, -103], [-41, 17, -60]],
      pas: [[119, -140], [101, -140], [83, -140], [74, -140], [58, -131], [40, -130], [23, -127], [5, -125], [-11, -117], [-25, -103], [-40, -92], [-42, -74], [-39, -57], [-39, -39], [-30, -24], [-23, -25]], chemin: ronde(allerRetour(arc(34, 20, 300, 336)), 1.3) },
    { type: 'tourelles', but: 'Le quai est couvert par des tourelles. Tire sur un des deux pupitres pour les couper, ou passe en force.', nom: 'Pupitre', par: 26, points: [[97.4, 33.2, -40.6], [52, 20.72, -11.5]], tourelles: [[...P(38, 80), -1.75], [...P(38, 99), -1.45], [...P(20.5, 78, 26), -1.5]] },
    { type: 'lame', but: 'Plus une cartouche. Tout à la lame.', arsenal: ['lame'], par: 26 },
    { type: 'perchoir', but: 'Rien ne passe de près. Fusil à rail, à plus de 45 mètres.', refus: 'Trop près, ou pas la bonne arme : rail, à plus de 45 m', nom: 'Perchoir', dist: 45, par: 20, mini: 40 /* tir de loin : le temps de monter, de viser et de recommencer */, points: [[91, 41.4, -63], [112, 41.4, -68], [124, 41.4, -66]], chemin: ronde([{ p: [16.5, 26, 0], wait: 6 }, { p: [14, 26, 7], wait: 6 }], 1) },
  ],
  [ // J−365, aube
    { type: 'courant', but: 'Tire sur les 2 disjoncteurs. Le premier se réarme au bout de 22 secondes.', refus: 'Bouclier : coupe les deux disjoncteurs', nom: 'Disjoncteur', n: 2, delai: 22, par: 28, points: [P(37, 247), P(38, 293)] },
    { type: 'silence', but: 'Pistolet et lame seulement. Si l’alarme sonne, il s’enfuit.', alerte: 'Ils t’ont entendu : il court', arsenal: ['pistolet', 'lame'], par: 26, chemin: ((b) => (t, o, e) => fuite(b, t, e.tA, o))(base('aube')) },
    { type: 'badge', but: 'Son bouclier s’ouvre au badge. Trois badges dans le labyrinthe : un seul suffit.', refus: 'Bouclier : il te faut un badge', nom: 'Badge', n: 1, par: 27.5, points: [[-65, 14.04, -97], [-100, 14.4, -84], [-90, 20.95, -70]] },
    { type: 'finale', par: 24.3 },
  ],
  ...ACTE2,
];
/** Les deux rencontres : aucune règle, un homme attend. */
export const RENCONTRE = new Set(['finale', 'premier']);

/** Avance sur les traces : ce que la situation coûte de plus que la plus courte des boucles déjà courues dans le chapitre, à l'allure d'un joueur moyen (1,6 fois la référence). */
for (const C of MISSIONS) C.forEach((m, l) => { m.avance = l && !RENCONTRE.has(m.type) ? Math.max(0, Math.ceil(1.6 * (m.par - Math.min(...C.slice(0, l).map(x => x.par))))) : 0; });
/** Même chose pour cette course-ci : si une trace a été foudroyante, elle attend assez pour que la situation reste jouable (les trois quarts de la référence, au moins). */
export const avanceDe = (m, traces) => !m?.but || !traces.length ? m?.avance ?? 0 : Math.max(m.avance, Math.ceil((m.mini ?? m.par * .75) - Math.min(...traces.map(g => g.rec.time))));
export const missionOf = (c, l) => MISSIONS[c]?.[l] ?? null;

/**
 * Heure de départ de chaque trace d'une boucle de carrière, dans l'ordre des traces. La dernière venue part à l'avance de la situation ; une plus ancienne part
 * à l'heure où elle partait dans la course de celle qui l'a croisée : ce que la boucle 2 a fait à la boucle 1 se refait donc au même endroit, au même moment.
 * Celle qui l'abat l'emporte sur les autres. rec.departs : { clé: secondes }, noté à l'enregistrement ; une ancienne sauvegarde ne l'a pas, on le recalcule.
 */
export function departs(M, traces, c = 0) {
  const n = traces.length; if (!n) return []; const rang = g => +String(g.key).slice(1), note = traces.map((g, k) => g.rec.departs ?? (k && M ? departsAvant(traces.slice(0, k), c, rang(g)) : {})), off = new Array(n).fill(0);
  for (let i = n - 2; i >= 0; i--) { const cle = traces[i].key; let de = -1; for (let k = n - 1; k > i; k--) if (traces[k].rec.kills?.some(x => x.k === cle)) { de = k; break; } if (de < 0) for (let k = n - 1; k > i; k--) if (note[k][cle] != null) { de = k; break; } off[i] = de < 0 ? 0 : off[de] + (note[de][cle] ?? 0); }
  const bas = Math.min(...off), s = avanceDe(M, traces.map((g, i) => ({ rec: { time: g.rec.time + off[i] - bas } }))); return off.map(o => Math.round((s + o - bas) * 15) / 15);
}
/** Sauvegardes d'avant la 0.6.6 : toutes les traces partaient ensemble. */
function departsAvant(traces, c, l) { const s = avanceDe(missionOf(c, l), traces); return Object.fromEntries(traces.map(g => [g.key, s])); }

/** Trace qui part `s` secondes plus tard : elle attend à son point d'insertion, puis tout est décalé, ses meurtres compris. */
export function decale(rec, s) {
  if (!(s > 0) || !rec?.data) return rec; const d = unpack(rec.data), n = Math.round(s * 15), out = new Int16Array(n * 6 + d.length);
  for (let i = 0; i < n; i++) { out.set(d.subarray(0, 5), i * 6); out[i * 6 + 5] = 1; } out.set(d, n * 6);
  return { ...rec, data: pack(out), time: rec.time + n / 15, ...(rec.kills ? { kills: rec.kills.map(k => ({ ...k, t: k.t + n / 15 })) } : null), ...(rec.acts ? { acts: rec.acts.map(k => ({ ...k, t: k.t + n / 15 })) } : null), ...(rec.veh ? { veh: rec.veh.map(e => ({ ...e, a: e.a + n / 15, b: e.b + n / 15, ...(e.x != null ? { x: e.x + n / 15 } : null) })) } : null) };
}
/** Leurres : trois copies qui font leur propre ronde. */
export const LEURRES = [ronde([{ p: [-13, 26, 13], wait: 4 }, { p: [-18, 26, 0], wait: 1 }], 1.3), ronde([{ p: [-12, 26, -12], wait: 3 }, { p: [0, 26, -17], wait: 2 }], 1.3), ronde([{ p: P(34, 262), wait: 2 }, { p: P(34, 240), wait: 3 }], 1.3)];
/** L'effondrement : secondes restantes. */
export const reste = (m, t, faits) => m.delai + m.gain * faits - t;
