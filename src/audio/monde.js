// Le monde à l'oreille : zones, vie du lieu, ennemis, fantômes, décor, grappin, anomalies, Noyau. Branché par index.js sur le moteur `m`.
import { Vector3 } from 'three'; import { siteDe } from '../world/layout.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** 1 dans la boîte, fond vers 0 sur f mètres autour. */
const boite = (p, x, z, hx, hz, f) => 1 - clamp(Math.max(Math.abs(p.x - x) - hx, Math.abs(p.z - z) - hz) / f), rond = (p, x, z, r, f) => 1 - clamp((Math.hypot(p.x - x, p.z - z) - r) / f);

// Zones : couche de fond ajoutée à l'ambiance de l'époque. dedans : ne passe pas par le filtre des murs. w(p, enc) : poids 0..1.
const ZONES = [
  // Site 12 : hangars, bunker, abris voûtés, haubans de la tour, conduite suspendue
  { id: 'hangar', site: 'desert', son: 'zone_hangar', dedans: 1, w: p => Math.max(...[-104, -62, -20].map(z => boite(p, 215, z, 22, 18, 5)), ...[-306, -270, -232, -192].map(z => .8 * boite(p, -31, z, 9, 7, 4))) * (p.y < 13 ? 1 : .1) },
  { id: 'beton', site: 'desert', son: 'zone_beton', dedans: 1, w: p => rond(p, -24.5, -25, 5, 3) * ss(4.4, 3.4, p.y) },
  { id: 'cables', site: 'desert', son: 'zone_cables', w: p => Math.max(rond(p, 0, 0, 9, 14) * ss(6, 20, p.y), .7 * boite(p, -30, 158, 5, 16, 8)) },
  { id: 'hangar', son: 'zone_hangar', dedans: 1, w: p => boite(p, 125, 122, 25, 19, 7) * (p.y < 27 ? 1 : .2) },
  { id: 'beton', son: 'zone_beton', dedans: 1, w: (p, enc) => Math.max(boite(p, -98, -78, 38, 38, 14), .6 * boite(p, -92, 146, 15, 15, 20), .6 * ss(.35, .8, enc) * (1 - boite(p, 125, 122, 25, 19, 7))) },
  { id: 'cables', son: 'zone_cables', w: p => Math.max(boite(p, 40, -165, 28, 18, 36), .75 * boite(p, 122, -20, 58, 38, 26), .7 * rond(p, 0, 0, 20, 14) * ss(30, 34, p.y)) },
  { id: 'foret', son: 'zone_foret', w: p => rond(p, -150, 55, 44, 55) },
  { id: 'barrage', son: 'zone_barrage', w: p => boite(p, 120, -138, 24, 18, 42) },
  { id: 'eau', son: 'zone_eau', w: p => ss(134, 160, p.z) * (1 - clamp((Math.abs(p.x) - 60) / 50)) * ss(26, 8, p.y) },
  // ville basse : métro, dépôt des trams, halles, quais, chantier
  { id: 'beton', site: 'ville', son: 'zone_beton', dedans: 1, w: p => boite(p, -125, 121, 66, 11, 4) * ss(3, -1, p.y) },
  { id: 'hangar', site: 'ville', son: 'zone_hangar', dedans: 1, w: p => Math.max(boite(p, 162, 73, 40, 34, 7), .6 * boite(p, -162, 44, 42, 32, 8)) * (p.y < 21 && p.y > 4 ? 1 : .1) },
  { id: 'eau', site: 'ville', son: 'zone_eau', w: p => ss(222, 244, p.z) * ss(26, 8, p.y) },
  { id: 'cables', site: 'ville', son: 'zone_cables', w: p => .8 * boite(p, 172, -170, 26, 22, 26) * ss(24, 34, p.y) },
];
// Armoires ouvertes et groupes électrogènes (src/level/props/placement.js) : le plus proche bourdonne.
const ELEC = [[-8, 3, 169.8], [-126.6, 15, -113.2], [-70, 15, -96], [-90, 15, -100], [36.5, 51, -163.4], [34, 51, -162.2], [177.4, 31, -35.6], [121, 13, 137.6], [148.8, 13, 121.4], [-171.4, 23, 51.4], [-82, 6, 144.6], [-90, 6, 159.4], [131, 39, -134.2], [119.6, 39, -131], [0, 27, 9.4], [0, 27, -9.4]].map(a => new Vector3(...a));
// Vie du lieu : [son, poids, volume, distance mini, maxi]. Époque d'abord, puis zone.
const VIE = {
  sables: { gap: [6, 15], l: [['tole', 3, .7, 25, 60], ['grince', 2.4, .8, 24, 60], ['cable', 1, .5, 14, 30], ['sirene', .4, .5], ['rapace', 1.6, 1, 50, 95], ['craque', .7, .6, 16, 34]] },
  tempete: { gap: [4, 10], l: [['tole', 4, 1.1, 14, 45], ['grince', 3, 1.2, 16, 50], ['tonnerre_loin', 2, .6], ['cable', 2, 1, 10, 26], ['sirene', 1, .9]] },
  nuit: { gap: [6, 14], l: [['tonnerre_loin', 3, .6], ['grince', 3, 1, 22, 60], ['craque', 1, 1, 12, 30], ['sirene', 1.2, 1], ['goutte', 2, .8, 4, 12]] },
  crepuscule: { gap: [6, 13], l: [['grince', 3, 1, 22, 60], ['sirene', 2, .8], ['corbeau', 2.2, 1, 30, 75], ['craque', 1.5, .8, 12, 30], ['tole', 1, .8, 25, 50]] },
  zenith: { gap: [6, 15], l: [['oiseau', 4, 1, 22, 60], ['tole', 1, .5, 30, 60], ['craque', .7, .6, 14, 30]] },
  neige: { gap: [6, 14], l: [['glace', 4, 1, 22, 60], ['craque', 2, .9, 12, 34], ['corbeau', 1.6, .9, 35, 80], ['oiseau', .5, .5, 40, 70]] },
  aube: { gap: [2, 7], l: [['oiseau', 8, 1, 22, 60], ['corbeau', .5, .6, 45, 80], ['craque', .7, .5, 14, 30]] },
  averse: { gap: [5, 13], l: [['tonnerre_loin', 3, .7], ['goutte', 3, .8, 4, 12], ['gresille', 1.5, .5, 8, 18], ['tram', 2, .7, 40, 80], ['voiture_loin', 3, 1, 45, 90], ['chien', .8, .8, 50, 90], ['corne', .8, .8], ['choc_port', .8, .7, 60, 110], ['cloche', .7, .7]] },
  soir: { gap: [4, 11], l: [['oiseau', 3, .8, 18, 50], ['martinet', 4, 1, 22, 50], ['mouette', 2, .9, 30, 75], ['voiture_loin', 2.5, 1, 45, 90], ['chien', 1.4, 1, 45, 90], ['corne', .7, .8], ['tram', 2.5, .8, 35, 75], ['cloche', 1.4, 1], ['craque', .4, .4, 14, 30]] },
};
const VIE_ZONE = {
  hangar: { averse: [['choc_port', 2, 1, 25, 50], ['tole', 2, .9, 9, 22], ['goutte', 3, 1, 4, 14], ['tram', 1, .7, 30, 60]], soir: [['choc_port', 1.5, .8, 25, 50], ['tole', 2, .7, 9, 22], ['mouette', 2, .8, 20, 40]], nuit: [['tole', 3, 1, 9, 22], ['goutte', 3, 1, 4, 14], ['grince', 2, 1.4, 12, 24], ['gresille', 2, .8, 6, 16]], crepuscule: [['tole', 3, 1, 9, 22], ['grince', 2, 1.4, 12, 24], ['gresille', 1, .7, 6, 16]], '*': [['tole', 2, .8, 9, 22], ['goutte', 1, .7, 5, 14], ['grince', 1, 1, 12, 24]] },
  beton: { averse: [['metro_passe', 3, 1, 25, 45], ['goutte', 5, 1, 3, 12], ['gresille', 1.5, .7, 6, 14], ['grince', 1, 1, 14, 30]], soir: [['metro_passe', 4, 1, 25, 45], ['goutte', 3, .7, 3, 12], ['gresille', 1, .6, 6, 14]], nuit: [['goutte', 6, 1, 3, 12], ['grince', 1, 1.2, 10, 25], ['gresille', 1.5, .8, 6, 14]], neige: [['goutte', 3, .8, 3, 12], ['glace', 2, 1.2, 10, 25]], '*': [['goutte', 4, .8, 3, 12], ['tole', 1, .6, 10, 25]] },
  cables: { '*': [['cable', 4, 1, 8, 24], ['tole', 1, .8, 10, 25]] },
  foret: { nuit: [['hibou', 3, 1, 18, 45], ['craque', 4, 1.2, 7, 22]], crepuscule: [['hibou', 2, .8, 20, 45], ['craque', 4, 1.2, 7, 22]], neige: [['craque', 5, 1.2, 7, 22]], '*': [['oiseau', 5, 1.2, 12, 35], ['craque', 2, 1, 7, 22]] },
  barrage: { '*': [['goutte', 2, 1, 4, 14], ['grince', 2, 1.2, 14, 30], ['gresille', 1, .7, 6, 14]] },
  eau: { averse: [['corne', 2, 1], ['choc_port', 3, 1, 35, 80], ['mouette', 2, .7, 25, 60], ['cable', 2, .8, 8, 20]], soir: [['mouette', 5, 1, 15, 50], ['corne', 1.6, 1], ['choc_port', 2, .8, 40, 80], ['cable', 1.5, .7, 8, 20]], nuit: [['grince', 2, 1.2, 12, 30], ['cable', 1.5, .8, 8, 20]], '*': [['cable', 2, .7, 8, 20], ['oiseau', 2, 1, 18, 45], ['craque', 1, .8, 8, 20]] },
};
const DUREE = { vise_garde: .42, vise_drone: .4, vise_tourelle: .6 }, FINI = /end|off|stop|out|fin|done|clos/i;

export function createMonde(m) {
  const { ctx, on, play, loop, kill, later, now, ear, S, mus, ton, V, isMe, voile, duckMusique, air } = m, tmp = new Vector3(), COEUR = new Vector3(0, 30, 0);

  // ---------- zones et vie du lieu ----------
  const mob = { v: null, p: new Vector3(), d: new Vector3(), fin: 0 }, MOBILE = { voiture_loin: 16, mouette: 7, martinet: 15, rapace: 5, corbeau: 6, metro_passe: 14, tram: 9 };
  const zones = ZONES.map(z => ({ ...z, h: null, k: 0, vide: 0 })); let zoneT = 0, elec = null, elecP = null, forte = null, forteK = 0, dernier = '', sireneT = 0, corneT = 8, clocheT = 20;
  function lieux(dt) {
    if ((zoneT -= dt) > 0) return; zoneT = .12; forte = null; forteK = .35;
    const ici = siteDe(ctx.era).id; for (const z of zones) {
      const k = (z.site ?? 'institut') === ici ? z.w(ear, S.enc) : 0; if (k > forteK) { forteK = k; forte = z; }
      if (k > .02) { z.vide = 0; if (!z.h) { z.h = loop(z.son, { bus: z.dedans ? 'lieu' : 'ambiance', vol: 0, fade: .8, send: 0 }); z.k = 0; } } else if (z.h && (z.vide += .12) > 1.5) { z.h.stop(.6); z.h = null; continue; }
      if (z.h && (Math.abs(k - z.k) > .02 || k <= .02 && z.k)) { z.k = k <= .02 ? 0 : k; z.h.vol(z.k, .5); }
    }
    let best = null, bd = 17; if (ici === 'institut') for (const p of ELEC) { const d = ear.distanceTo(p) - (p === elecP ? 2 : 0); if (d < bd) { bd = d; best = p; } }
    if (best !== elecP) { elec?.stop(.3); elecP = best; elec = best ? loop('boucle_elec', { pos: best, ref: 2, fade: .3, bus: 'lieu', send: .1 }) : null; }
    if (elec) { const q = voile(elecP); elec.lp(q > .7 ? 700 : q > .2 ? 2600 : 15000); }
  }
  const VENTEUX = new Set(['tole', 'cable', 'craque', 'grince']), poids = (e, r) => e[0] === dernier ? 0 : e[1] * (VENTEUX.has(e[0]) ? .3 + 1.8 * r : 1);
  function tirer(l, r) { let s = 0; for (const e of l) s += poids(e, r); s *= Math.random(); for (const e of l) { const k = poids(e, r); if (k && (s -= k) <= 0) return e; } return l[0]; }
  function vie(dt) {
    if (mob.v) { if (mob.v.dead || now() > mob.fin) mob.v = null; else if (mob.v.pan?.positionX) { mob.p.addScaledVector(mob.d, dt); mob.v.pan.positionX.value = mob.p.x; mob.v.pan.positionY.value = mob.p.y; mob.v.pan.positionZ.value = mob.p.z; } }
    const raf = air?.rafale ?? .3; if (!S.era || (S.spot -= dt * (raf > .7 ? 2.2 : 1)) > 0) return; /* la rafale réveille la tôle, le bois et les câbles */ const E = VIE[S.era], zl = forte && VIE_ZONE[forte.id], l = zl && Math.random() < .3 + .5 * forteK ? zl[S.era] ?? zl['*'] : E.l, [nom, , vol, a = 0, b = 0] = tirer(l, raf); S.spot = rnd(...E.gap) * (forte ? .75 : 1); dernier = nom;
    if (nom === 'sirene') { if (now() < sireneT) return; sireneT = now() + 55; tmp.set(ear.x - 160, ear.y + 20, ear.z + 170); play(nom, { pos: tmp, vol: vol * (S.enc > .5 ? .5 : 1), lp: S.enc > .5 ? 450 : undefined, occlude: false }); return; }
    if (nom === 'cloche') { if (now() < clocheT) return; clocheT = now() + 70; tmp.set(-60, 52, -189); for (let i = 0; i < 3; i++) play(nom, { pos: tmp, vol: vol * (S.enc > .5 ? .5 : 1), ref: 40, delay: i * 1.9, lp: S.enc > .5 ? 500 : undefined, occlude: false }); return; }
    if (nom === 'corne') { if (now() < corneT) return; corneT = now() + 80; tmp.set(120, 8, 330); play(nom, { pos: tmp, vol: vol * (S.enc > .5 ? .5 : 1), lp: S.enc > .5 ? 380 : undefined, occlude: false }); return; }
    if (!b) { play(nom, { vol }); return; }
    const an = rnd(0, 6.283), r = rnd(a, b), pres = b < 26; tmp.set(ear.x + Math.cos(an) * r, ear.y + (nom === 'goutte' ? rnd(-1.5, 1) : rnd(-2, pres ? 4 : 14)), ear.z + Math.sin(an) * r); const v = play(nom, { pos: tmp, vol: VENTEUX.has(nom) ? vol * (.7 + .5 * raf) : vol, bus: pres ? 'lieu' : undefined, occlude: false }), vit = MOBILE[nom]; if (v && vit) { mob.v = v; mob.p.copy(tmp); const s = Math.random() < .5 ? 1 : -1; mob.d.set(-Math.sin(an) * vit * s, 0, Math.cos(an) * vit * s); mob.fin = now() + 5; } // ce qui passe se déplace vraiment
  }

  // ---------- machines et fantômes : boucles spatialisées ----------
  const MACH = 4, FANT = 4, em = new Map(), libre = []; let enT = 0, tour = 0, radioT = 6;
  function oublier(a, e) { e.h?.stop(.15); e.piv?.stop(.12); e.h = e.piv = null; em.delete(a); libre.push(e); }
  function stop() { for (const [a, e] of em) oublier(a, e); for (const v of vises.values()) kill(v, .05); vises.clear(); treuil(false); appel = null; }
  /** Avance d'un fantôme sur toi vers la cible : -1 (loin derrière) à 1 (loin devant). */
  function avance(a) { const c = V(ctx.actors?.target?.pos) ?? COEUR; return clamp((Math.hypot(ear.x - c.x, ear.z - c.z) - Math.hypot(a.pos.x - c.x, a.pos.z - c.z)) / 22, -1, 1); }
  function ennemis(dt, live) {
    if ((enT -= dt) > 0) return; const pas = .1; enT = pas; const list = live ? ctx.actors?.list : null;
    for (const [a, e] of em) { e.d = a.pos.distanceTo(ear); if (!list || !a.alive || e.d > (a.kind === 'ghost' ? 120 : 52) || !list.includes(a)) oublier(a, e); }
    if (!list) return; let nm = 0, nf = 0; for (const a of em.keys()) a.kind === 'ghost' ? nf++ : nm++;
    for (const a of list) {
      if (!a.alive || em.has(a) || !V(a.pos)) continue; const f = a.kind === 'ghost', d = a.pos.distanceTo(ear); if (!f && a.kind !== 'drone' && a.kind !== 'turret' || d > (f ? 105 : 46)) continue;
      if ((f ? nf : nm) >= (f ? FANT : MACH)) { let pire = null, pd = d + 6; for (const [b, e] of em) if ((b.kind === 'ghost') === f && e.d > pd) { pd = e.d; pire = b; } if (!pire) continue; oublier(pire, em.get(pire)); } else f ? nf++ : nm++;
      const e = libre.pop() ?? {}; e.d = d; e.q = 0; e.cap = a.hy ?? a.yaw; e.av = f ? avance(a) : 0; e.cote = Math.sign(e.av); e.passeT = 0; e.piv = null; e.h = loop(f ? 'boucle_fantome' : a.kind === 'drone' ? 'boucle_drone' : 'boucle_tourelle', { pos: a.pos, ref: f ? 7 : 5, fade: .3, vol: 0 }); em.set(a, e);
    }
    let i = 0, n = em.size; tour++;
    for (const [a, e] of em) {
      tmp.copy(a.pos); if (a.kind !== 'drone') tmp.y += 1; e.h.pos(tmp); const d = tmp.distanceTo(ear), vr = clamp((d - e.d) / pas, -20, 20); if (i++ === tour % n) { e.q = voile(tmp); e.h.lp(e.q > .7 ? 900 : e.q > .2 ? 3200 : 15000); } const mur = 1 - .4 * e.q;
      if (a.kind === 'ghost') { // devant : il chante plus haut et plus fort ; derrière : grave et feutré
        e.av += (avance(a) - e.av) * .25; e.h.rate(2 ** (e.av * 5 / 12) * (1 - vr / 340) * (a.trouble ? 1 + .1 * Math.sin(now() * 7) - (Math.random() < .14 ? .3 : 0) : 1)); e.h.vol((e.av > 0 ? 1 + .35 * e.av : 1 + .45 * e.av) * mur * (a.frozen > 0 ? .3 : 1), .2);
        const c = e.av > .16 ? 1 : e.av < -.16 ? -1 : e.cote; if (c !== e.cote) { if (e.cote && d < 60 && now() > e.passeT && (ctx.clock?.t ?? 0) > 1.5) { e.passeT = now() + 5; play('passe', { pos: tmp, rate: c > 0 ? 1.12 : .72, vol: c > 0 ? 1.2 : .6 }); } e.cote = c; }
      } else if (a.kind === 'drone') { const v = a.vel?.length?.() ?? 0, chasse = a.state === 'combat' ? .16 : 0; e.h.rate((.94 + chasse + clamp(v / 14) * .24) * (1 - vr / 220)); e.h.vol(mur * (a.frozen > 0 ? .25 : 1 + chasse), .15); }
      else { const cap = a.hy ?? a.yaw, w = Math.abs(wrap(cap - e.cap)) / pas; e.cap = cap; e.h.vol(mur, .2); if (w > .05 && !e.piv && d < 40) e.piv = loop('boucle_pivot', { pos: tmp, ref: 7, fade: .08, vol: 0 }); if (e.piv) { e.piv.vol(ss(.03, 1.6, w) * mur * 1.2, .06); e.piv.rate(.78 + Math.min(3, w) * .22); } } // le servomoteur s'entend quand elle te cherche
      e.d = d;
    }
    // Rondes : un garde murmure dans sa radio
    if ((radioT -= pas) < 0) { radioT = rnd(6, 13); let g = null, gd = 32; for (const a of list) if (a.kind === 'guard' && a.alive && a.state === 'patrol' && !(a.frozen > 0)) { const d = a.pos.distanceTo(ear); if (d < gd && d > 4) { gd = d; g = a; } } if (g) play('radio_garde', { pos: V(g.headPos) ?? g.pos, n: Math.random() < .5 ? 1 : 2, vol: .8 }); }
  }

  // ---------- préavis, appels, chutes ----------
  const vises = new Map(); let appel = null;
  on('enemyAim', e => {
    const a = e.actor, p = V(a?.pos); if (!p) return; const nom = a.kind === 'drone' ? 'vise_drone' : a.kind === 'turret' ? 'vise_tourelle' : 'vise_garde', d = clamp(e.delay ?? .4, .15, 2), r = clamp(DUREE[nom] / d, .55, 1.5); // le sommet du son tombe sur le premier coup
    tmp.copy(p); tmp.y += a.kind === 'drone' ? 0 : 1.3; const dos = m.devant(tmp) < .2 ? 1.35 : 1, v = play(nom, { pos: tmp, rate: r, exact: true, vol: dos, delay: Math.max(0, d - DUREE[nom] / r), offset: Math.max(0, DUREE[nom] - d * r) }); if (v) { vises.set(a, v); later(d, () => { if (vises.get(a) === v) vises.delete(a); }); }
  });
  on('guardAlert', e => { if (e.actor?.kind !== 'guard') return; const a = e.actor; later(.3, () => { if (!a.alive) return; const v = play('radio_garde', { pos: V(a.headPos) ?? a.pos, n: Math.random() < .5 ? 3 : 4, vol: 1.5 }); if (v) appel = { a, v, t: now() }; }); });
  on('kill', e => { const v = vises.get(e.actor); if (v) { kill(v, .01); vises.delete(e.actor); } if (appel && appel.a === e.actor) { if (now() - appel.t < 1) { kill(appel.v, .005); play('gresille', { pos: V(e.actor.pos), vol: .7 }); } appel = null; } }); // abattu pendant l'appel : la phrase se coupe net
  on('bodyFall', e => { const p = V(e.pos), k = e.actor?.kind; if (p && !(k === 'ghost')) play('corps', { pos: p, vol: .55 + .75 * (e.power ?? .6), rate: e.actor?.variant === 'lourd' ? .85 : 1 }); });

  // ---------- décor ----------
  on('bris', e => {
    const p = V(e.point); if (!p) return; if (e.kind === 'vitre') play('bris_vitre', { pos: p, vol: 1.1 }); else if (e.kind === 'fenetre') play('bris_vitre', { pos: p, vol: .8, rate: 1.18 });
    else { play('gresille', { pos: p, vol: e.kind === 'ecran' ? 1.5 : 1, rate: e.kind === 'ecran' ? .85 : 1.2 }); if (e.kind === 'ecran') play('gresille', { pos: p, vol: .6, delay: rnd(.4, .8) }); }
  });
  on('explosion', e => { const p = V(e.point); if (!p) return; if (e.kind === 'vehicule') { play('fut', { pos: p, vol: 1.15, rate: .72 }); play('explosion', { pos: p, vol: .8, rate: .85, delay: .02 }); play('bris_vitre', { pos: p, delay: .12 }); } else if (e.kind === 'fut') play('fut', { pos: p, vol: e.chain ? .7 : 1, delay: .04, rate: e.chain ? rnd(1.05, 1.25) : 1 }); else if (e.kind === 'citerne') { play('fut', { pos: p, vol: 1.2, rate: .62 }); play('panneau', { pos: p, vol: 1, rate: .7, delay: .1 }); } if (e.kind) play('tole', { pos: p, delay: rnd(.35, .6), vol: .8 }); });

  /** Une course effacée saute de point en point, de plus en plus aigu, puis d'un grand coup. */
  on('courseSaute', e => {
    const p = V(e.point); if (!p) return; const n = e.n | 0, d = p.distanceTo(ear); if (n === 0) { play('tonnerre_loin', { vol: .8, rate: 1.15, offset: .5 }); duckMusique(.45, 1.2, .8); }
    play('explosion', { pos: p, vol: e.fin ? 1.25 : .55 + Math.min(.25, n * .02), rate: e.fin ? .8 : .95 + (n % 12) * .045 }); play('gresille', { pos: p, vol: .8, rate: 1.2 }); if (d < 60 && n % 2 === 0 || e.fin) play('retombee', { pos: p, vol: e.fin ? 1.2 : .6, delay: .25 });
    if (!e.fin) play(n % 10 > 4 ? 'combo_haut' : 'combo_bas', { rate: ton(mus.step(1 + n % 10) - (n % 10 > 4 ? 12 : 0)), vol: .55, exact: true }); // la course remonte la gamme du morceau, point après point
    else { play('fut', { pos: p, vol: 1 }); play('tonnerre_pres', { vol: .55, rate: .8 }); play('combo_fin', { rate: ton(), vol: .9, delay: .06 }); S.sourd = Math.max(S.sourd, .6 * ss(18, 5, d)); }
  });

  // ---------- paradoxe : chaque maillon monte d'un cran, puis le temps repart ----------
  on('paradoxe', e => {
    if (e.fin) { play('anomalie', { vol: .9, rate: 1.7 }); play('stase', { vol: .5, rate: 1.6 }); return; } const p = V(e.point), k = Math.min(e.n, 7);
    play('tic', { vol: 2.4, rate: .7 + k * .16 }); play('gresille', { vol: .5 + k * .08, rate: .6 + k * .1 }); if (k === 1) play('stase', { vol: .9, rate: .7 }); play('anomalie', { pos: p ?? undefined, vol: .7 + k * .12, rate: 1.25 - k * .08 }); if (k >= 3) play('tonnerre_pres', { vol: .35 + k * .07, rate: .7 });
  });

  /** Un fantôme déraille : sa voix se déchire, puis dérape vers l'aigu. */
  on('ghostViolet', e => { const p = V(e.point); if (!p) return; play('gresille', { pos: p, vol: 1.9, rate: .65 }); play('anomalie', { pos: p, vol: .85, rate: 1.45 }); play('stase', { pos: p, vol: .5, rate: 1.55, delay: .07 }); });

  // ---------- grappin ----------
  let cable = null, cableT = 0; function treuil(oui) { if (oui) { cableT = now(); if (!cable) cable = loop('boucle_grappin', { fade: .06, send: .05 }); } else if (cable) { cable.stop(.08); cable = null; } }
  on('grapple', e => {
    const p = e.phase, a = V(e.to); if (p === 'fire') { play('grappin_tir'); treuil(false); } else if (p === 'attach') { play('grappin_accroche', { pos: a, delay: a ? Math.min(.06, a.distanceTo(ear) / 340) : 0, occlude: false }); treuil(true); } else if (p === 'pull') treuil(true);
    else if (p === 'release') { if (cable) play('grappin_lache'); treuil(false); } else if (p === 'miss') { play('grappin_rate', { delay: .05 }); treuil(false); }
  });

  // ---------- anomalies, objectifs, secrets, passages ----------
  const anos = new Map(); const cleAno = e => e.id ?? `${e.kind}|${e.pos ? Math.round(e.pos.x) + ',' + Math.round(e.pos.z) : ''}`;
  on('anomaly', e => { // genres émis par src/vfx/anomalies.js : pouls, eclair, echo (brefs), suspension (dure `seconds`)
    if (e.kind === 'pouls') { poulsT = now(); const r = e.remain; if (r == null ? remT > 60 || remT === 0 : r <= 10) battre(0, r == null ? 0 : 1 - clamp(r / 60)); return; }
    if (e.kind === 'eclair') { const q = V(e.pos); play('anomalie', { pos: q, rate: 1.7, vol: .8, exact: true }); play('gresille', { pos: q, delay: .05, vol: 1.6, rate: .8 }); return; }
    if (e.kind === 'echo') { play('passe', { pos: V(e.pos), rate: .9, vol: .7 }); return; }
    const k = cleAno(e), p = V(e.pos), h = anos.get(k), r = e.radius ?? 5, haut = .8 + ([...String(e.kind ?? '')].reduce((s, c) => s + c.charCodeAt(0), 0) % 7) * .07;
    if (FINI.test(String(e.phase ?? ''))) { if (h) { h.stop(.5); anos.delete(k); } if (p) play('passe', { pos: p, rate: .8 }); return; }
    if (h) { if (p) h.pos(p); return; } if (!p) { play('anomalie', { rate: haut }); return; }
    play('anomalie', { pos: p, rate: haut, ref: Math.max(8, r * 1.5) }); if (anos.size < 4) anos.set(k, loop('boucle_anomalie', { pos: p, ref: clamp(r * .7, 3, 14), rate: haut, fade: 1 })); const l = anos.get(k); later((e.seconds ?? 9) + .6, () => { if (l && anos.get(k) === l) { l.stop(.5); anos.delete(k); } });
  });
  /** Petit motif dans la tonalité du morceau : [demi-tons, retard, volume]. */
  const motif = (l, o = {}) => { for (const [d, t, v = 1] of l) play('objectif', { rate: ton(d), delay: t, vol: v * (o.vol ?? 1), lp: o.lp, exact: true }); };
  let etape = 0;
  on('objective', e => {
    if (e.phase === 'done') { etape = 0; motif([[0, 0], [mus.step(3), .12], [12, .24], [12 + mus.step(2), .36, .8], [12 + mus.step(3), .48]]); duckMusique(.55, .6, .5); }
    else if (e.phase === 'fail') { etape = 0; motif([[3, 0], [0, .16], [-5, .34]], { lp: 1500 }); } else if (e.phase === 'progress') { if (now() - S.objT < .12) return; S.objT = now(); motif([[mus.step(1 + etape++ % 6), 0, .7]]); } else { etape = 0; motif([[0, 0, .8], [mus.step(3), .14]]); }
  });
  on('secret', () => { play('secret', { rate: ton(0), exact: true }); duckMusique(.3, 2, .7); });
  on('split', e => { const g = e.gap; if (!Number.isFinite(g)) return; if (g < 0) motif([[mus.step(3), 0, .6], [12, .09, .7]]); else motif([[mus.step(2), 0, .6], [-5, .11, .7]], { lp: 1300 }); });

  // ---------- le Noyau bat sur la musique, de plus en plus serré ----------
  let batT = 0, poulsT = -99, remT = 0; function battre(delay, u) { play('noyau_bat', { pos: COEUR, delay, vol: .6 + 1.2 * u, rate: 1 + .22 * u * u, exact: true, occlude: false }); }
  function noyau(rem, live) {
    remT = rem ?? 0; if (!live) return; if (now() - poulsT < 12 && (rem === null || rem > 60 || rem <= 10)) return; /* l'image donne le pouls : le son la suit */ const P = mus.beat * (rem === null || rem > 60 || rem <= 0 ? 8 : rem > 30 ? 4 : rem > 12 ? 2 : rem > 4 ? 1 : .5), t = now(), t0 = mus.t0, q = t0 + Math.ceil((t + .015 - t0) / P) * P; if (q - t > .045 || q - batT < P * .6) return; batT = q; const u = rem === null || rem <= 0 ? 0 : 1 - clamp(rem / 60);
    battre(q - t, u);
  }

  /** Avance du fantôme le plus gênant : 1 loin devant, -1 tous derrière, 0 sans fantôme. Les plus proches comptent le plus. */
  function duel() { let r = -2; for (const [a, e] of em) if (a.kind === 'ghost') r = Math.max(r, e.av * (e.d < 60 ? 1 : .6)); return r < -1 ? 0 : r; }
  return {
    stop, avance, duel,
    reset() { for (const h of anos.values()) h.stop(.2); anos.clear(); etape = 0; radioT = 4; },
    /** Plus de musique sous les pieds quand l'époque change : les zones repartent de zéro. */
    era() { S.spot = 3; },
    update(dt, live, paused, rem) {
      if (!paused) { lieux(dt); vie(dt); } ennemis(dt, live); noyau(rem, live && !S.finale && !S.cam && now() - S.cutT > 3.5);
      if (cable) { const v = ctx.player?.vel?.length?.() ?? 0; cable.rate(.75 + clamp(v / 30) * .7); if (now() - cableT > 6 || !live) treuil(false); }
    },
    get zone() { return forte?.id ?? 'dehors'; }, get suivis() { return em; }, get anomalies() { return anos.size; },
  };
}
