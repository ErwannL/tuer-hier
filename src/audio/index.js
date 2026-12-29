// Son de TUER HIER : moteur WebAudio, abonné aux événements du jeu. Voir docs/CONTRATS.md, « Son ».
import { Vector3 } from 'three';
import { BANK } from './bank.js';
import { createMusic, makeIR } from './music.js'; import { createMonde } from './monde.js'; import { createAmbiance } from './ambiance.js'; import { siteDe } from '../world/layout.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const dB = x => 10 ** (x / 20), rnd = (a, b) => a + Math.random() * (b - a);

// Mixage. l : sonie visée (dB K) à la distance ref ; ref : mètres ; n : voix simultanées ; v : variation de hauteur ;
// s : envoi de réverbération ; p : priorité ; bus : sfx (monde), fort (jamais filtré), interface.
const D = { l: -20, ref: 4, n: 4, v: .05, s: .25, p: 1, bus: 'sfx' };
const T = {
  carabine: { l: -9, ref: 9, n: 6, v: .03, s: .4, p: 4 }, carabine_coup: { l: -14, n: 2, v: .03, s: .3, p: 4 }, carabine_queue: { l: -20, ref: 30, n: 3, v: .08, s: .1, p: 2 }, couloir_queue: { l: -17, ref: 20, n: 3, v: .07, s: .1, p: 2 }, derniere: { l: -17, n: 1, v: 0, s: .1, p: 5, bus: 'fort' }, bas_chargeur: { l: -25, n: 2, v: 0, s: 0, p: 4, bus: 'fort' }, pistolet: { l: -13, ref: 4, v: .035, s: .3, p: 4 }, rail: { l: -5.5, ref: 14, n: 3, v: .02, s: .7, p: 5 }, rail_queue: { l: -15, ref: 40, n: 2, s: .15, p: 4 }, rail_charge: { l: -20, n: 1 }, rail_recharge: { l: -23, n: 1, v: .02 },
  lame: { l: -18, n: 3, p: 3 }, lame_chair: { l: -12, p: 4, n: 2 }, lame_dur: { l: -15, p: 3, n: 2 }, tir_garde: { l: -14.5, ref: 9, n: 7, s: .55, p: 3 }, tir_drone: { l: -16, ref: 7, n: 6, s: .4, p: 3 }, tir_tourelle: { l: -12, ref: 11, n: 6, s: .55, p: 3 }, vide: { l: -20, n: 1, p: 4 },
  charg_sort: { l: -21, v: .03, p: 4 }, charg_entre: { l: -17, v: .03, p: 4 }, culasse: { l: -16.5, v: .03, p: 4 }, pist_sort: { l: -23, p: 4 }, pist_entre: { l: -19, p: 4 }, pist_culasse: { l: -19, p: 4 }, rail_sort: { l: -21, p: 3 }, rail_entre: { l: -18, p: 3 }, arme_sortie: { l: -27 }, lame_sortie: { l: -24 }, viseur: { l: -32 },
  imp_concrete: { l: -18, n: 5, v: .1 }, imp_metal: { l: -18, n: 5, v: .12 }, imp_glass: { l: -16, n: 4, v: .1 }, imp_wood: { l: -18, v: .1 }, imp_rock: { l: -18, n: 5, v: .1 }, imp_grass: { l: -21, v: .1 }, imp_snow: { l: -21, v: .1 }, imp_water: { l: -19, v: .12 }, imp_chair: { l: -17, ref: 7, v: .08, p: 2 }, imp_fantome: { l: -18, ref: 7, v: .06, p: 2 },
  sifflement: { l: -17, ref: 2, n: 4, v: .1, p: 3 }, ricochet: { l: -22, ref: 5, n: 2, v: .15 }, douille: { l: -28, ref: 2, n: 4, v: .08 },
  touche: { l: -15.5, n: 4, v: .015, s: 0, p: 5, bus: 'fort' }, touche_tete: { l: -13, n: 2, v: .005, s: 0, p: 6, bus: 'fort' }, elimination: { l: -11, n: 2, v: .01, s: 0, p: 6, bus: 'fort' },
  combo_bas: { l: -18, n: 3, v: 0, s: 0, p: 5, bus: 'fort' }, combo_haut: { l: -18.5, n: 3, v: 0, s: 0, p: 5, bus: 'fort' }, combo_fin: { l: -16, n: 1, v: 0, s: 0, p: 5, bus: 'fort' }, medaille: { l: -15, n: 2, v: 0, s: 0, p: 6, bus: 'fort' }, record: { l: -12, n: 1, v: 0, s: 0, p: 7, bus: 'fort' }, deblocage: { l: -15, n: 1, v: 0, s: 0, p: 6, bus: 'fort' }, cam_aspire: { l: -13, n: 1, v: 0, s: 0, p: 8, bus: 'fort' }, montee: { l: -13, n: 1, v: 0, s: 0, p: 6, bus: 'musique' }, fantome_mort: { l: -11, ref: 14, n: 2, v: .02, s: .4, p: 5 }, fantome_expire: { l: -18, p: 2 }, cible_mort: { l: -5.5, n: 1, v: 0, s: 0, p: 9, bus: 'fort' }, cible_approche: { l: -20, ref: 3, n: 1, p: 3 },
  pas_tissu: { l: -36 }, saut: { l: -27, v: .08 }, saut_double: { l: -20, n: 2, p: 2 }, saut_mur: { l: -21, n: 2, p: 2 }, atterrit: { l: -24, v: .08 }, atterrit_lourd: { l: -15, n: 2, p: 2 }, dash: { l: -13.5, n: 2, p: 3 }, mantle: { l: -22, n: 1, p: 2 }, glisse_debut: { l: -21, n: 1 },
  blessure: { l: -12, n: 3, v: .06, s: .1, p: 5, bus: 'fort' }, mort_joueur: { l: -9, n: 1, v: 0, s: .1, p: 8, bus: 'fort' }, coeur: { l: -14, n: 2, v: 0, s: 0, p: 6, bus: 'fort' }, soin: { l: -20 },
  alerte: { l: -16, ref: 9, n: 2, v: .02, p: 4 }, drone_alerte: { l: -16, ref: 9, n: 2, p: 4 }, tourelle_verrou: { l: -16, ref: 10, n: 2, v: 0, p: 4 }, machine_mort: { l: -12, ref: 9, n: 2, p: 3 }, garde_mort: { l: -16, ref: 7, n: 2, p: 3 },
  tic: { l: -20, n: 4, v: 0, s: .15, p: 5, bus: 'fort' }, compte: { l: -14, v: 0, p: 6, bus: 'fort' }, partez: { l: -9.5, v: 0, n: 1, p: 6, bus: 'fort' }, rembobinage: { l: -13, v: 0, n: 1, p: 7, bus: 'fort' }, insertion: { l: -12, v: 0, n: 1, p: 6, bus: 'fort' }, volte: { l: -17, v: 0, n: 1, p: 5, bus: 'fort' },
  stase: { l: -11, ref: 10, n: 2, p: 4 }, explosion: { l: -7, ref: 14, n: 3, s: .6, p: 5 }, ramasse: { l: -20, p: 3 },
  ui_survol: { l: -34, n: 2, v: .02, s: 0, bus: 'interface' }, ui_clic: { l: -23, n: 2, v: 0, s: 0, bus: 'interface' }, ui_retour: { l: -24, n: 2, v: 0, s: 0, bus: 'interface' }, ui_ouvre: { l: -25, n: 1, v: 0, s: 0, bus: 'interface' }, radio_debut: { l: -24, n: 1, v: 0, s: 0, p: 3, bus: 'interface' }, radio_fin: { l: -29, n: 1, v: 0, s: 0, p: 2, bus: 'interface' },
  goutte: { l: -31, ref: 5, n: 3, v: .12, s: 1.1, bus: 'lieu' }, tole: { l: -25, ref: 14, n: 2, v: .1, s: .8, bus: 'ambiance' }, craque: { l: -27, ref: 10, n: 2, v: .12, s: .6, bus: 'ambiance' }, sirene: { l: -29, ref: 120, n: 1, v: .01, s: .3, bus: 'ambiance' }, hibou: { l: -28, ref: 22, n: 1, v: .05, s: .8, bus: 'ambiance' }, gresille: { l: -21, ref: 6, n: 3, v: .1, s: .3 }, cable: { l: -27, ref: 11, n: 2, v: .1, s: .5, bus: 'ambiance' },
  radio_garde: { l: -21, ref: 8, n: 2, v: .03, s: .25, p: 3 }, vise_garde: { l: -17.5, ref: 9, n: 3, v: .02, s: .15, p: 5 }, vise_drone: { l: -18, ref: 9, n: 3, v: .02, s: .15, p: 5 }, vise_tourelle: { l: -16, ref: 12, n: 2, v: 0, s: .2, p: 5 }, corps: { l: -17, ref: 7, n: 3, v: .06, s: .3, p: 2 },
  bris_vitre: { l: -13, ref: 9, n: 3, v: .06, s: .45, p: 3 }, panneau: { l: -18, ref: 10, n: 2, v: .06, s: .6, p: 3 }, fut: { l: -15, ref: 14, n: 3, v: .04, s: .5, p: 4 }, grappin_tir: { l: -15, n: 2, p: 4 }, grappin_accroche: { l: -15, ref: 12, n: 2, p: 4 }, grappin_lache: { l: -21, n: 1, p: 3 }, grappin_rate: { l: -21, n: 1, p: 3 },
  anomalie: { l: -13, ref: 12, n: 2, v: 0, s: .5, p: 4 }, objectif: { l: -18, n: 6, v: 0, s: 0, p: 5, bus: 'interface' }, secret: { l: -15, n: 1, v: 0, s: 0, p: 6, bus: 'interface' }, passe: { l: -17, ref: 12, n: 2, v: .03, s: .3, p: 4 }, noyau_bat: { l: -21, ref: 46, n: 3, v: 0, s: .15, p: 3, bus: 'lieu' },
  retombee: { l: -21, ref: 12, n: 4, v: .1, s: .5, p: 2 }, vapeur: { l: -19, ref: 7, n: 2, v: .06 }, imp_sable: { l: -20, n: 4, v: .1 }, flaque: { l: -32, ref: 3, n: 4, v: .1, s: .15 }, equip: { l: -35, ref: 3, n: 3, v: .08, s: .05 },
  respire_in: { l: -34, n: 1, v: .04, s: 0, p: 4, bus: 'fort' }, respire_out: { l: -32, n: 1, v: .04, s: 0, p: 4, bus: 'fort' },
  corne: { l: -25, ref: 130, n: 1, v: .03, s: .5, bus: 'ambiance' }, mouette: { l: -32, ref: 30, n: 3, v: .08, s: .5, bus: 'ambiance' }, corbeau: { l: -31, ref: 32, n: 2, v: .08, s: .8, bus: 'ambiance' }, chien: { l: -33, ref: 50, n: 1, v: .06, s: .7, bus: 'ambiance' }, voiture_loin: { l: -31, ref: 45, n: 2, v: .1, s: .3, bus: 'ambiance' },
  metro_passe: { l: -26, ref: 30, n: 1, v: .05, s: .6, bus: 'lieu' }, rapace: { l: -32, ref: 45, n: 1, v: .06, s: .9, bus: 'ambiance' }, choc_port: { l: -28, ref: 45, n: 2, v: .1, s: .7, bus: 'ambiance' }, martinet: { l: -35, ref: 30, n: 3, v: .08, s: .4, bus: 'ambiance' },
  tonnerre_pres: { l: -10, n: 2, v: .08, s: 0, p: 4, bus: 'ambiance' }, tonnerre_loin: { l: -18, n: 2, v: .12, s: 0, p: 2, bus: 'ambiance' }, grince: { l: -27, ref: 30, n: 2, v: .15, s: .8, bus: 'ambiance' }, oiseau: { l: -31, ref: 25, n: 3, v: .12, s: .6, bus: 'ambiance' }, glace: { l: -29, ref: 30, n: 2, v: .15, s: .8, bus: 'ambiance' },
};
for (const s of ['concrete', 'rock', 'grass', 'snow', 'wood', 'metal', 'glass', 'water', 'sable', 'gravier']) T['pas_' + s] = { l: s === 'metal' ? -28 : -29, ref: 3, n: 5, v: .09, s: .2 };
/** Part envoyée aux échos des vraies parois : ce qui claque assez fort pour revenir. */
const ECHO = { carabine: .55, rail: .9, pistolet: .12, tir_garde: .4, tir_tourelle: .55, tir_drone: .15, explosion: .75, fut: .5, panneau: .35, alerte: .25, partez: 0 };
/** Réverbérations : [durée, déclin, grave, aigu, options]. Les deux premières lettres du rôle : dehors (cirque, rue, oued) ou dedans (couloir, halle, métro). */
const ESPACES = {
  cirque: [3.2, .8, 130, 3400, { pre: .03, slaps: [[.13, .5], [.29, .55], [.47, .35], [.83, .28], [1.4, .14]], dark: .3, seed: 3 }], rue: [2.2, .5, 140, 4200, { pre: .018, slaps: [[.034, .7], [.061, .55], [.097, .5], [.17, .32], [.31, .2]], dark: .35, seed: 5 }], oued: [3.4, .7, 110, 2600, { pre: .06, slaps: [[.21, .45], [.44, .5], [.92, .34], [1.6, .2]], dark: .25, seed: 8 }],
  couloir: [1.8, .42, 90, 5200, { pre: .006, slaps: [[.011, 1.4], [.023, 1.1], [.041, .7]], dark: .4, seed: 9 }], halle: [2.8, .78, 75, 4300, { pre: .02, slaps: [[.031, .9], [.052, .8], [.083, .6], [.14, .4]], dark: .3, seed: 12 }], metro: [3.4, 1.15, 60, 2900, { pre: .009, slaps: [[.019, 1.2], [.038, 1.05], [.057, .9], [.095, .7], [.152, .5], [.247, .35], [.4, .22]], dark: .22, seed: 14 }],
};
const LOOPS = { boucle_drone: -23, boucle_tourelle: -27, boucle_noyau: -27, boucle_stase: -34, boucle_glisse: -20, boucle_mur: -23, boucle_rail: -30, zone_hangar: -29, zone_beton: -30, zone_cables: -29, zone_foret: -30, zone_barrage: -28, zone_eau: -30, boucle_elec: -29, boucle_pivot: -21, boucle_fantome: -23, boucle_anomalie: -22, boucle_grappin: -20 };
const SURF = { concrete: 'concrete', metal: 'metal', glass: 'glass', wood: 'wood', rock: 'rock', grass: 'grass', dirt: 'gravier', sable: 'sable', snow: 'snow', water: 'water', chair: 'chair', flesh: 'chair' }, MOU = new Set(['grass', 'snow', 'sable', 'gravier']), NUANCE = /^(pas_|imp_|carabine$|pistolet|tir_|douille|equip|saut|atterrit|tole|craque)/;
const ALIAS = { radio: 'radio_debut', headshot: 'touche_tete', hit: 'touche', ghostDeath: 'fantome_mort', targetDeath: 'cible_mort', rewind: 'rembobinage', spawnIn: 'insertion', heartbeat: 'coeur', railCharge: 'rail_charge' };
const VIDE = { ready: Promise.resolve(), ok: false, unlock() {}, play() { return null; }, impact() {}, loop() { return { pos() {}, vol() {}, rate() {}, stop() {} }; }, music: { state() {}, intensity() {} }, setEra() {}, update() {}, applySettings() {}, dispose() {} };

export function createAudio(ctx, opt = {}) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; let ac;
  try { ac = opt.context ?? new AC({ latencyHint: 'interactive' }); } catch { return VIDE; }
  try { return build(ctx, ac, opt); } catch (e) { console.warn('[son] coupé :', e?.message); return VIDE; }
}

function build(ctx, ac, opt) {
  const offline = !!opt.context, ev = ctx.events, now = () => ac.currentTime, dir = opt.base ?? 'assets/sfx/';
  // ---------- table de mixage ----------
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, lpf = (f, to) => { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = .5; b.connect(to); return b; };
  const comp = (th, ratio, att, rel, knee) => { const c = ac.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ratio; c.attack.value = att; c.release.value = rel; c.knee.value = knee; return c; };
  const clip = ac.createWaveShaper(), curve = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x), k = .7; curve[i] = Math.sign(x) * (a < k ? a : k + (.97 - k) * Math.tanh((a - k) / (.97 - k))); } clip.curve = curve;
  const veil = gain(1, ac.destination); clip.connect(veil); // veil : fondu quand l'onglet est caché
  const half = gain(.5, clip), lim = comp(-5, 20, .0015, .09, 3), limPost = gain(makeup(-5, 20, 3), half), glue = comp(-17, 2.6, .006, .2, 8), gluePost = gain(makeup(-17, 2.6, 8), lim); lim.connect(limPost); glue.connect(gluePost);
  const master = gain(1, glue), user = { sfx: gain(1, master), musique: gain(1, master) }; // volumes de l'utilisateur
  const world = lpf(20000, user.sfx), duckW = gain(1, world), dip = gain(1, duckW), bus = { sfx: gain(1, dip), fort: gain(1, user.sfx), interface: gain(1, user.sfx) };
  const susA = gain(1, duckW), ambLp = lpf(20000, susA); bus.lieu = gain(1, susA); /* susA, susM : silence avant la mise à mort ; lieu : ce qui est dans la pièce, jamais étouffé par ses murs */ const duckA = gain(1, ambLp); bus.ambiance = gain(1, duckA);
  const shelf = ac.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 2600; shelf.gain.value = 6; const susM = gain(1, user.musique), musLp = lpf(20000, susM), duckM = gain(1, musLp); shelf.connect(duckM); const amplG = gain(1, shelf), musIn = gain(.5, amplG); bus.musique = musIn;
  /** Le compresseur WebAudio ajoute un gain de rattrapage : on l'annule. */
  function makeup(th, r, knee) { const s = th + knee + (0 - th - knee) / r; return dB(.6 * s) * 1.0; }
  // Réverbérations fabriquées : cirque montagneux et couloir de béton.
  const revIn = { sfx: gain(1), fort: gain(1) }, wetA = gain(.3, dip), wetB = gain(0, dip), sr = ac.sampleRate;
  const salles = [wetA, wetB].map((w, i) => { const c = ac.createConvolver(), porte = gain(1, w), s = { c, porte, id: null, veut: null, t: 0 }; c.normalize = false; revIn.sfx.connect(c); c.connect(porte); meuble(s, i ? 'couloir' : 'cirque'); return s; });
  function meuble(s, id) { s.c.buffer = makeIR(ac, ...ESPACES[id]); s.id = s.veut = id; }
  /** Change de volume sans claquer : la porte se ferme, la salle change, la porte se rouvre. */
  function salle(i, id) { const s = salles[i]; if (s.veut === id) return; s.veut = id; s.porte.gain.setTargetAtTime(0, ac.currentTime, .05); later(.3, () => { if (s.veut !== id) return; meuble(s, id); s.porte.gain.setTargetAtTime(1, now(), .05); }); }
  // Échos francs : quatre rayons mesurent les parois autour de la tête, chaque détonation en revient à l'heure exacte (deux fois la distance, à 343 m/s), du bon côté.
  const echoIn = gain(1), AZ = [[1, 0], [0, 1], [-1, 0], [0, -1]], echos = ctx.settings?.quality === 'low' ? [] : AZ.map(a => { const dl = ac.createDelay(1), g = gain(0), f = lpf(2000, g), p = ac.createStereoPanner(); echoIn.connect(dl); dl.connect(f); g.connect(p); p.connect(dip); return { a, dl, f, g, p, d: 0 }; }); let echoT = -9;
  function echo() { // règle les retours juste avant un coup, jamais pendant qu'ils sonnent
    const t = now(); if (t - echoT < .9) { echoT = t; return; } echoT = t; const rx = -fwd.z, rz = fwd.x, l = Math.hypot(rx, rz) || 1;
    for (const e of echos) { const loin = e.d > 9 && e.d < 155; e.g.gain.setValueAtTime(loin ? .85 * (1 - .8 * S.enc) * 16 / (16 + e.d) : 0, t); if (!loin) continue; e.dl.delayTime.setValueAtTime(e.d * 2 / 343, t); e.f.frequency.setValueAtTime(500 + 6500 * Math.exp(-e.d / 45), t); e.p.pan.setValueAtTime(clamp((e.a[0] * rx + e.a[1] * rz) / l, -1, 1) * .85, t); }
  }
  const tempo = ac.createConstantSource(); tempo.offset.value = 0; tempo.start(); // hauteur de tout le monde, en centièmes : suit clock.scale

  // ---------- échantillons ----------
  const buf = new Map(), loading = new Map(), offs = new Map(), lastVar = {}; let failed = 0;
  const load = (name, i) => { const k = name + i; if (loading.has(k)) return loading.get(k); const p = fetchBuf(k); loading.set(k, p); return p; };
  /** Tous les sons en un fichier, fabriqué par tools/build.mjs : Uint32 taille de l'index, index JSON { nom: [début, longueur] }, puis les mp3. */
  let packP; const getPack = () => packP ??= (async () => {
    for (let n = 0; n < 2; n++) try { const r = await fetch(`${dir}sons.bin`); if (r.status === 404) return null; if (!r.ok) throw 0; const b = await r.arrayBuffer(), l = new DataView(b).getUint32(0, true); return { b, at: 4 + l, idx: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))) }; } catch { await new Promise(ok => setTimeout(ok, 1500)); }
    return null;
  })();
  async function mp3(k) {
    const p = await getPack(), e = p?.idx[k]; if (e) return p.b.slice(p.at + e[0], p.at + e[0] + e[1]);
    const stop = globalThis.AbortSignal?.timeout?.(20000), r = await fetch(`${dir}${k}.mp3`, stop ? { signal: stop } : {}); if (!r.ok) throw 0; return r.arrayBuffer();
  }
  async function fetchBuf(k, again = true) {
    try { const b = await ac.decodeAudioData(await mp3(k)), d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .012) i++; offs.set(b, Math.min(i / b.sampleRate - .0005, .08)); buf.set(k, b); }
    catch { if (again) { await new Promise(r => setTimeout(r, 1500)); return fetchBuf(k, false); } failed++; }
  }
  const ORDER = Object.keys(BANK).filter(k => !/^zone_/.test(k)).sort((a, b) => (/^(ui|carabine|pist|pas_c|touche)/.test(b) ? 1 : 0) - (/^(ui|carabine|pist|pas_c|touche)/.test(a) ? 1 : 0));
  const ready = (async () => { const q = ORDER.flatMap(k => Array.from({ length: BANK[k].n }, (_, i) => [k, i + 1])); await Promise.all(Array.from({ length: 8 }, async () => { for (let j; (j = q.shift());) { await load(...j); if (failed > 11 && !buf.size) q.length = 0; } })); if (failed) console.warn(`[son] ${failed} échantillon(s) absent(s), remplacés par synthèse`); })();
  /** Secours : bruit ou ton bref du même caractère si le fichier manque. */
  function fallback(name) {
    const k = '~' + name; if (buf.has(k)) return buf.get(k); const heavy = /carabine|rail|tir_|explos|cible|lourd|partez|tonnerre|mort/.test(name), tone = /ui_|tic|compte|touche|alerte|radio|verrou|elim/.test(name), L = heavy ? .5 : tone ? .09 : .16, b = ac.createBuffer(1, Math.ceil(L * sr), sr), d = b.getChannelData(0); let lp = 0, ph = 0;
    for (let i = 0; i < d.length; i++) { const t = i / sr; ph += 6.283 * (heavy ? 45 + 150 * Math.exp(-t / .03) : tone ? 1100 : 160) / sr; lp += ((Math.random() * 2 - 1) - lp) * (heavy ? .35 : .5); d[i] = .7 * (lp * (tone ? .1 : 1) * Math.exp(-t / (heavy ? .05 : .025)) + Math.sin(ph) * Math.exp(-t / (heavy ? .12 : .02))); }
    buf.set(k, b); return b;
  }
  function pick(name, force) { const n = BANK[name]?.n ?? 0; if (!n) return fallback(name); let i = force ?? 1 + Math.floor(Math.random() * n); const der = lastVar[name] ??= [0, 0]; if (!force && n > 1) while (i === der[0] || n > 3 && i === der[1]) i = i % n + 1; der[1] = der[0]; der[0] = i; const b = buf.get(name + i); if (!b) load(name, i); return b ?? buf.get(name + 1) ?? fallback(name); }

  // ---------- voix ----------
  const voices = []; let hrtf = 0, losT = 0, rayons = 0, volees = 0; const MAX = () => ({ low: 26, medium: 36 })[ctx.settings?.quality] ?? 46;
  const ear = new Vector3(), fwd = new Vector3(0, 0, -1), upv = new Vector3(0, 1, 0), tmp = new Vector3(), tmp2 = new Vector3(), rayO = new Vector3(), rayHit = { point: new Vector3(), normal: new Vector3(), distance: 0 };
  const seen = pos => { try { return ctx.physics?.los ? ctx.physics.los(ear, pos) !== false : true; } catch { return true; } };
  /** Mur entre l'oreille et un point : 0 libre, .45 contournable (par-dessus ou par le côté), 1 plein. Deux rayons au plus par question, cinq par image ; une réponse sert .3 s à moins de 1,2 m. */
  const murs = Array.from({ length: 16 }, () => ({ x: 0, y: 0, z: 0, t: -9, k: 0 })), hautA = new Vector3(), hautB = new Vector3(); let murI = 0;
  function voile(p) {
    const t = now(); let pr = null; for (const c of murs) { const d = Math.abs(c.x - p.x) + Math.abs(c.y - p.y) + Math.abs(c.z - p.z); if (d < 1.2 && t - c.t < .3) return c.k; if (d < 4 && t - c.t < 1.5) pr = c; }
    if (losT >= 5) return pr?.k ?? 0; losT++; rayons++; let k = 0; if (!seen(p)) { k = 1; if (losT < 5) { losT++; rayons++; const d = Math.min(6, 1.2 + ear.distanceTo(p) * .15); hautA.copy(ear); hautA.y += d * .5; hautB.copy(p); hautB.y += d; try { if (ctx.physics.los(hautA, hautB)) k = .45; } catch { /* plein */ } } }
    const c = murs[murI = (murI + 1) % 16]; c.x = p.x; c.y = p.y; c.z = p.z; c.t = t; c.k = k; return k;
  }
  /** Cosinus entre le regard et un point : 1 devant, -1 dans le dos. */
  const devant = p => { tmp.copy(p).sub(ear); return tmp.dot(fwd) / (tmp.length() + .01); };
  function kill(v, t = .02, wait = 0) { if (v.dead) return; v.dead = true; const at = now() + wait; v.g.gain.cancelScheduledValues(at); v.g.gain.setTargetAtTime(0, at, t / 3); try { v.src.stop(at + t * 2); } catch {} }
  function free(v) { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); if (v.hrtf) hrtf--; v.src.disconnect(); v.g.disconnect(); v.pan?.disconnect(); v.lp?.disconnect(); v.eq?.disconnect(); v.send?.disconnect(); v.echo?.disconnect(); }
  /** Place une source dans le monde ou devant l'oreille ; renvoie la voix, ou null si inaudible. */
  function voice(b, o) {
    const t = o.at, w = o.bus === 'sfx' || o.bus === 'ambiance' || o.bus === 'lieu', src = ac.createBufferSource(), g = gain(o.g), v = { src, g, name: o.name, p: o.p, a: o.a ?? 1, born: t, loop: !!o.loop, dead: false }; src.buffer = b; src.connect(g); src.playbackRate.value = o.rate; if (w && !o.steady) tempo.connect(src.detune);
    let head = g, out = bus[o.bus] ?? bus.sfx;
    if (o.eq) { v.eq = ac.createBiquadFilter(); v.eq.type = 'peaking'; v.eq.frequency.value = 350 * 14 ** Math.random(); v.eq.Q.value = .8; v.eq.gain.value = rnd(-o.eq, o.eq); g.connect(v.eq); head = v.eq; } // timbre d'un coup à l'autre
    if (o.lp) { v.lp = ac.createBiquadFilter(); v.lp.type = 'lowpass'; v.lp.frequency.value = o.lp; v.lp.Q.value = .4; head.connect(v.lp); head = v.lp; }
    if (o.pos) {
      const p = v.pan = ac.createPanner(), lim = ctx.settings?.quality === 'low' ? 3 : 14; v.hrtf = hrtf < lim && o.p >= 1 && o.dist < 60; if (v.hrtf) hrtf++;
      p.panningModel = v.hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = o.ref; p.rolloffFactor = 1.15; p.maxDistance = 1000; setP(p, o.pos); head.connect(p); head = p; if (v.hrtf) { const c = gain(1.25); p.connect(c); head = c; } head.connect(out);
    } else if (o.pan) { const p = v.pan = ac.createStereoPanner(); p.pan.value = o.pan; head.connect(p); p.connect(out); head = p; } else head.connect(out);
    if (o.send > .01 && o.bus !== 'fort' && o.bus !== 'interface') { v.send = gain(o.send, revIn.sfx); head.connect(v.send); if (o.echo && echos.length) { v.echo = gain(o.echo, echoIn); head.connect(v.echo); } }
    if (o.loop) { const L = BANK[o.name]?.loop; src.loop = true; if (L) { src.loopStart = .12; src.loopEnd = .12 + L; } src.start(t, L ? .12 + Math.random() * L : 0); } else src.start(t, Math.max(0, offs.get(b) ?? 0) + (o.offset ?? 0));
    src.onended = () => free(v); voices.push(v); return v;
  }
  const setP = (p, q) => { if (p.positionX) { p.positionX.value = q.x; p.positionY.value = q.y; p.positionZ.value = q.z; } else p.setPosition(q.x, q.y, q.z); };
  const muted = () => ac.state === 'closed' || !offline && ac.state !== 'running';
  /** play(nom, { pos, vol, rate, bus, delay, pan, lp }) */
  function play(name, o = {}) {
    name = ALIAS[name] ?? name; if (name === 'imp_metal' && o.vol >= 2 && o.rate <= .7) { name = 'panneau'; o = { ...o, vol: o.vol * .4, rate: .8 + o.rate * .4 }; } /* tôle frappée fort et grave : le décor vivant fait sonner un grand panneau */ if (muted()) return null; const d = T[name] ? { ...D, ...T[name] } : D, vol = o.vol ?? 1; if (!(vol > .003)) return null;
    let g = dB(d.l - (BANK[name]?.l ?? -10)) * vol, dist = 0, lp = o.lp, send = d.s, delay = o.delay ?? 0, a = 1;
    if (o.pos) {
      dist = ear.distanceTo(o.pos); a = d.ref / (d.ref + 1.15 * Math.max(0, dist - d.ref)); if (a * vol * dB(d.l) < .0009) return null; // inaudible
      if (dist > 12) lp = Math.min(lp ?? 2e4, 19000 * Math.exp(-(dist - 12) / 75) + 500); // absorption de l'air
      if (dist > 25 && d.ref >= 7) delay += Math.min(.4, (dist - 25) / 340); // le son arrive après l'éclair
      if (dist > 2.5 && o.occlude !== false) { const q = voile(o.pos); if (q) { lp = Math.min(lp ?? 2e4, q < .7 ? 3200 : 900); g *= 1 - .4 * q; send *= 1 + .9 * q; } }
      send *= clamp(.6 + dist / 40, .6, 1.8);
    }
    let same = 0, old = null; for (const v of voices) if (v.name === name && !v.dead) { same++; if (!old || v.born < old.born) old = v; } if (same >= d.n && old) kill(old, now() - old.born > .35 ? .14 : .03);
    a *= Math.min(1, vol) * .9; if (voices.length >= MAX()) { let w = null; for (const v of voices) if (!v.loop && !v.dead && (!w || v.p + v.a < w.p + w.a)) w = v; if (!w || w.p + w.a > d.p + a) return null; volees++; kill(w); } // plein : la voix la moins utile cède, la plus lointaine d'abord
    const jeu = o.exact ? 1 : rnd(1 - d.v, 1 + d.v); return voice(pick(name, o.n), { name, a, at: now() + delay, g: g * rnd(1 - d.v, 1 + d.v), rate: (o.rate ?? 1) * jeu, bus: o.bus && bus[o.bus] ? o.bus : d.bus, pos: o.pos, pan: o.pan, ref: o.ref ?? d.ref, dist, lp, send, echo: ECHO[name] ? ECHO[name] * Math.min(1.2, vol) : 0, eq: !o.exact && NUANCE.test(name) && ctx.settings?.quality !== 'low' ? 3.5 : 0, p: d.p, offset: o.offset });
  }
  /** Boucle pilotable : { pos(v), vol(x), rate(r), lp(f), stop(s) }. */
  function loop(name, o = {}) {
    name = ALIAS[name] ?? name; const base = dB((name.startsWith('amb_') ? LOOPS.amb : LOOPS[name] ?? -26) - (BANK[name]?.l ?? -14)); let v = null, vol = o.vol ?? 1, off = false;
    const h = { name, get voice() { return v; }, pos(p) { if (v?.pan && p) setP(v.pan, p); }, vol(x, tau = .1) { vol = x; if (v && !v.dead) v.g.gain.setTargetAtTime(base * x, now(), tau); }, rate(r) { if (v) v.src.playbackRate.setTargetAtTime(r, now(), .08); }, lp(f) { if (v?.lp) v.lp.frequency.setTargetAtTime(f, now(), .12); }, stop(s = .2) { off = true; if (v) kill(v, s); v = null; } };
    const go = b => { if (off) return; v = voice(b, { name, at: now(), g: 0, rate: o.rate ?? 1, bus: o.bus ?? 'sfx', pos: o.pos, ref: o.ref ?? 5, dist: 0, lp: 19000, send: o.send ?? .12, p: 2, loop: true, steady: o.steady }); h.vol(vol, o.fade ?? .15); };
    const b = buf.get(name + 1); if (b) go(b); else load(name, 1).then(() => { const c = buf.get(name + 1); if (c) go(c); }); return h;
  }

  // ---------- musique ----------
  const mus = createMusic(ac, musIn), direct = { state: null, x: null }; let heat = 0;
  mus.onBoom(at => { const b = pick('partez'); voice(b, { name: 'partez', at, g: dB(-13 - BANK.partez.l), rate: .5, bus: 'musique', p: 2, send: 0 }); });
  const music = { state(id) { direct.state = id; mus.state(id); }, intensity(x) { direct.x = x; mus.intensity(x); }, get current() { return mus.name; }, get level() { return mus.level; }, get layers() { return mus.ready; } };

  // ---------- état du monde ----------
  const S = { era: null, phase: 'menu', slide: null, wall: null, rail: null, core: null, sourd: 0, objT: -9, viseT: 0, souffle: 0, sus: 1, ampl: 1, volteV: null, spot: 6, enc: 0, encT: 0, encV: [0, 0, 0, 0, 0], encI: 0, heart: 0, tic: 0, ticN: 0, volte: false, montee: null, cam: null, boum: null, meurt: null, combo: 0, medT: -9, coupN: 0, go: -9, cutT: -9, hurt: 0, lowWall: 20000, enT: 0, spawnT: -9, tail: -9, finale: false, effort: 0, soufT: 0, inspire: false, vise: false, bas: false, foulee: 0, loinT: -9, retard: 0, ecart: 0, gapT: -99, net: null };
  const surf = s => s === 'dirt' && siteDe(ctx.era ?? 'nuit').id === 'desert' ? 'sable' : SURF[s] ?? 'concrete', ambi = createAmbiance({ ac, dehors: bus.ambiance, lieu: bus.lieu, sfx: bus.sfx }); let airP = null;
  const rays = [], timers = []; for (let i = 0; i < 12; i++) rays.push({ on: false, o: new Vector3(), d: new Vector3(), power: 1, max: 160 });
  const later = (s, f) => timers.push({ t: now() + s, f });
  const running = () => S.phase === 'run' || S.phase === 'countdown' || S.phase === 'intro' || S.phase === null;
  const isMe = by => by === undefined || by === null || by === 'player' || by === ctx.player;
  const V = p => p && Number.isFinite(p.x) ? p : null;
  function stopLoops() { for (const k of ['slide', 'wall', 'rail']) { S[k]?.stop(.12); S[k] = null; } monde?.stop(); } let monde = null;
  function duck(node, v, t, back) { const g = node.gain; g.cancelScheduledValues(now()); g.setTargetAtTime(v, now(), .006); g.setTargetAtTime(1, now() + t, back); }
  /** Creuse le monde juste après le claquement du tir (12 ms) pour que la confirmation passe seule. */
  function creuse(v, t) { const g = dip.gain, a = now() + .012; g.cancelScheduledValues(now()); g.setTargetAtTime(v, a, .004); g.setTargetAtTime(1, a + t, .06); }
  /** Coup d'éclat de la musique, un temps durant. */
  function eclat(d = 5) { const g = shelf.gain, t = now(); g.cancelScheduledValues(t); g.setTargetAtTime(6 + d, t, .01); g.setTargetAtTime(6, t + .25, .15); }
  function impact(point, surface = 'concrete', power = .5) { const s = surf(surface); if (!V(point)) return; play('imp_' + (s === 'gravier' ? 'grass' : s), { pos: point, vol: clamp(.55 + power * .5, .3, 1.5), rate: power > 1 ? .8 : 1 }); if ((s === 'metal' || s === 'concrete' || s === 'rock') && Math.random() < (s === 'metal' ? .22 : .1)) play('ricochet', { pos: point }); }
  function queueRay(o, d, power, max) { let r = rays.find(r => !r.on); if (!r || !V(o) || !V(d)) return; r.on = true; r.o.copy(o); r.d.copy(d); r.power = power; r.max = max; }
  /** Balle qui passe près de la tête. */
  function whizz(o, d) { if (!V(o) || !V(d)) return; tmp.copy(ear).sub(o); const k = tmp.dot(d); if (k < 4) return; tmp2.copy(o).addScaledVector(d, k); const m = tmp2.distanceTo(ear); if (m < 3.6) play('sifflement', { pos: tmp2, vol: 1.15 - m * .22, delay: Math.min(.12, k / 700), occlude: false }); }

  // Armes du joueur et des autres
  function shot(e) {
    const w = String(e.weapon ?? 'carabine'), me = isMe(e.by), pos = me ? null : V(e.pos);
    if (w === 'lame') return play('lame', { pos }); if (w === 'grenade') return;
    const name = w === 'pistolet' ? 'pistolet' : w === 'rail' ? 'rail' : 'carabine', open = 1 - S.enc; echo();
    if (me) {
      heat = Math.min(1, heat + (name === 'pistolet' ? .04 : .07)); play(name, { pan: rnd(-.05, .05) });
      const gap = now() - S.tail; S.tail = now(); S.coupN = gap > .22 ? 0 : S.coupN + 1;
      if (name !== 'rail') { // premier coup : tout le poids ; en rafale les queues s'allègent, rien ne bave
        const k = (S.coupN ? .6 : 1) * (name === 'pistolet' ? .4 : 1); if (S.coupN < 2) play('carabine_coup', { vol: (S.coupN ? .5 : 1) * (name === 'pistolet' ? .5 : 1), rate: name === 'pistolet' ? 1.25 : 1 });
        if (S.coupN % 2 === 0) { if (open > .15) play('carabine_queue', { vol: k * open * QUEUE[0], rate: QUEUE[1], delay: .012 }); if (open < .85) play('couloir_queue', { vol: k * (1 - open), delay: .006 }); }
        duck(duckM, .62, .06, .16);
      }
      const arme = ctx.player?.weaponSystem?.current, reste = arme?.ammo, plein = arme?.mag ?? 0, seuil = plein >= 20 ? 5 : 3;
      if (reste === 0 && plein > 1) play('derniere', { delay: .035 }); else if (reste > 0 && reste <= seuil && plein > seuil) play('bas_chargeur', { delay: .03, vol: 1.1 - .1 * reste, rate: 1 + .06 * (seuil - reste) });
      if (name === 'rail') { play('rail_queue', { vol: .4 + .6 * open, delay: .02 }); play('rail_recharge', { delay: .34 }); duck(duckM, .25, .22, .5); duck(duckA, .3, .2, .5); }
      if (name !== 'rail') play('douille', { delay: rnd(.3, .42), pan: rnd(.25, .6), rate: name === 'pistolet' ? 1.15 : 1, lp: MOU.has(S.ground) ? 1500 : undefined, vol: MOU.has(S.ground) ? .35 : S.ground === 'water' ? 0 : S.ground === 'metal' ? 1.25 : 1 });
    } else if (pos) { play(name, { pos, vol: 1 }); if (name === 'rail') play('rail_queue', { pos, vol: .8 }); if (typeof e.by === 'object' ? e.by?.kind === 'ghost' : e.by === 'ghost') play('imp_fantome', { pos, vol: .5, rate: 1.3 }); whizz(pos, e.dir); }
    queueRay(e.pos, e.dir, name === 'rail' ? 1.6 : .5, name === 'rail' ? 400 : 160);
  }
  const SEQ = { carabine: { out: 'charg_sort', in: 'charg_entre', bolt: 'culasse' }, pistolet: { out: 'pist_sort', in: 'pist_entre', bolt: 'pist_culasse' }, rail: { out: 'rail_sort', in: 'rail_entre', bolt: 'culasse' } };
  const PV = { target: 100, guard: 90, drone: 60, turret: 140, ghost: 70, remote: 100 }; // la touche monte quand il reste peu de vie
  const off = [], on = (n, f) => off.push(ev.on(n, e => { try { f(e ?? {}); } catch (x) { if (!on[n]) { on[n] = 1; console.warn('[son]', n, x?.message); } } }));
  on('shot', shot);
  on('reload', e => { const s = SEQ[e.weapon] ?? SEQ.carabine; if (e.phase === 'start') play('viseur', { vol: 1.5 }); else if (s[e.phase]) play(s[e.phase]); else if (e.phase === 'end') play('viseur', { vol: 1.2 }); });
  on('weapon', e => play(e.id === 'lame' ? 'lame_sortie' : 'arme_sortie', { rate: e.id === 'pistolet' ? 1.2 : e.id === 'rail' ? .85 : 1 }));
  on('dry', e => play(e.weapon === 'grappin' ? 'grappin_rate' : 'vide'));
  on('slash', e => { play('lame'); if (e.hit) play('lame_chair', { delay: .02 }); else if (e.wall) play('lame_dur'); });
  on('impact', e => { for (const r of rays) r.on = false; impact(e.point, e.surface, e.power); });
  on('hit', e => {
    const a = e.actor ?? {}, me = isMe(e.by), pos = V(e.point) ?? V(a.pos); if (me) { for (const r of rays) r.on = false; if (e.part === 'head') play('touche_tete', { delay: .012 }); else if (!e.lethal) { const m = PV[a.kind] ?? 100; play('touche', { delay: .014, rate: (e.part === 'limb' ? .88 : 1) * (1 + .3 * clamp(1 - (a.hp ?? m) / m)) }); } if (!e.lethal) creuse(.66, .05); }
    if (pos && e.weapon !== 'lame') play(a.kind === 'ghost' ? 'imp_fantome' : a.kind === 'drone' || a.kind === 'turret' ? 'imp_metal' : 'imp_chair', { pos, vol: me ? 1.1 : .8 });
  });
  on('kill', e => { const a = e.actor ?? {}, pos = V(a.pos); if (isMe(e.by)) { play('elimination', { delay: .012 }); creuse(.38, .12); eclat(); } if (a.kind === 'target') return; if (isMe(e.by)) heat = Math.min(1, heat + .25); if (a.kind === 'drone' || a.kind === 'turret') play('machine_mort', { pos, rate: a.kind === 'drone' ? 1.2 : .9 }); else if (a.kind === 'guard' || a.kind === 'remote') play('garde_mort', { pos }); });
  on('ghostKilled', e => { play('fantome_mort', { pos: V(e.ghost?.pos), vol: isMe(e.by) ? 1.1 : .8 }); });
  on('targetKilled', e => mort(isMe(e.by), V(e.actor?.pos)));
  on('ghostKilledTarget', e => mort(false, V(ctx.actors?.target?.pos)));
  /** Silence net, coup sourd, souffle à l'envers. Si la caméra de la balle tourne, le coup attend son impact. */
  function mort(me) {
    if (now() - S.cutT < 1.5) return; S.cutT = now(); stopLoops(); mus.cut(3.4); for (const v of [...voices]) if (!v.loop) kill(v, .02, v.name === 'elimination' || v.name === 'touche_tete' ? .3 : .07); // le coup fatal claque, puis plus rien
    S.tic = 0; S.montee = null; S.boum = { me };
    const g = duckW.gain, t = now(); g.cancelScheduledValues(t); g.setTargetAtTime(0, t + .07, .012); g.setValueAtTime(0, t + .16); g.setTargetAtTime(1, t + 3.2, .5);
    if (S.cam) S.cam.fatal = true; else S.meurt = play('cible_mort', { delay: .16, rate: me ? 1 : .8, vol: me ? 1 : .8 });
  }
  function boum() {
    const c = S.cam; if (!c || c.fait) return; c.fait = true; if (c.voix) kill(c.voix, .012); const g = duckW.gain, t = now(); g.cancelScheduledValues(t);
    if (c.fatal) { g.setTargetAtTime(0, t, .01); g.setTargetAtTime(1, t + 3, .5); mus.cut(3.2); } else g.setTargetAtTime(1, t + .1, .3);
    play('cible_mort', { rate: S.boum?.me === false ? .8 : 1 });
  }
  on('killcam', e => { // { on, impact? : secondes avant l'arrivée de la caméra sur la cible }
    if (e.on === false) { boum(); S.cam = null; return; } if (S.cam) return;
    const frais = now() - S.cutT < .6; if (frais && S.meurt) kill(S.meurt, .01); // le coup sourd prévu par mort() est rejoué à l'impact
    const c = S.cam = { t: now(), fatal: frais, fait: false, voix: null }, d = V(ctx.actors?.target?.pos) ? ear.distanceTo(ctx.actors.target.pos) : 30, coup = clamp(e.impact ?? (d < 7 ? .3 : .28 + Math.min(.5, .22 + d * .004)), .2, 1.2); // la caméra part à 0,28 s et vole vers la cible : le boum tombe à son arrivée
    c.voix = play('cam_aspire', { offset: 1.25 - coup }); duckW.gain.cancelScheduledValues(now()); duckW.gain.setTargetAtTime(.45, now(), .05);
    later(coup, () => { if (S.cam === c) boum(); }); later(7, () => { if (S.cam === c) S.cam = null; });
  });
  // Style : la série grimpe dans la gamme du morceau, la note reste juste quelle que soit l'époque
  const ton = (d = 0) => 2 ** ((mus.root + d) / 12);
  on('combo', e => {
    const n = Math.max(1, e.n | 0), d = mus.step(n), haut = mus.root + d > 9; S.combo = Math.min(1, n / 9); heat = Math.max(heat, .15 + .7 * S.combo);
    play(haut ? 'combo_haut' : 'combo_bas', { delay: .05, rate: ton(d - (haut ? 12 : 0)), vol: .75 + .35 * S.combo }); if (n > 4) play(haut ? 'combo_haut' : 'combo_bas', { delay: .05 + mus.beat / 4, rate: ton(mus.step(n + 1) - (haut ? 12 : 0)), vol: .35 + .3 * S.combo });
  });
  on('comboEnd', e => { S.combo = 0; if (e.total > 0) play('combo_fin', { rate: ton(), vol: clamp(.6 + e.total / 2500, .6, 1.1) }); });
  on('medal', () => { const at = Math.max(now() + .16, S.medT + .24); S.medT = at; play('medaille', { delay: at - now(), rate: ton() }); });
  on('record', () => { play('record', { rate: ton(), delay: .05 }); duck(duckM, .3, 1.5, .5); duck(duckA, .4, 1.5, .5); });
  on('unlock', () => { play('deblocage', { rate: ton(), delay: Math.max(.05, S.medT + .5 - now()) }); duck(duckM, .5, .8, .4); });
  on('enemyShot', e => { echo(); const k = e.actor?.kind, pos = V(e.pos) ?? V(e.actor?.pos); heat = Math.min(1, heat + .05); if (k === 'ghost' || k === 'remote') { play('carabine', { pos, rate: k === 'ghost' ? .92 : 1 }); if (k === 'ghost') play('imp_fantome', { pos, vol: .5, rate: 1.3 }); } else play(k === 'drone' ? 'tir_drone' : k === 'turret' ? 'tir_tourelle' : 'tir_garde', { pos }); whizz(pos, e.dir); if (V(e.dir)) queueRay(pos, e.dir, .4, 90); if (pos && k !== 'drone' && now() - S.loinT > .5 && ear.distanceTo(pos) > 28) { S.loinT = now(); play('carabine_queue', { pos, vol: .7 * (1 - .6 * S.enc) * QUEUE[0], rate: QUEUE[1] * .9, delay: .03 }); } }); // de loin, on entend d'abord la vallée
  on('guardAlert', e => { const k = e.actor?.kind; heat = Math.min(1, heat + .35); play(k === 'drone' ? 'drone_alerte' : k === 'turret' ? 'tourelle_verrou' : 'alerte', { pos: V(e.actor?.pos) }); });
  on('playerHurt', e => { const n = e.n ?? 10; heat = Math.min(1, heat + .2); S.hurt = Math.min(1, S.hurt + n / 45); let pan = 0; if (V(e.from) && ctx.player) { tmp.copy(e.from).sub(ear); const r = tmp2.crossVectors(fwd, upv); pan = clamp(tmp.dot(r) / (tmp.length() + .1), -1, 1) * .5; } play('blessure', { vol: clamp(.5 + n / 40, .5, 1.3), pan }); });
  on('playerDead', () => { stopLoops(); play('mort_joueur'); mus.cut(2.1); });
  on('footstep', e => {
    const me = isMe(e.by), v = e.speed ?? 6, s = surf(e.surface); if (me) S.ground = s; const pos = V(e.pos), moi = ctx.player;
    if (me) { // accroupi : la semelle se pose ; en marche : talon ; en course : talon, pointe, et le harnais une foulée sur deux
      const bas = !!moi?.crouched, court = v > 7.5, n = ++S.foulee, pan = S.foot = -(S.foot ?? .12), pied = n & 1 ? 1.03 : .97; play('pas_' + s, { vol: clamp(.35 + v / 13, .3, 1.35) * (bas ? .38 : 1), rate: pied * (bas ? .9 : court ? 1.05 : 1), pan, lp: bas ? 2400 : undefined });
      if (court && ctx.settings?.quality !== 'low') play('pas_' + s, { vol: .34 * clamp(v / 10), rate: 1.28, pan, delay: rnd(.045, .065), lp: 5200 }); // la pointe suit le talon
      if (court ? n & 1 : n % 3 === 0) play('equip', { vol: bas ? .35 : court ? .95 : .55, pan: -pan }); if (court && !(n & 1)) play('pas_tissu', { vol: .8 });
      if (S.mouille && S.enc < .45 && !['snow', 'water', 'grass', 'sable'].includes(s) && Math.random() < .8) play('flaque', { vol: S.mouille * rnd(.35, 1) * (bas ? .5 : 1), pan });
    } else if (pos) { const d = ear.distanceTo(pos), g = e.by?.kind === 'guard'; if (d >= 26) return; const vol = clamp(.35 + v / 13, .3, 1.35); play('pas_' + s, { pos, vol: vol * (g ? 2 : 1.5), rate: g ? e.by.variant === 'lourd' ? .74 : .88 : 1, lp: e.by?.kind === 'ghost' ? 2600 : undefined }); if (g && d < 14) play('equip', { pos, vol: 2.2, rate: e.by.variant === 'lourd' ? .8 : .95, delay: .03 }); }
  });
  on('jump', e => { S.effort = Math.min(1, S.effort + .05); play('equip', { vol: .9 }); if (e.wall) play('saut_mur'); else if (e.double) play('saut_double'); else play('saut'); });
  on('land', e => { const p = e.power ?? .3, s = surf(e.surface); play('pas_' + s, { vol: 1 + p, rate: .85 }); if (p > .5) play('atterrit_lourd', { vol: .5 + p * .6 }); else if (p > .08) play('atterrit', { vol: .5 + p }); if (p > .08) play('equip', { vol: .8 + p, delay: .04 }); if (S.mouille && S.enc < .45 && s !== 'snow' && s !== 'sable') play('flaque', { vol: 1 + p }); if (p > .5) { S.effort = Math.min(1, S.effort + .2); if (MOU.has(s) || s === 'rock') play('retombee', { vol: .35 * p, rate: 1.3, delay: .05 }); } });
  on('dash', () => { S.effort = Math.min(1, S.effort + .12); play('dash'); play('equip', { vol: 1.2, delay: .05 }); }); on('mantle', () => { S.effort = Math.min(1, S.effort + .1); play('mantle'); play('equip', { vol: 1.1, delay: .18 }); });
  on('slide', e => { S.slide?.stop(.15); S.slide = null; if (e.on) { play('glisse_debut'); S.slide = loop('boucle_glisse', { fade: .05 }); } });
  on('wallrun', e => { S.wall?.stop(.12); S.wall = null; if (e.on) { play('saut_mur', { vol: .6 }); S.wall = loop('boucle_mur', { fade: .06 }); } });
  monde = createMonde({ ctx, on, play, loop, kill, later, now, ear, S, mus, ton, V, isMe, voile, devant, air: ambi, duckMusique: (v, t, r) => duck(duckM, v, t, r) });
  on('grenade', () => play('lame', { rate: .75, vol: .6 })); on('grenadeBounce', e => play('imp_metal', { pos: V(e.pos), rate: 1.8, vol: .5 }));
  on('stasis', e => { const pos = V(e.point)?.clone?.() ?? null; play('stase', { pos }); const h = loop('boucle_stase', { pos, ref: 8, vol: 3 }); later(2.7, () => h.stop(.6)); });
  on('explosion', e => { // le choc, puis ce qui retombe ; tout près, l'ouïe se ferme et siffle
    const pos = V(e.point); echo(); play('explosion', { pos, rate: clamp(1.15 - (e.radius ?? 5) * .03, .7, 1.1) }); const d = pos ? ear.distanceTo(pos) : 9, r = e.radius ?? 5, moi = ss(r + 11, r * .7, d), pr = ss(90, 12, d); duck(duckM, 1 - .65 * pr, .25, .5); if (moi > .1) duck(duckA, 1 - .75 * moi, .5, .8); if (!pos) return;
    if (d < 75) for (let i = 0; i < (d < 35 ? 2 : 1); i++) { tmp.set(pos.x + rnd(-r, r) * .8, pos.y, pos.z + rnd(-r, r) * .8); play('retombee', { pos: tmp, delay: .28 + i * rnd(.3, .6), vol: 1 - i * .35 }); }
    if (moi > .15) { S.sourd = Math.max(S.sourd, 1.35 * moi); if (S.phase === 'run') siffle(moi); }
  });
  /** Oreilles qui sifflent : deux notes très hautes, faibles, qui s'éteignent en trois secondes. */
  function siffle(k) { if (now() - (S.siffT ?? -9) < 1.5) return; S.siffT = now(); const t = now(), g = gain(0, user.sfx); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.014 * k, t + .12); g.gain.setTargetAtTime(0, t + .5, .8 * k + .2); [4870, 5390].forEach((f, i) => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(i ? gain(.45, g) : g); o.start(t); o.stop(t + 5); if (!i) o.onended = () => g.disconnect(); }); }
  on('pickup', () => play('ramasse')); on('heal', () => play('soin'));
  on('radio', e => { play('radio_debut'); if (e.ms > 400) later(e.ms / 1000, () => play('radio_fin')); });
  on('ui', e => play({ hover: 'ui_survol', click: 'ui_clic', back: 'ui_retour', open: 'ui_ouvre' }[e.action] ?? 'ui_clic'));
  on('lightning', e => { const d = Math.max(0, e.delay ?? 2), near = d < 1.6; play(near ? 'tonnerre_pres' : 'tonnerre_loin', { delay: d, pan: rnd(-.6, .6), vol: near ? 1.1 - d * .25 : clamp(1.5 - d * .12, .5, 1.3), rate: near ? 1 : clamp(1.1 - d * .03, .75, 1.1) }); });
  on('era', e => setEra(e.id)); on('settings', applySettings);
  on('countdown', e => { if (e.n > 0) play('compte', { rate: 1 }); else go(); });
  // Finale : approche, masque (silence habité), miroir (le thème à l'envers, entier)
  on('finaleApproach', e => { S.fin = .55; play('cible_approche', { pos: V(e.actor?.pos) }); });
  on('finaleUnmask', e => { const s = e.seconds ?? 4.3, pos = V(e.actor?.pos); mus.cut(s); S.fin = 1; S.br = 9; play('cible_approche', { pos, delay: .3 }); play('pas_tissu', { pos, delay: 1.2, vol: 4 }); play('fantome_expire', { pos, delay: 1.9 }); play('coeur', { delay: 2.7 }); play('coeur', { delay: 3.6 }); });
  function go() { if (now() - S.go < 1.2) return; S.go = now(); play('partez'); }
  on('phase', e => {
    const p = e.phase, prev = e.prev ?? S.phase; S.phase = p; const pausing = p === 'paused' || prev === 'paused' && p === 'run';
    if (pausing) { if (p === 'paused') { S.slide?.vol(0); S.wall?.vol(0); } else { S.slide?.vol(1); S.wall?.vol(1); } return; }
    direct.state = direct.x = null; S.volte = false; if (p === 'countdown' || p === 'intro' || p === 'menu') { monde.reset(); S.effort = S.sourd = S.ecart = S.retard = 0; S.gapT = -99; } if (p !== 'won') S.fin = 0; S.tic = 0; S.combo = 0; if (p !== 'run') { stopLoops(); if (S.montee) kill(S.montee, .1); S.montee = null; } if (S.cam && ['countdown', 'intro', 'menu'].includes(p)) { S.cam.fait = true; S.cam = null; duckW.gain.cancelScheduledValues(now()); duckW.gain.setTargetAtTime(1, now(), .1); }
    if ((p === 'intro' || p === 'countdown') && ['won', 'lost', 'dead', 'run', 'paused'].includes(prev)) { play('rembobinage'); play('insertion', { delay: 2.15 }); S.spawnT = now(); heat = 0; mus.uncut(); }
    else if ((p === 'countdown' || p === 'intro') && now() - S.spawnT > 6) { play('insertion'); S.spawnT = now(); heat = 0; }
    if (p === 'run' && prev === 'countdown') go(); if (p === 'menu') { heat = 0; mus.uncut(); } conduct();
  });

  /** Le salon : arrivée, départ, dernier délai, ligne franchie par un ami, podium. */
  function salon(net) {
    S.net = net; const n = (nom, l, o = {}) => off.push(net.on(nom, e => { try { l.forEach(([d, t, v = 1]) => play('objectif', { rate: ton(d), delay: t, vol: v * (o.vol ?? .8), lp: o.lp, exact: true })); o.f?.(e ?? {}); } catch { /* muet */ } }) ?? (() => {}));
    n('join', [[0, 0], [7, .1]]); n('left', [[7, 0], [0, .12]], { lp: 1500 }); n('deadline', [[0, 0], [0, .18], [0, .36]]); n('finish', [[7, 0, .7], [12, .09]]); n('rejected', [[3, 0], [0, .16], [-5, .34]], { lp: 1500 }); n('desync', [], { f: () => play('gresille', { vol: .7 }) }); n('podium', [], { f: () => play('record', { rate: ton(), vol: .8 }) });
  }
  // Évènements restés muets jusqu'ici
  on('targetShield', e => { const pos = V(e.actor?.pos); play('imp_fantome', { pos, vol: 1.5, rate: .62 }); play('stase', { pos, vol: .55, rate: 1.5 }); });
  on('traceRatee', e => play('passe', { pos: V(e.victim?.actor?.pos) ?? undefined, rate: .6, vol: .9 }));
  on('finaleMirror', () => { play('passe', { rate: .5, vol: .8 }); play('anomalie', { rate: .6, vol: .45, delay: .15 }); });
  on('vehicleSmoke', e => play('vapeur', { pos: V(e.vehicle?.c) ?? V(e.vehicle?.pos) })); const enFeu = new WeakMap(); on('vehicleFire', e => { const v = e.vehicle; if (!v || now() - (enFeu.get(v) ?? -99) < 8) return; enFeu.set(v, now()); play('vapeur', { pos: V(v.c) ?? V(v.pos), rate: .5, vol: 1.6 }); });
  on('vehicleCrush', e => { const moi = e.actor === 'player', pos = moi ? null : V(e.actor?.pos), k = clamp((e.speed ?? 8) / 12, .5, 1.4); play('corps', { pos, vol: 1.5 * k, rate: .8 }); play('atterrit_lourd', { pos, vol: k, rate: .85 }); play('equip', { pos, vol: 2, delay: .08 }); });
  on('split', e => { if (Number.isFinite(e.gap)) { S.ecart = clamp(e.gap / 2.5, -1, 1); S.gapT = now(); } });

  /** Choisit l'état musical et l'intensité, sauf si le jeu les impose (jusqu'au prochain changement de phase). */
  function conduct() {
    const g = ctx.game?.state, p = S.phase, fin = ctx.actors?.finale === true || g && g.mode === 'career' && g.finale === true; let st, x = 0; S.finale = !!fin && p !== 'menu';
    if (p === 'menu' || !p && !ctx.player?.enabled) st = 'menu'; else if (p === 'won') st = 'win'; else if (p === 'lost' || p === 'dead') st = 'lose';
    else if (p === 'intro' || p === 'countdown') { st = fin ? 'finale' : 'stealth'; x = .25; }
    else { // combat : heat ; poursuite : cible proche et course ; dernières secondes avant le fantôme : « urgence »
      const rem = g?.timeToBeat ? g.timeToBeat - (ctx.clock?.t ?? 0) : null, press = rem === null ? 0 : ss(45, 6, rem), sp = clamp((ctx.player?.speed ?? 0) / 10), cib = ctx.actors?.target, chasse = cib?.alive && V(cib.pos) ? ss(55, 12, ear.distanceTo(cib.pos)) * (.4 + .6 * sp) : 0;
      S.retard += ((now() - S.gapT < 6 ? clamp(Math.max(S.ecart, monde.duel()), -1, 1) : monde.duel()) - S.retard) * .08; /* le fantôme devant toi serre la musique, derrière il la desserre */
      x = clamp(Math.max(heat, press, S.combo) * .75 + sp * .16 + chasse * .3 + (rem === null ? .05 : .15) + (S.retard > 0 ? .3 : .1) * S.retard);
      st = fin ? 'finale' : rem !== null && rem > 0 && rem < 12 ? 'urgence' : heat > (mus.name === 'danger' ? .22 : .5) ? 'danger' : rem === null && heat < .12 && chasse < .35 ? 'stealth' : 'race'; if (st === 'urgence') x = ss(14, 3, rem);
    }
    // La course garde de la réserve : seules les dernières secondes ont droit au plein volume
    const ampl = st === 'race' ? .66 : st === 'danger' ? .84 : st === 'urgence' ? .76 + .3 * x : .92; if (Math.abs(ampl - S.ampl) > .015) { S.ampl = ampl; amplG.gain.setTargetAtTime(ampl, now(), .25); }
    if (direct.state === null) mus.state(st); mus.intensity(Math.max(x, direct.x ?? 0, S.finale ? S.fin ?? 0 : 0));
  }


  let QUEUE = [1, 1]; const VENTS = new Set(['nuit', 'averse', 'crepuscule', 'zenith', 'neige', 'aube', 'soir', 'sables', 'tempete']);
  function setEra(id) {
    if (!VENTS.has(id)) id = 'nuit'; if (S.era === id) return; S.era = id; airP = ambi.era(id); const site = siteDe(id).id; S.mouille = id === 'averse' ? 1 : id === 'nuit' ? .75 : 0; QUEUE = site === 'ville' ? [.6, 1.12] : site === 'desert' ? [.85, .84] : [1, 1]; salle(0, site === 'ville' ? 'rue' : site === 'desert' ? 'oued' : 'cirque'); if (opt.musique !== false) mus.setEra(id); monde.era();
    S.core?.stop(1); tmp.set(0, 30, 0); S.core = loop('boucle_noyau', { pos: tmp, ref: 16, bus: 'ambiance', vol: siteDe(ctx.era ?? id).id !== 'institut' ? 0 : id === 'aube' ? 1 : id === 'neige' ? .9 : .65, rate: id === 'nuit' ? .84 : 1, send: .1, steady: true });
  }
  function applySettings() { const s = ctx.settings ?? {}, sq = x => { x = clamp(+x || 0); return x * x; }, t = now(); master.gain.setTargetAtTime(sq(s.volMaster ?? .8) * 1.25, t, .03); user.sfx.gain.setTargetAtTime(sq(s.volSfx ?? 1), t, .03); user.musique.gain.setTargetAtTime(sq(s.volMusic ?? .7) * 1.6, t, .03); }

  /** Silence avant la mise à mort. Tu tiens la cible dans ta mire : la musique et le vent se retirent, il reste ton cœur (3 s au plus). Un fantôme va tirer : tout s'arrête une demi-seconde avant. */
  function suspens(live) {
    const pl = ctx.player, c = ctx.actors?.target, rem = ctx.game?.state?.timeToBeat ? ctx.game.state.timeToBeat - (ctx.clock?.t ?? 0) : 99; let g = 1; S.vide = live && rem < .5 && rem > -.4 && c?.alive !== false && !S.finale;
    if (S.vide) { g = 0; if (S.volteV) { kill(S.volteV, .03); S.volteV = null; } } else if (live && c?.alive && V(c.pos) && pl?.alive !== false && !S.finale && !S.cam) {
      const vise = pl?.aiming === true || pl?.aiming > .5; let dans = false; if (vise) { tmp.copy(V(c.chestPos) ?? c.pos).sub(ear); const l = tmp.length(), cs = tmp.dot(fwd) / (l + .001); if (l > 6 && cs > 0 && l * Math.sqrt(Math.max(0, 1 - cs * cs)) < .9) dans = voile(V(c.chestPos) ?? c.pos) < .2; }
      S.viseT = dans ? S.viseT + .1 : 0; if (S.viseT > .2 && S.viseT < 3.2) { g = .2; if (S.viseT - S.souffle > .75 || S.viseT < S.souffle) { S.souffle = S.viseT; if (hpHaut()) play('coeur', { vol: .6 }); } } else if (!dans) S.souffle = 0;
    }
    if (Math.abs(g - S.sus) > .01) { const t = now(), tau = g < S.sus ? g ? .12 : .02 : .22; S.sus = g; susM.gain.setTargetAtTime(g, t, tau); susA.gain.setTargetAtTime(g ? .35 + .65 * g : .02, t, tau); }
  }
  const hpHaut = () => (ctx.player?.health ?? 100) >= 35; // sous 35 PV le cœur bat déjà

  /** Tissu, souffle : l'arme monte à l'œil, les genoux plient, la course essouffle, le danger aussi. */
  function corps(dt, pl, hp, sp, focus) {
    const vise = pl.aiming === true, bas = !!pl.crouched; if (vise !== S.vise) { S.vise = vise; if (pl.weapon !== 'lame') { play('viseur', { vol: vise ? 1.7 : 1.1, rate: vise ? 1 : .88 }); play('equip', { vol: .6, rate: 1.1 }); } } if (bas !== S.bas) { S.bas = bas; play('equip', { vol: .8, rate: bas ? .9 : 1.05 }); play('pas_tissu', { vol: .9 }); }
    if (ctx.vehicles?.current) { S.effort = Math.max(0, S.effort - dt * .1); return; } S.effort = clamp(S.effort + dt * (sp > 8 ? .055 : sp > 5.5 ? -.03 : -.11)); const k = Math.max(ss(.45, 1, S.effort), hp < 45 ? ss(45, 10, hp) : 0, focus > .5 ? .25 : 0);
    if (k < .08) { S.inspire = true; S.soufT = .2; return; } if ((S.soufT -= dt) > 0) return; S.soufT = S.inspire ? lerp(.95, .48, k) : lerp(1.5, .5, k); play(S.inspire ? 'respire_in' : 'respire_out', { vol: (.35 + .85 * k) * (vise ? .5 : 1), rate: .92 + .22 * k, lp: 5200 }); S.inspire = !S.inspire;
  }

  const L = ac.listener, UP5 = [[0, 1, 0], [.86, .5, 0], [-.86, .5, 0], [0, .5, .86], [0, .5, -.86]];
  function update(dtIn) {
    const t = now(), dt = ctx.clock?.realDt ?? dtIn ?? .016, pl = ctx.player, cam = ctx.camera; losT = 0;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= t) { const f = timers[i].f; timers.splice(i, 1); f(); }
    // Oreille
    if (cam) { cam.getWorldPosition(ear); cam.getWorldDirection(fwd); upv.set(0, 1, 0).applyQuaternion(cam.quaternion); } if (L.positionX) { L.positionX.value = ear.x; L.positionY.value = ear.y; L.positionZ.value = ear.z; L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z; L.upX.value = upv.x; L.upY.value = upv.y; L.upZ.value = upv.z; } else { L.setPosition(ear.x, ear.y, ear.z); L.setOrientation(fwd.x, fwd.y, fwd.z, upv.x, upv.y, upv.z); }
    if (muted()) return;
    const paused = S.phase === 'paused', live = S.phase === 'run', scale = paused ? 1 : ctx.clock?.scale ?? 1, focus = live ? clamp(+(pl?.focusActive ?? 0)) : 0, hp = pl?.health ?? 100, sp = pl?.speed ?? pl?.vel?.length?.() ?? 0;
    // Temps ralenti : tout descend et s'étouffe ; l'arrêt sur impact écrase la hauteur
    const slow = 1 - clamp(scale), cents = -1200 * (scale < .06 ? 1.6 : 1.35 * slow ** 1.4); if (Math.abs(cents - S.cents) > 4 || S.cents === undefined) { tempo.offset.setTargetAtTime(cents, t, cents < (S.cents ?? 0) ? .012 : .07); S.cents = cents; }
    S.hurt = Math.max(0, S.hurt - dt * .9); S.sourd = Math.max(0, S.sourd - dt * .42); let f = 20000 * Math.exp(-2.9 * slow - 1.6 * focus - 2.2 * S.hurt - 2.9 * Math.min(1, S.sourd) - (hp < 35 && live ? 1.1 * (1 - hp / 35) : 0)); if (S.cam && !S.cam.fait) f = Math.min(f, 650); if (paused) f = 420; f = clamp(f, 260, 20000); if (Math.abs(f - S.f) > f * .02 || !S.f) { S.f = f; world.frequency.setTargetAtTime(f, t, .03); }
    const mf = paused ? 650 : clamp(20000 * Math.exp(-2.6 * slow - 1.2 * focus - 1.2 * S.hurt - 2 * Math.min(1, S.sourd)), 500, 20000); if (Math.abs(mf - S.mf) > mf * .02 || !S.mf) { S.mf = mf; musLp.frequency.setTargetAtTime(mf, t, .05); }
    if (paused !== S.wasPaused) { S.wasPaused = paused; bus.sfx.gain.setTargetAtTime(paused ? .3 : 1, t, .08); }
    // Impacts au décor (deux rayons par image au plus)
    let n = 2; for (const r of rays) if (r.on && n-- > 0) { r.on = false; if (ctx.physics?.raycast) { const h = ctx.physics.raycast(r.o, r.d, r.max, rayHit); if (h) impact(h.point, h.surface, r.power); } }
    // Volume du lieu : cinq rayons, un tous les 80 ms
    if ((S.encT -= dt) < 0 && ctx.physics?.raycast && live) { S.encT = .08; const i = S.encI = (S.encI + 1) % 5; tmp.set(...UP5[i]); const h = ctx.physics.raycast(ear, tmp, 18, rayHit); S.encV[i] = h ? 1 - h.distance / 24 : 0; if (!i) S.plafond = h ? h.distance : 99; if (echos.length && i) { const m = echos[S.encE = ((S.encE ?? 0) + 1) % 4]; tmp.set(m.a[0], 0, m.a[1]); const q = ctx.physics.raycast(ear, tmp, 160, rayHit); m.d = q ? q.distance : 0; } }
    const e = S.encV[0] * .5 + (S.encV[1] + S.encV[2] + S.encV[3] + S.encV[4]) * .16; S.enc += (clamp(e) - S.enc) * Math.min(1, dt * 4.5);
    if (Math.abs(S.enc - (S.encA ?? -1)) > .03) { S.encA = S.enc; wetA.gain.setTargetAtTime(.34 * (1 - S.enc * .85), t, .2); wetB.gain.setTargetAtTime(.62 * S.enc, t, .2); ambLp.frequency.setTargetAtTime(20000 * Math.exp(-2.9 * S.enc), t, .25); bus.ambiance.gain.setTargetAtTime(1 - .5 * S.enc, t, .25); }
    if (S.enc > .3 && live) salle(1, monde.zone === 'beton' && siteDe(S.era ?? 'nuit').id === 'ville' ? 'metro' : monde.zone === 'hangar' || S.plafond > 6.5 && S.plafond < 30 ? 'halle' : 'couloir');
    // Vent de vitesse, glissade, mur
    if (live && pl?.alive !== false) { const v = Math.hypot(pl?.vel?.x ?? 0, pl?.vel?.y ?? 0, pl?.vel?.z ?? 0); ambi.vitesse(ss(8, 28, v), S.enc); S.slide?.rate(.7 + sp / 22); S.slide?.vol(ss(1, 9, sp)); S.wall?.rate(.75 + sp / 25); corps(dt, pl, hp, sp, focus); } else ambi.vitesse(0);
    ambi.update(dt, S.enc, -fwd.z, fwd.x);
    // Rail armé : la bobine chante en visée
    const charged = live && String(pl?.weapon ?? '') === 'rail' && (typeof pl?.aiming === 'number' ? pl.aiming > .5 : !!pl?.aiming); if (charged && !S.rail) { S.rail = loop('boucle_rail', { fade: .25, send: 0 }); play('rail_charge', { vol: .6, rate: 1.7 }); } else if (!charged && S.rail) { S.rail.stop(.15); S.rail = null; }
    if ((S.enT -= dt) < 0) {
      S.enT = .1; suspens(live);
      conduct();
      if (S.finale && live) { const q = ctx.actors?.target; if (q?.alive && V(q.pos) && ear.distanceTo(q.pos) < 14 && (S.br = (S.br ?? 0) - .1) < 0) { S.br = 3.4; play('cible_approche', { pos: q.pos }); } }
    }
    heat = Math.max(0, heat - dt * .1); if (!S.net && ctx.net?.on) salon(ctx.net);
    // Cœur sous 35 PV
    if (live && hp > 0 && hp < 35 && pl?.alive !== false) { if ((S.heart -= dt) < 0) { const k = 1 - hp / 35; S.heart = lerp(.92, .5, k); play('coeur', { vol: .55 + .55 * k, rate: 1 + .12 * k }); } } else S.heart = 0;
    // Le meilleur fantôme va gagner : l'horloge s'emballe
    const ttb = ctx.game?.state?.timeToBeat, rem = live && ttb ? ttb - (ctx.clock?.t ?? 0) : null, tick = rem !== null && rem > 0 && rem < 15 && !S.cam && t - S.cutT > 3.5 && !S.vide; // plus d'horloge une fois la cible morte
 mus.tic(!tick);
    if (tick) { const k = 1 - rem / 15; if ((S.tic -= dt * scale) < 0) { S.tic = lerp(.94, .11, k ** 1.25); S.ticN ^= 1; play('tic', { vol: .5 + .9 * k, rate: (S.ticN ? 1 : .82) * (1 + .25 * k * k), pan: S.ticN ? -.15 : .15 }); } if (rem < 7.9 && !S.montee && !S.finale) S.montee = play('montee', { offset: 8 - rem }) ?? null; if (rem < 2 && !S.volte) { S.volte = true; S.volteV = play('volte'); } } else { S.tic = 0; if (S.montee) { kill(S.montee, .15); S.montee = null; } }
    monde.update(dt, live, paused, rem);
    mus.update(dt);
  }

  // Déverrouillage : premier geste, et reprise après une interruption (iOS, casque débranché).
  const unlock = () => { if (!offline && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); };
  const G = ['pointerdown', 'keydown', 'touchend'], vis = () => veil.gain.setTargetAtTime(document.hidden ? 0 : 1, now(), .15);
  if (!offline && globalThis.document) { for (const g of G) addEventListener(g, unlock, { capture: true, passive: true }); document.addEventListener('visibilitychange', vis); }
  applySettings(); if (ctx.era || opt.era) setEra(ctx.era ?? opt.era); mus.state('menu');
  return {
    ok: true, ready, air: () => airP, ambiance: ambi, monde, context: ac, unlock, play, loop, impact, music, setEra, update, applySettings, buses: bus,
    get stats() { let vives = 0; for (const v of voices) if (!v.dead) vives++; return { vives, zone: monde.zone, salle: salles[1].id, rafale: +ambi.rafale.toFixed(2), rayons, volees, voix: voices.length, hrtf, echecs: failed, musique: `${mus.name} ${mus.level.toFixed(2)}`, couches: mus.ready, clos: +S.enc.toFixed(2), tension: +heat.toFixed(2) }; },
    dispose() { ambi.dispose(); mus.dispose(); for (const f of off) f(); for (const g of G) globalThis.removeEventListener?.(g, unlock, { capture: true }); globalThis.document?.removeEventListener('visibilitychange', vis); if (!offline) ac.close(); },
  };
}
