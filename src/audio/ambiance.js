// L'air du lieu, calculé en direct : vent en rafales jamais deux fois les mêmes, pluie proche et lointaine, toit qui tambourine, sable, rumeur de ville, cigales.
// Aucun fichier et aucune boucle audible : des bruits de longueurs premières entre elles, dont le volume et la couleur suivent un vent tiré au hasard.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), SR = 32000, TAU = 6.283185;
const des = g => () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const souffle = () => new Promise(r => setTimeout(r, 0));

// Couche : [matière, grave Hz, aigu Hz, force, part fixe, exposant de la rafale, ouverture du filtre avec la rafale]
// sif : notes du vent dans les arêtes et les câbles ; toit : pluie sur le toit quand on est à l'abri ; raf : [ampleur, trou mini, trou maxi] ; pl : la matière suit l'averse et non le vent.
const NIVEAU = .15; // l'air reste vingt décibels sous un coup de feu
const LIEUX = {
  nuit: { v: 1.25, raf: [.8, 5, 13], toit: .11, sif: [[520, .02], [690, .016]], c: [['rose', 45, 330, .062, .3, 1.3, .5], ['rose', 900, 9500, .085, .8, 0, 0, 1], ['rose', 250, 1400, .024, .8, 0, 0, 1], ['gouttes', 700, 12000, .05, 1, 0, 0, 1], ['perles', 300, 4000, .03, 1, 0, 0, 1]] },
  averse: { v: 1.2, raf: [.5, 7, 16], toit: .16, sif: [], c: [['rose', 40, 180, .034, .45, 1, .3], ['rose', 1400, 11000, .1, .8, 0, 0, 1], ['rose', 300, 1500, .032, .8, 0, 0, 1], ['gouttes', 700, 12000, .065, 1, 0, 0, 1], ['store', 90, 1500, .045, 1, 0, 0, 1], ['perles', 300, 4000, .034, 1, 0, 0, 1]] },
  crepuscule: { v: 1.15, raf: [.75, 6, 15], sif: [[233, .024], [349, .02], [466, .014]], c: [['rose', 38, 300, .1, .3, 1.2, .5], ['rose', 300, 1700, .014, .2, 1.6, .6], ['braise', 900, 7000, .013, .7, .5, 0]] },
  zenith: { v: 1.1, raf: [.8, 6, 16], sif: [], c: [['rose', 60, 420, .055, .22, 1.2, .5], ['rose', 900, 5200, .026, .2, 1.5, .5], ['cigales', 3200, 9000, .018, 1, 0, 0]] },
  neige: { v: 1.2, raf: [.75, 5, 14], sif: [[587, .02], [784, .016], [880, .012]], c: [['rose', 40, 230, .08, .3, 1.2, .5], ['rose', 250, 900, .022, .15, 1.6, .7], ['sable', 3500, 10000, .013, .3, 1.4, 0]] },
  aube: { v: 1, raf: [.6, 7, 17], sif: [], c: [['rose', 60, 380, .044, .4, 1.1, .4], ['rose', 700, 3800, .02, .25, 1.5, .5], ['rose', 350, 1900, .014, 1, 0, 0], ['perles', 300, 3000, .016, 1, 0, 0]] },
  soir: { v: 1.5, raf: [.5, 8, 18], sif: [], c: [['foule', 180, 3200, .034, 1, 0, 0], ['rose', 60, 380, .034, .45, 1.1, .4], ['rose', 900, 4200, .012, .25, 1.4, .4], ['couverts', 2000, 9000, .007, 1, 0, 0]] },
  sables: { v: 1.5, raf: [.95, 5, 15], sif: [[311, .009]], c: [['rose', 45, 260, .062, .25, 1.2, .5], ['rose', 380, 1500, .017, .1, 1.6, .6], ['rose', 4200, 11000, .036, .06, 1.9, 0], ['sable', 2500, 11000, .02, .04, 2, 0]] },
  tempete: { v: 1.7, raf: [.8, 3, 7], sif: [[294, .04], [392, .034], [441, .026], [588, .02]], c: [['rose', 30, 190, .09, .5, 1, .4], ['rose', 190, 900, .064, .35, 1.2, .8], ['rose', 2600, 10500, .1, .25, 1.6, .2], ['sable', 2500, 12000, .06, .2, 1.7, 0]] },
};
/** Pluie d'éclats repliée sur elle-même : par seconde, fréquences, durées, part accordée. */
async function eclats(d, r, parS, f, tau, ton, amp, glisse = 0) {
  const n = d.length, N = Math.round(parS * n / SR), l0 = Math.log(f[0]), l1 = Math.log(f[1]), a0 = Math.log(amp[0]), a1 = Math.log(amp[1]); let t0 = performance.now();
  for (let k = 0; k < N; k++) {
    const s = r() * n | 0, ta = tau[0] + (tau[1] - tau[0]) * r(), L = Math.min(n, ta * 5.5 * SR | 0), w = TAU * Math.exp(l0 + (l1 - l0) * r()) / SR, a = Math.exp(a0 + (a1 - a0) * r()), q = Math.exp(-1 / (ta * SR)); let e = a, ph = 0;
    for (let i = 0; i < L; i++) { ph += w * (1 + glisse * i / L); e *= q; d[(s + i) % n] += e * Math.min(1, i / 6) * (ton * Math.sin(ph) + (1 - ton) * (r() * 2 - 1)); }
    if (!(k & 31) && performance.now() - t0 > 5) { await souffle(); t0 = performance.now(); }
  }
}
/** Résonance simple, sur place dans y. */
function resonne(x, y, f, q, g) { const w = TAU * f / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al, b = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] += v * g; } }
const MATIERES = {
  async rose(d, r) { let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = r() * 2 - 1; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; d[i] = a + b + c + w * .1848; } const m = 2048; for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * Math.sqrt(k) + d[d.length - m + i] * Math.sqrt(1 - k); } },
  gouttes: (d, r) => eclats(d, r, 150, [1100, 5200], [.001, .008], .5, [.03, .5]),
  perles: (d, r) => eclats(d, r, 5, [420, 1500], [.012, .035], .97, [.15, .7], .35),
  store: (d, r) => eclats(d, r, 34, [170, 560], [.007, .02], .55, [.08, .6]),
  toit: (d, r) => eclats(d, r, 210, [160, 1500], [.002, .012], .4, [.04, .5]),
  sable: (d, r) => eclats(d, r, 380, [2600, 9500], [.0005, .0025], .12, [.03, .5]),
  braise: (d, r) => eclats(d, r, 9, [1200, 6500], [.001, .006], .15, [.03, .6]),
  couverts: (d, r) => eclats(d, r, 2.4, [2600, 6400], [.02, .06], 1, [.05, .6]),
  /** Voix lointaines mêlées, sans un mot. */
  async foule(d, r) {
    const n = d.length, x = new Float32Array(n), y = new Float32Array(n);
    for (let k = 0; k < 8; k++) { const f = 240 + 380 * r(), d1 = 2.6 + 2 * r(), p1 = r() * 6, tour = 1 + (r() * 3 | 0), p2 = r() * 6, T = n / SR, w1 = TAU * Math.round(d1 * T) / n, w2 = TAU * tour / n, a = .4 + .6 * r(); for (let i = 0; i < n; i++) { x[i] = r() * 2 - 1; y[i] = 0; } resonne(x, y, f, 5, 1); resonne(x, y, f * (2.4 + r()), 7, .6); await souffle(); for (let i = 0; i < n; i++) d[i] += y[i] * a * Math.max(0, Math.sin(w1 * i + p1) * .7 + .25) * Math.max(0, Math.sin(w2 * i + p2) * 1.2 + .1); await souffle(); }
  },
  async cigales(d, r) { const n = d.length, x = new Float32Array(n), y = new Float32Array(n); for (const [f, m, k] of [[4650, 23, 2], [5230, 31, 3], [6100, 17, 1]]) { for (let i = 0; i < n; i++) { x[i] = r() * 2 - 1; y[i] = 0; } resonne(x, y, f, 45, 1); const w = TAU * Math.round(m * n / SR) / n, q = TAU * k / n; for (let i = 0; i < n; i++) d[i] += y[i] * (.5 + .5 * Math.sin(w * i)) ** 3 * Math.max(0, Math.sin(q * i + f)); await souffle(); } },
};
const DUREE = { rose: 7.3, gouttes: 6.7, perles: 11.9, store: 7.9, toit: 5.9, sable: 5.3, braise: 12.7, couverts: 13.3, foule: 11.3, cigales: 9.7 };

/** o : { ac, dehors, lieu, sfx } (sorties). Rend { era(id), update(dt, { enc, basse }), vitesse(0..1), rafale, pret }. */
export function createAmbiance({ ac, dehors, lieu, sfx }) {
  const bufs = new Map(), P = 12, passe = new Float32Array(P); let S = null, voulu = null, gen = 0, tic = 0, ip = 0, rv = .3, cible = .3, tau = 2, attente = 3, bruine = 1, bruineC = 1, bruineT = 0, ang = Math.random() * 6, vit = null;
  const matiere = nom => { let p = bufs.get(nom); if (!p) bufs.set(nom, p = (async () => { const n = Math.round(DUREE[nom] * SR), b = ac.createBuffer(1, n, SR), d = b.getChannelData(0); await MATIERES[nom](d, des(nom.length * 977 + nom.charCodeAt(1))); let m = 0; for (let i = 0; i < n; i++) m += d[i] * d[i]; const g = 1 / Math.sqrt(m / n + 1e-12); for (let i = 0; i < n; i++) d[i] *= g; return b; })()); return p; };
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, filtre = (t, f, q, to) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  function source(b, to, liste) { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rnd(.95, 1.05); s.connect(to); s.start(ac.currentTime, Math.random() * b.duration); liste.push(s); return s; }
  const cote = (p, to) => { const n = ac.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
  async function pose(id) {
    const E = LIEUX[id], g0 = ++gen, noms = new Set(['rose', ...E.c.map(c => c[0]), ...(E.toit ? ['toit'] : [])]), B = {}; for (const n of noms) B[n] = await matiere(n); if (g0 !== gen) return;
    const old = S, s = S = { id, E, src: [], n: [], out: gain(0, dehors), abri: null }, t = ac.currentTime; if (old) finis(old); s.out.gain.setTargetAtTime(E.v * NIVEAU, t, .7);
    const bords = [cote(-.8, s.out), cote(.8, s.out)];
    for (const [m, lo, hi, v, fixe, p, ouvre, pl] of E.c) for (const k of [0, 1]) { // force visée : le bruit rose a la même énergie par octave, les autres matières passent presque entières
      const f = m === 'rose' ? v / Math.sqrt(Math.min(1, Math.log2(hi / lo) / 9.6)) : v, g = gain(0, bords[k]), lp = filtre('lowpass', hi, .5, g), hp = filtre('highpass', lo, .5, lp); source(B[m], hp, s.src); s.n.push({ g, lp, hi, f, fixe, p, ouvre, pl, k, vu: -1, fu: hi });
    }
    E.sif.forEach(([f, v], i) => { const g = gain(0, cote(i % 2 ? .55 : -.5, s.out)), b2 = filtre('bandpass', f, 22, g), b1 = filtre('bandpass', f, 14, b2); source(B.rose, b1, s.src); s.n.push({ g, b1, b2, f0: f, f: v * 26, k: i & 1, sif: .32 + i * .1, vu: -1, fu: f }); });
    if (E.toit) { s.abri = gain(0, lieu); s.nt = { vu: 0 }; for (const k of [0, 1]) { const c = cote(k ? .6 : -.6, s.abri); source(B.toit, filtre('lowpass', 1500, .5, c), s.src); } source(B.rose, filtre('lowpass', 700, .5, filtre('highpass', 140, .5, gain(.55, s.abri))), s.src); }
  }
  function finis(s) { const t = ac.currentTime; s.out.gain.setTargetAtTime(0, t, .7); s.abri?.gain.setTargetAtTime(0, t, .3); for (const x of s.src) x.stop(t + 5); s.src[0].onended = () => { s.out.disconnect(); s.abri?.disconnect(); }; }
  function vitesse() { if (!vit && bufs.has('rose')) { vit = { l: 0, n: [], src: [] }; bufs.get('rose').then(b => { for (const k of [-.7, .7]) { const g = gain(0, cote(k, sfx)), h = filtre('lowpass', 900, .6, g); source(b, filtre('highpass', 130, .5, h), vit.src); vit.n.push({ g, h }); } }); } return vit; }
  return {
    get rafale() { return rv; }, get averse() { return S?.E.toit ? bruine : 0; }, get id() { return S?.id; },
    /** Rend une promesse tenue quand l'air du lieu est en place. */
    era(id) { if (!LIEUX[id]) id = 'nuit'; if (voulu === id) return Promise.resolve(); voulu = id; return pose(id).catch(e => console.warn('[son] ambiance', e?.message)); },
    /** enc : 0 dehors, 1 enfermé ; droite : axe droit de la tête, pour que la rafale arrive d'un côté puis de l'autre. */
    update(dt, enc, dx, dz) {
      if (!S || (tic += dt) < .1) return; const d = Math.min(.3, tic), t = ac.currentTime, R = S.E.raf; tic = 0;
      // Le vent : au repos il traîne, puis une rafale monte en une à deux secondes et met trois à sept secondes à mourir
      if ((attente -= d) < 0) { if (cible < .45) { cible = rnd(.55, 1.15); tau = rnd(.5, 1.3); attente = tau * rnd(1.6, 3); ang += rnd(-.5, .5); } else { cible = rnd(.02, .3); tau = rnd(1.3, 2.8); attente = rnd(R[1], R[2]); } }
      rv += (cible - rv) * Math.min(1, d / tau) + rnd(-.035, .035) * (.4 + rv); rv = clamp(rv, 0, 1.25); ip = (ip + 1) % P; passe[ip] = rv;
      if ((bruineT -= d) < 0) { bruineT = rnd(6, 18); bruineC = rnd(.62, 1.35); } bruine += (bruineC - bruine) * Math.min(1, d / 4);
      const lat = Math.cos(ang) * dx + Math.sin(ang) * dz; // au vent d'abord, sous le vent jusqu'à 0,8 s après
      for (const n of S.n) {
        const w = passe[(ip - Math.round(clamp((n.k ? lat : -lat) * 4 + 4, 0, 8)) + P) % P], gv = R[0] * w + (1 - R[0]) * .45;
        const v = n.sif ? n.f * clamp((w - n.sif) * 1.7, 0, 1.2) ** 2 : n.f * (n.pl ? bruine * (.88 + .24 * w) : n.fixe + (1 - n.fixe) * 1.7 * gv ** n.p); if (Math.abs(v - n.vu) > .02 * n.f) { n.vu = v; n.g.gain.setTargetAtTime(v, t, .16); }
        if (n.sif) { const f = n.f0 * (.93 + .15 * w); if (Math.abs(f - n.fu) > n.f0 * .004) { n.fu = f; n.b1.frequency.setTargetAtTime(f, t, .2); n.b2.frequency.setTargetAtTime(f, t, .2); } } else if (n.ouvre) { const f = n.hi * (1 - n.ouvre * .4 + n.ouvre * 1.1 * w); if (Math.abs(f - n.fu) > n.hi * .03) { n.fu = f; n.lp.frequency.setTargetAtTime(f, t, .16); } }
      }
      if (S.abri) { const v = NIVEAU * 1.3 * S.E.toit * clamp((enc - .3) * 1.7) * bruine; if (Math.abs(v - S.nt.vu) > .0006) { S.nt.vu = v; S.abri.gain.setTargetAtTime(v, t, .3); } }
    },
    /** Le vent de la course et de la chute : 0..1. */
    vitesse(k, enc = 0) { if (!(k > .01) && !vit) return; const x = vitesse(); if (!x || !x.n.length || Math.abs(k - x.l) < .012 && (k > 0 || !x.l)) return; x.l = k; const t = ac.currentTime; for (const n of x.n) { n.g.gain.setTargetAtTime(0.055 * k ** 1.3 * (1 - .25 * enc), t, .12); n.h.frequency.setTargetAtTime(500 + 2600 * k * k, t, .12); } },
    dispose() { gen++; if (S) finis(S); S = null; },
  };
}
