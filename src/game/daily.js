// Défi du jour : même date, même défi pour tout le monde. Époque, départ et consigne viennent de la date, rien d'autre.
import { erasPretes, spawnsDe } from '../world/layout.js';
import { validRecording, cleanKills } from './recorder.js';

/** run : résumé de course, voir medals.js. */
export const CONSIGNES = [
  { id: 'tete', title: 'Entre les yeux', text: 'Touche la cible à la tête pour finir.', ok: r => r.part === 'head' && r.weapon !== 'lame' },
  { id: 'lame', title: 'À bout portant', text: 'Finis la cible à la lame.', ok: r => r.weapon === 'lame' },
  { id: 'pistolet', title: 'Petit calibre', text: 'Finis la cible au pistolet Écho.', ok: r => r.weapon === 'pistolet' },
  { id: 'rail', title: 'Minuit pile', text: 'Finis la cible au fusil à rail.', ok: r => r.weapon === 'rail' },
  { id: 'seul', title: 'Lui et personne', text: 'N’abats personne d’autre que la cible.', ok: r => !r.others },
  { id: 'intact', title: 'Sans une marque', text: 'Ne te fais pas toucher.', ok: r => !r.hurt },
  { id: 'air', title: 'Les pieds en l’air', text: 'Finis la cible en plein saut.', ok: r => !!r.finAir },
  { id: 'loin', title: 'De l’autre rive', text: 'Finis la cible à plus de 40 mètres.', ok: r => r.dist >= 40 && r.weapon !== 'lame' },
];
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DAY = /^\d{4}-\d\d-\d\d$/, num = k => Math.round(Date.UTC(...k.split('-').map((v, i) => +v - (i === 1))) / 864e5);
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; }; }
export function dailyOf(key) { const r = hash('hier ' + key), of = a => a[r() % a.length]; const era = of(erasPretes()); return { key, era, spawn: of(spawnsDe(era)), consigne: of(CONSIGNES) }; }
export const dayName = key => { const [y, m, d] = key.split('-').map(Number); try { return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); } catch { return key; } };

export const emptyDaily = () => ({ day: null, time: null, rec: null, last: null, streak: 0, best: 0, done: 0 });
export function cleanDaily(x) {
  const o = emptyDaily(); if (!x || typeof x !== 'object') return o; const n = (v, m) => Number.isFinite(v) ? Math.max(0, Math.min(m, v | 0)) : 0, day = k => typeof k === 'string' && DAY.test(k) ? k : null;
  o.last = day(x.last); o.streak = o.last ? n(x.streak, 9999) : 0; o.best = Math.max(o.streak, n(x.best, 9999)); o.done = n(x.done, 99999);
  if (day(x.day) && Number.isFinite(x.time) && x.time > 0 && x.time < 600) { o.day = x.day; o.time = x.time; if (validRecording(x.rec)) { o.rec = x.rec; if (o.rec.kills) o.rec.kills = cleanKills(o.rec.kills); } } return o;
}
/** Meilleur temps du jour, ou null si le défi enregistré est d'un autre jour. */
export const todayBest = (d, key) => d.day === key ? d.time : null;
/** Série encore vivante aujourd'hui (jouée aujourd'hui ou hier). */
export const streakNow = (d, key) => d.last && num(key) - num(d.last) <= 1 && num(key) >= num(d.last) ? d.streak : 0;
/** Défi réussi : garde le meilleur temps et compte la journée. Rend { record, first }. */
export function storeDaily(d, key, time, rec) {
  const old = todayBest(d, key), first = d.last !== key; if (first) { d.streak = streakNow(d, key) + 1; d.last = key; d.done++; d.best = Math.max(d.best, d.streak); }
  const record = old == null || time < old; if (record) { d.day = key; d.time = time; d.rec = rec; } return { record: record && old != null, first };
}
