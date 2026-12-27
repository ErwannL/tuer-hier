// Fabrique des sons d'engins : boucles de moteur par explosions successives dans un échappement résonant, pneus, vent, klaxons, tôle. Calcul pur, sans WebAudio (tableaux de Float32).
const TAU = Math.PI * 2;
function des(g) { let s = g >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Passe-bande appliqué en rond (deux tours : la boucle n'a pas de couture). */
function resonne(x, y, f, q, g, sr) { const w = TAU * Math.min(f, sr * .45) / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0, n = x.length; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let t = 0; t < 2; t++) for (let i = 0; i < n; i++) { const v = b * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; if (t) y[i] += v * g; } }
function passeBas(x, f, sr) { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let t = 0; t < 2; t++) for (let i = 0; i < x.length; i++) { y += (x[i] - y) * k; if (t) x[i] = y; } return x; }
function passeHaut(x, f, sr) { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; const c = x.slice(); for (let t = 0; t < 2; t++) for (let i = 0; i < x.length; i++) { y += (c[i] - y) * k; if (t) x[i] = c[i] - y; } return x; }
function norme(x, rms, sat = 1) { let s = 0, m = 0; for (const v of x) { s += v; } s /= x.length; for (let i = 0; i < x.length; i++) { x[i] -= s; m += x[i] * x[i]; } const g = rms / Math.sqrt(m / x.length + 1e-12); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g * sat) / sat; return x; }
const paire = (n, a = 1) => Array.from({ length: n }, (_, i) => [i / n, a]);
/** temps : 2 ou 4 ; allum : [phase, force] sur un cycle ; res : [Hz, q, gain] ; coup : durée d'une bouffée (s) ; bruit : souffle ; clic : distribution ; cogne : claquement diesel. couches : tours par minute des boucles. */
export const MOTEURS = {
  quatre: { temps: 4, allum: [[0, 1], [.252, .84], [.5, .95], [.748, .88]], couches: [950, 2300, 4600], res: [[78, 2.2, 1], [162, 3.5, .95], [318, 4, .55], [610, 5, .32], [1180, 4, .16], [2500, 3, .06]], coup: .0055, bruit: .30, clic: .10, sat: 1.5 },
  six: { temps: 4, allum: [[0, 1], [.168, .8], [.333, .96], [.5, .85], [.667, .98], [.834, .82]], couches: [800, 1800, 3500], res: [[62, 2, 1.1], [128, 3, 1], [262, 4, .6], [520, 5, .3], [1000, 4, .13], [2100, 3, .06]], coup: .007, bruit: .34, clic: .14, sat: 1.7 },
  mono: { temps: 4, allum: [[0, 1], [.5, .12]], couches: [1500, 3600, 7200], res: [[88, 1.8, 1.2], [205, 3, .95], [410, 4, .6], [830, 4, .38], [1700, 3.5, .2], [3300, 3, .08]], coup: .0062, bruit: .42, clic: .12, sat: 2.1 },
  diesel: { temps: 4, allum: [[0, 1], [.1665, .86], [.334, .95], [.499, .88], [.667, 1], [.8335, .84]], couches: [560, 1150, 2100], res: [[46, 2, 1.2], [96, 2.6, 1.1], [185, 3.5, .7], [390, 4, .4], [860, 4, .2], [1750, 3, .14]], coup: .009, bruit: .36, clic: .2, cogne: .55, sat: 1.7 },
  deuxtemps: { temps: 2, allum: [[0, 1], [.5, .9]], couches: [1700, 3900, 7200], res: [[135, 2.5, .8], [300, 4, 1], [640, 5, .75], [1250, 5, .45], [2600, 4, .25], [4200, 3, .1]], coup: .0032, bruit: .5, clic: .05, sat: 2.3 },
};
/** Une boucle à un régime donné : { x, tr } où tr est le régime exact de la boucle. */
export function moteur(nom, couche, sr) {
  const M = MOTEURS[nom], r = des(nom.length * 977 + couche * 131 + 7), tours = M.couches[couche], per = (M.temps === 4 ? 120 : 60) / tours, K = Math.max(6, Math.round(1.7 / per)), n = Math.round(K * per * sr), L = n / K, x = new Float32Array(n), e = new Float32Array(n), haut = tours / M.couches[2];
  for (let k = 0; k < K; k++) for (const [ph, am] of M.allum) {
    const s = (k + ph + (r() - .5) * .006 * (1 - haut * .6)) * L, a = am * (1 + (r() - .5) * (.26 - .14 * haut)), d = M.coup * (1 - .35 * haut), fin = Math.ceil(d * 7 * sr);
    for (let j = 0; j < fin; j++) { const t = j / sr, p = (1 - Math.exp(-t / (d * .12))) * (Math.exp(-t / d) - .42 * Math.exp(-t / (d * 2.4))), i = ((Math.round(s) + j) % n + n) % n; e[i] += a * p; x[i] += a * M.bruit * (r() * 2 - 1) * Math.exp(-t / (d * 1.6)) * (1 - Math.exp(-t / .0004)); }
    if (M.cogne) { const c = Math.round(s + sr * .0008), f = 1500 + r() * 900; for (let j = 0; j < sr * .009; j++) { const t = j / sr; x[(c + j + n) % n] += a * M.cogne * (1.2 - haut * .6) * Math.sin(TAU * f * t) * Math.exp(-t / .0017); } }
    for (const o of [.13, .37]) { const c = Math.round(s + L * o * .3), f = 3100 + r() * 1700; for (let j = 0; j < sr * .004; j++) { const t = j / sr; x[(c + j + n) % n] += M.clic * (.5 + r() * .5) * Math.sin(TAU * f * t) * Math.exp(-t / .0006); } } // soupapes
  }
  const y = new Float32Array(n); for (let i = 0; i < n; i++) { e[i] += x[i] * .8; y[i] = e[i] * .16 + x[i] * .22; } for (const [f, q, g] of M.res) resonne(e, y, f, q, g * 2.2, sr);
  return { x: norme(passeHaut(y, 32, sr), .23, M.sat), tr: K * (M.temps === 4 ? 120 : 60) * sr / n };
}
function bruitBlanc(n, r) { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; }
/** Boucles : roule (asphalte), gravier, mou (neige, sable), crisse (gomme), vent, feu, glisse (glace, tôle qui frotte). */
export function boucle(nom, sr) {
  const r = des(nom.length * 313 + nom.charCodeAt(0)), n = Math.round(sr * (nom === 'vent' ? 3.1 : 2.1)), w = bruitBlanc(n, r), y = new Float32Array(n);
  if (nom === 'roule') { resonne(w, y, 90, .8, 1.2, sr); resonne(w, y, 230, .9, .6, sr); resonne(w, y, 820, 1.1, .32, sr); resonne(w, y, 1500, 2, .1, sr); return norme(y, .2); }
  if (nom === 'gravier') { const g = new Float32Array(n); for (let k = 0; k < n / sr * 620; k++) { const s = r() * n | 0, a = r() ** 3 * 1.3 + .08, f = 900 + r() * 3800, d = .0009 + r() * .0022; for (let j = 0; j < d * 6 * sr; j++) g[(s + j) % n] += a * Math.sin(TAU * f * j / sr) * Math.exp(-j / sr / d); } resonne(w, y, 160, .9, .7, sr); resonne(w, y, 1300, .7, .2, sr); for (let i = 0; i < n; i++) y[i] += g[i] * .75; return norme(y, .19); }
  if (nom === 'mou') { resonne(w, y, 240, .6, .9, sr); resonne(w, y, 2600, .7, .28, sr); const f = passeBas(bruitBlanc(n, r), 14, sr); norme(f, .5); for (let i = 0; i < n; i++) y[i] *= .75 + f[i] * .6; return norme(y, .18); }
  if (nom === 'crisse') { // la gomme accroche et lâche : dents de scie instables, quatre pneus
    for (let p = 0; p < 4; p++) { const m = passeBas(bruitBlanc(n, r), 5, sr); norme(m, .33); const cyc = Math.round((610 + p * 47 + r() * 60) * n / sr); let tot = 0; for (let i = 0; i < n; i++) tot += 1 + m[i] * .10; let ph = r() * 6; for (let i = 0; i < n; i++) { ph += TAU * cyc / tot * (1 + m[i] * .10); y[i] += (Math.sin(ph) + .55 * Math.sin(2 * ph + 1) + .38 * Math.sin(3 * ph) + .2 * Math.sin(5 * ph + 2)) * (.7 + .5 * m[(i + 4000) % n]); } }
    const z = new Float32Array(n); resonne(y, z, 880, 1.2, 1, sr); resonne(y, z, 1900, 2, .7, sr); resonne(w, z, 1100, 1.4, 2.6, sr); return norme(z, .19, 1.3); }
  if (nom === 'vent') { const m = passeBas(bruitBlanc(n, r), 1.6, sr); norme(m, .4); resonne(w, y, 190, .5, 1, sr); resonne(w, y, 520, .8, .5, sr); const h = new Float32Array(n); resonne(w, h, 1700, 1.6, .3, sr); for (let i = 0; i < n; i++) y[i] = y[i] * (.85 + m[i] * .3) + h[i] * (.6 + m[i] * .7); return norme(y, .18); }
  if (nom === 'feu') { resonne(w, y, 120, .6, 1, sr); resonne(w, y, 420, .7, .4, sr); const m = passeBas(bruitBlanc(n, r), 7, sr); norme(m, .5); for (let i = 0; i < n; i++) y[i] *= .8 + m[i] * .7; for (let k = 0; k < 46; k++) { const s = r() * n | 0, a = r() ** 2 * .5; for (let j = 0; j < sr * .012; j++) y[(s + j) % n] += a * (r() * 2 - 1) * Math.exp(-j / sr / .0016); } return norme(y, .17); }
  resonne(w, y, 640, 3, .8, sr); resonne(w, y, 1470, 5, .7, sr); resonne(w, y, 2350, 6, .5, sr); resonne(w, y, 3900, 5, .3, sr); const m = passeBas(bruitBlanc(n, r), 24, sr); norme(m, .5); for (let i = 0; i < n; i++) y[i] *= .6 + Math.max(0, m[i] + .3); return norme(y, .18, 1.6); // glisse
}
const TONS = { berline: [420, 526], '4x4': [349, 440], moto: [466, 474], camion: [185, 233, 277], motoneige: [520, 530] };
export function klaxon(type, sr) { const x = new Float32Array(sr), y = new Float32Array(sr); for (const f of TONS[type] ?? TONS.berline) for (let i = 0; i < sr; i++) { const p = f * i / sr % 1; x[i] += Math.tanh(7 * (p - .5) * (1 + .3 * Math.sin(TAU * p))) + .4 * Math.sin(TAU * p * 3); } for (let i = 0; i < sr; i++) y[i] = x[i] * .1; resonne(x, y, 900, 1.6, 1, sr); resonne(x, y, 2300, 2.5, .8, sr); resonne(x, y, 420, 1.5, .6, sr); return norme(y, .22, 1.8); }
/** Coups isolés : portiere_ouvre, portiere, demarre, choc (force 0..2), selle. */
export function coup(nom, sr, v = 0) {
  const r = des(nom.length * 71 + v * 17 + 3), dur = nom === 'demarre' ? .62 : nom === 'choc' ? 1.3 : .42, n = Math.round(dur * sr), x = new Float32Array(n), mode = (t0, f, d, a) => { for (let i = Math.round(t0 * sr), j = 0; i < n; i++, j++) { const t = j / sr; if (t > d * 7) break; x[i] += a * Math.sin(TAU * f * t + 1) * Math.exp(-t / d); } }, souf = (t0, d, a, f) => { let y = 0; const k = 1 - Math.exp(-TAU * f / sr); for (let i = Math.round(t0 * sr), j = 0; i < n; i++, j++) { const t = j / sr; if (t > d * 8) break; y += ((r() * 2 - 1) - y) * k; x[i] += a * y * Math.exp(-t / d); } };
  if (nom === 'portiere_ouvre') { mode(0, 2100, .004, .5); mode(.012, 1300, .006, .5); mode(.03, 420, .015, .35); souf(.03, .07, .25, 1800); }
  else if (nom === 'portiere') { souf(0, .028, 1.6, 520); mode(0, 74, .07, 1.2); mode(0, 148, .045, .6); mode(.004, 330, .03, .3); mode(.022, 1750, .008, .35); mode(.03, 960, .02, .22); souf(.02, .05, .3, 2600); }
  else if (nom === 'selle') { souf(0, .04, 1, 700); mode(.05, 1500, .006, .4); }
  else if (nom === 'demarre') { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, c = .5 + .5 * Math.sin(TAU * 11 * t), f = 190 + 34 * c + 60 * t; ph += TAU * f / sr; x[i] = (Math.sin(ph) * .5 + Math.sin(ph * 2.02) * .35 + Math.sin(ph * 5.1) * .22 + (r() * 2 - 1) * .2) * (.5 + .5 * c) * Math.min(1, t * 60) * Math.min(1, (dur - t) * 7); } }
  else { const k = [.55, 1, 1.5][v] ?? 1; souf(0, .05 * k, 2.2, 900); mode(0, 58, .11 * k, 1.5); mode(0, 97, .08 * k, 1); for (let i = 0; i < 15 + 9 * v; i++) mode(r() * .05 * k, 180 + r() ** 1.6 * 3600, .02 + r() * .11 * k, .3 * r() + .08); for (let i = 0; i < 26 * k; i++) { const t = .04 + r() ** 1.5 * .8 * k; mode(t, 900 + r() * 4200, .004 + r() * .02, .22 * r() * (1 - t / 1.3)); } souf(.02, .22 * k, .7, 2400); }
  let m = 0; for (const q of x) m = Math.max(m, Math.abs(q)); for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] / m * 1.7) * .8 * Math.min(1, (n - i) / (sr * .02)); return x;
}
